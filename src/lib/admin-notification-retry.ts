const RETRY_BASE_MS = 30_000;
const RETRY_MAX_MS = 5 * 60_000;

const AUTOMATIC_RETRY_CODES = new Set([
  "cms_table_missing",
  "cms_relation_unavailable",
  "cms_network_unavailable",
  "cms_request_timeout",
  "request_timeout",
]);

export function getNotificationRetryDelay(
  attempt: number,
  random: () => number = Math.random,
) {
  const safeAttempt = Number.isFinite(attempt)
    ? Math.max(0, Math.floor(attempt))
    : 0;
  const exponentialDelay = Math.min(
    RETRY_BASE_MS * 2 ** Math.min(safeAttempt, 20),
    RETRY_MAX_MS,
  );
  const randomValue = random();
  const safeRandomValue = Number.isFinite(randomValue)
    ? Math.min(1, Math.max(0, randomValue))
    : 0.5;

  return Math.round(exponentialDelay * (0.8 + safeRandomValue * 0.4));
}

export function shouldAutomaticallyRetryNotificationError(code: string) {
  return AUTOMATIC_RETRY_CODES.has(code);
}
