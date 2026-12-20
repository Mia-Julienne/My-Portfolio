export type JsonBodyResult =
  | { success: true; value: unknown }
  | { success: false; reason: "too-large" | "invalid-json" };

export type BoundedBodyResult =
  | { success: true; bytes: Uint8Array }
  | { success: false; reason: "too-large" | "read-failed" | "missing-body" };

export async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<BoundedBodyResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return { success: false, reason: "too-large" };
  }
  if (!request.body) return { success: false, reason: "missing-body" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { success: false, reason: "too-large" };
      }
      chunks.push(value);
    }
  } catch {
    return { success: false, reason: "read-failed" };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { success: true, bytes };
}

export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<JsonBodyResult> {
  const result = await readBoundedBody(request, maxBytes);
  if (!result.success) {
    return {
      success: false,
      reason: result.reason === "too-large" ? "too-large" : "invalid-json",
    };
  }

  try {
    return {
      success: true,
      value: JSON.parse(new TextDecoder().decode(result.bytes)) as unknown,
    };
  } catch {
    return { success: false, reason: "invalid-json" };
  }
}
