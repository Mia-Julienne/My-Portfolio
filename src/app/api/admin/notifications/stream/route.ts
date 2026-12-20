import { NextRequest } from "next/server";
import {
  getCmsServiceClient,
  requireCmsApiAdmin,
} from "@/lib/cms/api-response";
import { listAdminNotifications } from "@/lib/cms/notifications";
import { getCmsFailureCode } from "@/lib/cms/error-classification";
import { classifySupabaseError } from "@/lib/supabase-errors";

export const runtime = "nodejs";
export const maxDuration = 300;

const POLL_INTERVAL_MS = 15_000;
const STREAM_HEADERS = {
  "Cache-Control": "private, no-cache, no-transform",
  Connection: "keep-alive",
  "Content-Type": "text/event-stream; charset=utf-8",
  "X-Accel-Buffering": "no",
};

function failureResponse(code: string) {
  return new Response(
    `event: failure\ndata: ${JSON.stringify({ error: code })}\n\n`,
    { headers: STREAM_HEADERS },
  );
}

export async function GET(request: NextRequest) {
  const denied = requireCmsApiAdmin(request);
  if (denied) return denied;

  const service = getCmsServiceClient();
  if (!service.ok) return failureResponse("supabase_not_configured");

  let initialSnapshot: Awaited<ReturnType<typeof listAdminNotifications>>;
  try {
    initialSnapshot = await listAdminNotifications(service.client, 30);
  } catch (error) {
    const code = getCmsFailureCode(error);
    if (classifySupabaseError(error) === "other") {
      console.error(
        "Admin notification snapshot query failed.",
        error instanceof Error ? error.name : "unknown",
      );
    }
    return failureResponse(code);
  }

  let stopStream: (() => void) | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      const previous = new Map<string, string | null>();
      for (const notification of initialSnapshot.notifications) {
        previous.set(notification.id, notification.read_at);
      }
      let previousUnreadCount = initialSnapshot.unreadCount;
      let polling = false;
      let stopped = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const send = (event: string, value: unknown) => {
        if (stopped) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`),
          );
        } catch {
          stopStream?.();
        }
      };

      stopStream = () => {
        if (stopped) return;
        stopped = true;
        if (timer) clearTimeout(timer);
        request.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // The client may have closed the stream first.
        }
      };

      const onAbort = () => stopStream?.();
      request.signal.addEventListener("abort", onAbort, { once: true });

      if (request.signal.aborted) {
        stopStream();
        return;
      }

      send("status", { connected: true });
      send("snapshot", initialSnapshot);
      send("count", { unreadCount: initialSnapshot.unreadCount });

      const poll = async () => {
        if (stopped || polling) return;
        polling = true;
        try {
          const snapshot = await listAdminNotifications(service.client, 30);
          if (stopped) return;

          const currentIds = new Set(
            snapshot.notifications.map((notification) => notification.id),
          );
          for (const notification of [...snapshot.notifications].reverse()) {
            if (!previous.has(notification.id)) {
              send("notification", notification);
            }
            previous.set(notification.id, notification.read_at);
          }
          for (const id of previous.keys()) {
            if (!currentIds.has(id)) {
              previous.delete(id);
              send("removed", { id });
            }
          }

          if (previousUnreadCount !== snapshot.unreadCount) {
            previousUnreadCount = snapshot.unreadCount;
            send("count", { unreadCount: snapshot.unreadCount });
          }
          if (!stopped) {
            controller.enqueue(encoder.encode(": keepalive\n\n"));
          }
        } catch (error) {
          if (stopped) return;
          const code = getCmsFailureCode(error);
          send("failure", { error: code });
          if (classifySupabaseError(error) === "other") {
            console.error(
              "Admin notification stream query failed.",
              error instanceof Error ? error.name : "unknown",
            );
          }
          stopStream?.();
        } finally {
          polling = false;
          if (!stopped) {
            timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
          }
        }
      };

      timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
    },
    cancel() {
      stopStream?.();
    },
  });

  return new Response(stream, { headers: STREAM_HEADERS });
}
