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
  deleteCmsJourneyEntry,
  listCmsJourneyEntries,
  saveCmsJourneyEntry,
} from "@/lib/cms/repository";
import {
  isUuid,
  validateCmsJourney,
  type CmsJourneyType,
} from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };
const journeyGroups: Record<string, readonly CmsJourneyType[]> = {
  about: ["education", "experience", "internship", "milestone"],
  achievements: ["achievement", "certification", "hackathon", "award"],
};

function getGroup(request: NextRequest) {
  const group = request.nextUrl.searchParams.get("group") ?? "";
  const entryTypes = journeyGroups[group];
  return entryTypes ? { group, entryTypes } : null;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const group = getGroup(request);
  if (!group) return NextResponse.json({ error: "invalid_group" }, { status: 400 });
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
    const existing = await listCmsJourneyEntries(service.client, group.entryTypes);
    if (!existing.some((entry) => entry.id === id)) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    await saveCmsJourneyEntry(service.client, id, validated.data);
    const logged = await addCmsActivity(
      service.client,
      "update",
      validated.data.entry_type,
      id,
      `Updated ${validated.data.entry_type}: ${validated.data.translation.title}`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ ok: true, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const group = getGroup(request);
  if (!group) return NextResponse.json({ error: "invalid_group" }, { status: 400 });
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const existing = await listCmsJourneyEntries(service.client, group.entryTypes);
    const entry = existing.find((item) => item.id === id);
    if (!entry) return NextResponse.json({ error: "not_found" }, { status: 404 });
    await deleteCmsJourneyEntry(service.client, id);
    const logged = await addCmsActivity(
      service.client,
      "delete",
      String(entry.entry_type),
      id,
      `Deleted ${String(entry.entry_type)} entry`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ ok: true, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
