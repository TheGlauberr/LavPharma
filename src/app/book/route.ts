import { bookingAllowed } from "@/lib/consent";
import { after } from "next/server";
import { attribution, CALENDAR, COLLECTOR, productionHosts } from "@/lib/attribution";

// The only possible destination is Laura's calendar. A measurement failure must never block booking.
export function GET(request: Request) {
  const url = new URL(request.url);
  const h = request.headers;
  if (
    request.method === "GET" &&
    productionHosts.includes(url.hostname) &&
    bookingAllowed(h) &&
    !/bot|crawler|preview|scanner|spider/i.test(h.get("user-agent") || "") &&
    !h.has("purpose") &&
    !h.has("sec-purpose")
  ) {
    const { session, page } = attribution(url, h.get("referer") || "", null, Date.now());
    const { source, medium, campaign, landing, article } = session;
    after(async () => {
      await fetch(COLLECTOR, {
        method: "POST",
        headers: { Origin: url.origin },
        body: JSON.stringify({ action: "booking", source, medium, campaign, landing, article, page }),
        signal: AbortSignal.timeout(2000),
      }).catch(() => {});
    });
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: CALENDAR,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
