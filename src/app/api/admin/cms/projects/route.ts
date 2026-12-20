import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import {
  addCmsActivity,
  listCmsProjects,
  saveCmsProject,
} from "@/lib/cms/repository";
import { validateCmsProject } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  try {
    const projects = await listCmsProjects(service.client);
    return NextResponse.json({ projects });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsProject(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_project", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;

  try {
    const id = await saveCmsProject(service.client, null, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "create",
      "project",
      id,
      `Created project ${validated.data.slug}`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json(
      { id, warning: activityWarningResponse(logged) },
      { status: 201 },
    );
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
