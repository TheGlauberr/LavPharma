"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { ALL, NONE, PREFERENCE, allowsMetrics, allowsReplay, currentChoice, privacySignal, saveAndCountChoice, type Choice } from "@/lib/consent";
import Analytics from "./Analytics";

const SETTINGS = "lavpharma:settings";
const CHANGED = "lavpharma:choice";
const serverChoice = () => undefined;

function subscribe(refresh: () => void) {
  const events = [CHANGED, "focus", "pageshow"];
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(PREFERENCE) : null;
  channel?.addEventListener("message", refresh);
  events.forEach((event) => window.addEventListener(event, refresh));
  document.addEventListener("visibilitychange", refresh);
  const timer = window.setInterval(refresh, 60000);
  return () => {
    channel?.close();
    events.forEach((event) => window.removeEventListener(event, refresh));
    document.removeEventListener("visibilitychange", refresh);
    window.clearInterval(timer);
  };
}

export function CookieSettings({ className }: { className: string }) {
  const t = useTranslations("Privacy");
  return (
    <button type="button" className={className + " cursor-pointer"} aria-haspopup="dialog"
      onClick={() => window.dispatchEvent(new Event(SETTINGS))}>
      {t("settings")}
    </button>
  );
}

export default function CookieControls() {
  const t = useTranslations("Privacy");
  const pathname = usePathname();
  const choice = useSyncExternalStore(subscribe, currentChoice, serverChoice);
  const dialog = useRef<HTMLDialogElement>(null);
  const [metrics, setMetrics] = useState(false);
  const [replay, setReplay] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = choice !== undefined && privacySignal();

  useEffect(() => {
    const open = () => {
      const saved = currentChoice();
      setMetrics(allowsMetrics(saved));
      setReplay(allowsReplay(saved));
      dialog.current?.showModal();
    };
    window.addEventListener(SETTINGS, open);
    return () => window.removeEventListener(SETTINGS, open);
  }, []);

  function choose(next: Choice) {
    const saved = saveAndCountChoice(next);
    setFailed(!saved);
    dialog.current?.close();
    window.dispatchEvent(new Event(CHANGED));
    if (typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel(PREFERENCE);
      channel.postMessage("refresh");
      channel.close();
    }
  }

  return (
    <>
      {choice !== undefined && <Analytics choice={choice} />}
      {choice === null && pathname !== "/privacy" && !failed && (
        <aside aria-labelledby="cookie-heading" data-cookie-banner
          className="fixed bottom-3 left-3 z-[55] max-h-[70dvh] w-[min(30rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-card sm:bottom-6 sm:left-6 sm:p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-accent-deep" aria-hidden size={20} />
            <h2 id="cookie-heading" className="font-semibold">{t("bannerTitle")}</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-mut">
            {t("banner")} {t("tally")}{" "}
            <Link className="text-accent-deep underline underline-offset-2" href="/privacy">{t("title")}</Link>
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-2">
              <button className="btn btn-sm" onClick={() => choose(ALL)}>{t("accept")}</button>
              <button className="btn btn-sm" onClick={() => choose(NONE)}>{t("reject")}</button>
            </div>
            <button className="cursor-pointer px-2 py-2 text-sm font-medium text-accent-deep underline-offset-4 hover:underline max-[440px]:w-full"
              aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event(SETTINGS))}>{t("customize")}</button>
          </div>
        </aside>
      )}
      {failed && <div role="status" className="fixed bottom-3 left-3 z-[55] flex max-w-[90vw] items-center gap-3 rounded-xl border border-line bg-surface p-4 text-sm shadow-card">
        {t("failed")}
        <button aria-label={t("close")} onClick={() => setFailed(false)}><X size={18} /></button>
      </div>}
      <dialog ref={dialog} aria-labelledby="privacy-options" data-clarity-mask="true"
        className="m-auto max-h-[90dvh] w-[min(32rem,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-ink shadow-card backdrop:bg-black/45 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 id="privacy-options" className="text-xl font-semibold">{t("settings")}</h2>
          <button className="cursor-pointer rounded-md p-2 hover:bg-soft" aria-label={t("close")} onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <p className="mt-2 text-sm text-mut">{t("essential")} {!locked && t("tally")}</p>
        {locked && <p className="mt-3 rounded-lg bg-tint p-3 text-sm">{t("signal")}</p>}
        <form className="mt-4" onSubmit={(event) => {
          event.preventDefault();
          choose(metrics ? (replay ? ALL : "v1-10") : (replay ? "v1-01" : NONE));
        }}>
          {(["metrics", "replay"] as const).map((key) => (
            <label key={key} className="flex cursor-pointer items-start gap-3 border-t border-line py-4">
              <input type="checkbox" checked={key === "metrics" ? metrics : replay} disabled={locked}
                onChange={(event) => (key === "metrics" ? setMetrics : setReplay)(event.target.checked)}
                className="mt-1 size-5 shrink-0 accent-accent-deep" />
              <span><span className="font-semibold">{t(key)}</span>
                <span className="mt-1 block text-sm text-mut">{t(key + "Detail")}</span>
              </span>
            </label>
          ))}
          <p className="mb-4 text-sm text-mut">{t("duration")}</p>
          <button className="btn w-full">{t("save")}</button>
        </form>
      </dialog>
    </>
  );
}
