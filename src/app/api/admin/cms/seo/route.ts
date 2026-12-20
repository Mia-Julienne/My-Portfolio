import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { addCmsActivity, listCmsSettings, saveCmsSetting } from "@/lib/cms/repository";
import { getCmsSeoSources, validateCmsSeoMetadata } from "@/lib/cms/seo-validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const sources = getCmsSeoSources();
    const settings = await listCmsSettings(service.client);
    const pages = Object.values(sources).map((source) => {
      const setting = settings.find((item) => item.setting_key === `seo.${source.page_key}`);
      if (!setting) return { ...source, stored: false };
      const validated = validateCmsSeoMetadata(setting.value);
      if (!validated.success) {
        throw new Error(`Stored SEO settings for ${source.page_key} are invalid.`);
      }
      return { ...validated.data, stored: true };
    });
    return NextResponse.json({ pages }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsSeoMetadata(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_seo_metadata", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const settingKey = `seo.${validated.data.page_key}`;
    const settings = await listCmsSettings(service.client);
    const existing = settings.find((item) => item.setting_key === settingKey);
    const id = await saveCmsSetting(service.client, existing?.id ?? null, {
      setting_key: settingKey,
      value: validated.data,
      is_public: false,
      publication_status: "draft",
    });
    const logged = await addCmsActivity(
      service.client,
      "save",
      "seo_metadata",
      id,
      `Saved SEO settings for ${validated.data.page_key}`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ id, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
