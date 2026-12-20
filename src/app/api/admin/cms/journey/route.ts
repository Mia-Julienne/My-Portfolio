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
  listCmsJourneyEntries,
  saveCmsJourneyEntry,
} from "@/lib/cms/repository";
import {
  validateCmsJourney,
  type CmsJourneyType,
} from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

const journeyGroups: Record<string, readonly CmsJourneyType[]> = {
  about: ["education", "experience", "internship", "milestone"],
  achievements: ["achievement", "certification", "hackathon", "award"],
};

function getGroup(request: NextRequest) {
  const group = request.nextUrl.searchParams.get("group") ?? "";
  const entryTypes = journeyGroups[group];
  return entryTypes ? { group, entryTypes } : null;
}

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const group = getGroup(request);
  if (!group) {
    return NextResponse.json({ error: "invalid_group" }, { status: 400 });
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const entries = await listCmsJourneyEntries(service.client, group.entryTypes);
    return NextResponse.json({ entries });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const group = getGroup(request);
  if (!group) {
    return NextResponse.json({ error: "invalid_group" }, { status: 400 });
  }
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsJourney(parsed.body);
  if (
    !validated.success ||
    !group.entryTypes.includes(validated.data?.entry_type)
  ) {
    return NextResponse.json(
      { error: "invalid_journey_entry", detail: validated.success ? undefined : validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const id = await saveCmsJourneyEntry(service.client, null, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "create",
      validated.data.entry_type,
      id,
      `Created ${validated.data.entry_type}: ${validated.data.translation.title}`,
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
