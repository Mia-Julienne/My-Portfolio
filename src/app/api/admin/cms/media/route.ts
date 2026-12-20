import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import {
  addCmsActivity,
  insertCmsMedia,
  listCmsMedia,
} from "@/lib/cms/repository";
import {
  inspectCmsImage,
  MAX_CMS_IMAGE_BYTES,
  validateCmsAltText,
} from "@/lib/cms/media-validation";
import { CMS_LOCALES } from "@/lib/cms/validation";
import { readBoundedBody } from "@/lib/request-body";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";
const STAGING_BUCKET = "portfolio-media-staging";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    return NextResponse.json({ assets: await listCmsMedia(service.client) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("multipart/form-data;")) {
    return NextResponse.json({ error: "unsupported_media_type" }, { status: 415 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_CMS_IMAGE_BYTES + 64_000) {
    return NextResponse.json({ error: "file_too_large" }, { status: 413 });
  }

  const boundedBody = await readBoundedBody(
    request,
    MAX_CMS_IMAGE_BYTES + 64_000,
  );
  if (!boundedBody.success) {
    return NextResponse.json(
      { error: boundedBody.reason === "too-large" ? "file_too_large" : "invalid_upload" },
      { status: boundedBody.reason === "too-large" ? 413 : 400 },
    );
  }

  let formData: FormData;
  try {
    const formBody = new ArrayBuffer(boundedBody.bytes.byteLength);
    new Uint8Array(formBody).set(boundedBody.bytes);
    const formRequest = new Request(request.url, {
      method: request.method,
      headers: { "content-type": contentType },
      body: formBody,
    });
    formData = await formRequest.formData();
  } catch {
    return NextResponse.json({ error: "invalid_upload" }, { status: 400 });
  }
  const allowedFields = new Set(["upload", "locale", "alt_text"]);
  const keys = [...formData.keys()];
  if (
    keys.some((key) => !allowedFields.has(key)) ||
    formData.getAll("upload").length !== 1 ||
    formData.getAll("alt_text").length !== 1 ||
    formData.getAll("locale").length > 1
  ) {
    return NextResponse.json({ error: "invalid_upload" }, { status: 400 });
  }
  const file = formData.get("upload");
  const locale = formData.get("locale") ?? "en";
  const altText = validateCmsAltText(formData.get("alt_text"));
  if (
    !(file instanceof File) ||
    !CMS_LOCALES.includes(String(locale) as (typeof CMS_LOCALES)[number]) ||
    !altText ||
    file.size > MAX_CMS_IMAGE_BYTES
  ) {
    return NextResponse.json({ error: "invalid_upload" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = inspectCmsImage(bytes, file.type);
  if (!image) {
    return NextResponse.json(
      { error: "unsupported_or_invalid_image" },
      { status: 415 },
    );
  }

  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  const objectPath = `${randomUUID()}.${image.extension}`;
  const storage = service.client.storage.from(STAGING_BUCKET);
  const upload = await storage.upload(objectPath, bytes, {
    contentType: image.mimeType,
    cacheControl: "3600",
    upsert: false,
  });
  if (upload.error) {
    console.error(
      "CMS media upload failed.",
      upload.error.name ?? "storage_error",
      upload.error.statusCode ?? "unknown",
    );
    return NextResponse.json(
      { error: "media_storage_unavailable" },
      { status: 503 },
    );
  }

  try {
    const id = await insertCmsMedia(service.client, {
      bucket_id: STAGING_BUCKET,
      object_path: objectPath,
      mime_type: image.mimeType,
      file_size_bytes: bytes.byteLength,
      width: image.width,
      height: image.height,
      locale: String(locale),
      alt_text: altText,
    });
    const logged = await addCmsActivity(
      service.client,
      "upload",
      "media_asset",
      id,
      `Uploaded ${image.mimeType} image`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json(
      { id, warning: activityWarningResponse(logged) },
      { status: 201 },
    );
  } catch (error) {
    const cleanup = await storage.remove([objectPath]);
    if (cleanup.error) {
      console.error(
        "CMS media upload rollback failed.",
        cleanup.error.name ?? "storage_error",
        cleanup.error.statusCode ?? "unknown",
      );
    }
    return cmsErrorResponse(error);
  }
}
