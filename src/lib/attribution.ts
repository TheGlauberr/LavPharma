import { allowsMetrics, currentChoice } from "./consent.ts";

// Tab-scoped campaign context. Never keep raw URLs, click IDs, contact details or free text.
export const CALENDAR = "https://calendar.app.google/gAZs8hG9RqXStzVw7";
export const COLLECTOR = "https://lavpharma-actions.lavpharma-dashboard.workers.dev/v1/actions";
export const productionHosts = ["lavpharma.com", "www.lavpharma.com"];
export const SESSION_MS = 30 * 60 * 1000;
const KEY = "lavpharma.campaign.v1";

type Context = {
  source: string;
  medium: string;
  campaign: string;
  landing: string;
  article: string;
};
type Session = Context & { last: number; entry: string };
export type Action = "visit" | "whatsapp" | "booking" | "form";
const normalize = (value: string | null) => {
  const label = value?.trim().toLowerCase().replace(/\s+/g, "-") ?? "";
  return /^[a-z][a-z0-9_-]{0,47}$/.test(label) && !/\d{7}/.test(label) ? label : "";
};

function safePath(path: string) {
  path = path.replace(/\/$/, "") || "/";
  return /^\/(?:en|es|(?:(?:en|es)\/)?resources(?:\/[a-z0-9-]{1,120})?)?$/.test(path) || path === "/book"
    ? path
    : "/";
}

function referringChannel(referrer: string) {
  try {
    const host = new URL(referrer).hostname;
    if (productionHosts.includes(host)) return "direct";
    if (/(^|\.)linkedin\.com$/.test(host) || host === "lnkd.in") return "linkedin";
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(host)) return "search";
    return "referral";
  } catch {
    return "direct";
  }
}

// An explicit new campaign wins. Internal navigation keeps the landing page and latest article.
export function attribution(url: URL, referrer: string, previous: Session | null, now: number) {
  const page = safePath(url.pathname);
  const tag = (name: string) => normalize(url.searchParams.get("utm_" + name));
  const source = tag("source");
  const medium = tag("medium");
  const campaign = tag("campaign");
  const entry = [source, medium, campaign].join("|");
  const fresh =
    !previous ||
    now - previous.last >= SESSION_MS ||
    now < previous.last ||
    (!!source && previous.entry !== entry);
  const context = fresh
    ? {
        source: source || referringChannel(referrer),
        medium,
        campaign,
        landing: page,
        entry,
        article: "",
      }
    : previous;
  const article = page.includes("/resources/") ? page : context.article;
  return { session: { ...context, article, last: now }, fresh, page };
}

let memory: Session | null = null;
export function clearCampaign() {
  memory = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage may be unavailable.
  }
}

export function capture(action: Action) {
  if (typeof window === "undefined" || !allowsMetrics(currentChoice())) return null;
  try {
    const url = new URL(window.location.href);
    if (!productionHosts.includes(url.hostname)) return null;
    let prior = memory;
    try {
      prior ??= JSON.parse(sessionStorage.getItem(KEY) || "null");
    } catch {
      /* storage disabled */
    }
    if (
      prior &&
      (typeof prior.last !== "number" ||
        typeof prior.entry !== "string" ||
        [prior.source, prior.medium, prior.campaign].some(
          (value) => typeof value !== "string" || normalize(value) !== value,
        ) ||
        typeof prior.landing !== "string" ||
        safePath(prior.landing) !== prior.landing ||
        typeof prior.article !== "string" ||
        (prior.article && safePath(prior.article) !== prior.article))
    )
      prior = null;
    const { session, fresh, page } = attribution(url, document.referrer, prior, Date.now());
    memory = session;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* in-memory only */
    }
    const { source, medium, campaign, article, landing } = session;
    const context = { source, medium, campaign, landing, article, page };
    if (fresh || action !== "visit") {
      void fetch(COLLECTOR, {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "origin",
        keepalive: true,
        body: JSON.stringify({ action, ...context }),
      }).catch(() => {});
    }
    return context;
  } catch {
    return null;
  }
}

export function recordLink(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!anchor) return;
  if (anchor.href === CALENDAR) capture("booking");
  else if (anchor.hostname === "wa.me") capture("whatsapp");
}

export function contactData(form: HTMLFormElement) {
  const data = new FormData(form);
  const context = capture("visit");
  if (context) {
    for (const [field, value] of Object.entries(context)) {
      if (value) data.set(["source", "medium", "campaign"].includes(field) ? "utm_" + field : field, value);
    }
  }
  return data;
}
export async function sendContact(form: HTMLFormElement) {
  const response = await fetch("https://formspree.io/f/mojywqwp", {
    method: "POST",
    body: contactData(form),
    headers: { Accept: "application/json" },
  });
  if (response.ok) capture("form");
  return response.ok;
}
