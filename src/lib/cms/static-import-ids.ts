export const STATIC_CMS_JOURNEY_IDS = {
  university: "a51ea739-aa18-5f7c-98fc-dafa6fef18f1",
  hnd: "25b18342-1313-59ea-b5c8-b2a7ac9cceb3",
  kamiHackathon: "f436155c-ac3b-5943-b515-76f5a29a45e8",
  btech: "15269adf-9fbe-563c-b93f-1faf08f7e88b",
  loopingBinary: "4b9fc706-b83b-5f0c-9c1b-dcf813b5893c",
  techSquad: "2b6e4bc5-3320-54be-b0f1-a19ff0e4141a",
  vishiHoldings: "030e8935-ad34-5a3e-b230-e58aede45b53",
  pefscom: "2994e84d-6a7b-59b4-b06c-c76474ae999e",
} as const;

export const STATIC_CMS_TIMELINE_IDS = new Set<string>([
  STATIC_CMS_JOURNEY_IDS.university,
  STATIC_CMS_JOURNEY_IDS.hnd,
  STATIC_CMS_JOURNEY_IDS.kamiHackathon,
  STATIC_CMS_JOURNEY_IDS.btech,
  STATIC_CMS_JOURNEY_IDS.loopingBinary,
]);

export const STATIC_CMS_EXPERIENCE_IDS = new Set<string>([
  STATIC_CMS_JOURNEY_IDS.techSquad,
  STATIC_CMS_JOURNEY_IDS.vishiHoldings,
  STATIC_CMS_JOURNEY_IDS.pefscom,
]);
