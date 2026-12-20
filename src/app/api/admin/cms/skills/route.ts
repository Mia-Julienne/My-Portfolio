import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { addCmsActivity, listCmsSkills, saveCmsSkill } from "@/lib/cms/repository";
import { validateCmsSkill } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    return NextResponse.json({ skills: await listCmsSkills(service.client) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsSkill(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_skill", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const id = await saveCmsSkill(service.client, null, validated.data);
    const logged = await addCmsActivity(
      service.client, "create", "skill", id, `Created skill ${validated.data.slug}`,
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
