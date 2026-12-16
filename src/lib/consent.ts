// Only four choices. No visitor identifier. Bump the version if the purposes change.
export const PREFERENCE = "lavpharma_preferences";
export const PREFERENCE_DAYS = 180;
export const NONE = "v1-00";
export const ALL = "v1-11";
export type Choice = "v1-00" | "v1-01" | "v1-10" | "v1-11";

export function choiceFromCookies(cookies: string): Choice | null {
  const matches = cookies.split(";").map((part) => part.trim()).filter((part) => part.startsWith(PREFERENCE + "="));
  if (matches.length !== 1) return null;
  const value = matches[0].slice(PREFERENCE.length + 1);
  return value === NONE || value === ALL || value === "v1-01" || value === "v1-10" ? value : null;
}

export const allowsMetrics = (choice: Choice | null) => choice === ALL || choice === "v1-10";
export const allowsReplay = (choice: Choice | null) => choice === ALL || choice === "v1-01";

export function privacySignal() {
  return typeof navigator !== "undefined" &&
    (navigator.doNotTrack === "1" || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true));
}

export function currentChoice(): Choice | null {
  try {
    return privacySignal() ? NONE : choiceFromCookies(document.cookie);
  } catch {
    return NONE;
  }
}

export function bookingAllowed(headers: Headers) {
  return headers.get("sec-gpc") !== "1" && headers.get("dnt") !== "1" &&
    allowsMetrics(choiceFromCookies(headers.get("cookie") ?? ""));
}

const choiceNames: Record<Choice, string> = {
  "v1-00": "neither", "v1-01": "replay", "v1-10": "traffic", "v1-11": "both",
};

// Only called on an explicit save. A reload, another tab or a later edit adds no vote.
export function saveAndCountChoice(choice: Choice) {
  const first = currentChoice() === null;
  const saved = saveChoice(privacySignal() ? NONE : choice);
  if (first && saved && !privacySignal() &&
    (location.origin === "https://lavpharma.com" || location.origin === "https://www.lavpharma.com")) {
    // Deliberately separate from campaign analytics. No retry, cookie, page URL or identifier.
    try {
      void fetch("https://lavpharma-actions.lavpharma-dashboard.workers.dev/v1/choices", {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", keepalive: true, body: choiceNames[choice],
      }).catch(() => {});
    } catch {
      // Blocking the tally must never prevent saving the choice.
    }
  }
  return saved;
}

export function saveChoice(choice: Choice) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  try {
    document.cookie = PREFERENCE + "=" + choice + "; Path=/; SameSite=Lax; Max-Age=" + PREFERENCE_DAYS * 86400 + secure;
    return currentChoice() === choice;
  } catch {
    return false;
  }
}
