import { NextRequest, NextResponse } from "next/server";
import {
  activityWarningResponse,
  cmsErrorResponse,
  getCmsServiceClient,
  readCmsJson,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { addCmsActivity, listCmsSettings, saveCmsSetting } from "@/lib/cms/repository";
import {
  getCmsTranslationSources,
  validateCmsTranslation,
} from "@/lib/cms/studio-validation";
import { CMS_LOCALES } from "@/lib/cms/validation";
import { revalidatePublicCmsPaths } from "@/lib/cms/public-revalidation";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const sources = getCmsTranslationSources();
    const settings = await listCmsSettings(service.client);
    const translations = Object.fromEntries(
      CMS_LOCALES.map((locale) => {
        const source = sources[locale];
        const setting = settings.find(
          (item) => item.setting_key === `ui.translations.${locale}`,
        );
        if (!setting) return [locale, source];
        const validated = validateCmsTranslation(setting.value);
        if (!validated.success || validated.data.locale !== locale) {
          throw new Error(`Stored ${locale} translation content is invalid.`);
        }
        return [locale, validated.data.content];
      }),
    );
    return NextResponse.json(
      { source: sources, translations },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = requireCmsApiAdmin(request, true);
  if (denied) return denied;
  const parsed = await readCmsJson(request);
  if (!parsed.ok) return parsed.response;
  const validated = validateCmsTranslation(parsed.body);
  if (!validated.success) {
    return NextResponse.json(
      { error: "invalid_translation", detail: validated.error },
      { status: 400 },
    );
  }
  const service = getCmsServiceClient();
  if (!service.ok) return service.response;
  try {
    const settingKey = `ui.translations.${validated.data.locale}`;
    const settings = await listCmsSettings(service.client);
    const existing = settings.find((item) => item.setting_key === settingKey);
    const id = await saveCmsSetting(service.client, existing?.id ?? null, {
      setting_key: settingKey,
      value: {
        locale: validated.data.locale,
        content: validated.data.content,
      },
      is_public: false,
      publication_status: "draft",
    });
    const logged = await addCmsActivity(
      service.client,
      "save",
      "translation_draft",
      id,
      `Saved ${validated.data.locale} translation draft`,
    );
    revalidatePublicCmsPaths();
    return NextResponse.json({ id, warning: activityWarningResponse(logged) });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
