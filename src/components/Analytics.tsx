"use client";

import { usePathname } from "next/navigation";
import { capture, clearCampaign, recordLink } from "@/lib/attribution";
import { allowsMetrics, allowsReplay, currentChoice, type Choice } from "@/lib/consent";
import { useEffect, useRef } from "react";
import Script from "next/script";
import Clarity from "@microsoft/clarity";

const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_ID || "";
// Public Cloudflare Web Analytics site token.
const CF_BEACON_TOKEN = "8a35a5289a274d49ad6867bef2034f11";

function clearReplayCookies() {
  // The site may have cookies from before consent controls were introduced.
  for (const name of ["_clck", "_clsk"]) {
    for (const domain of ["", "; Domain=lavpharma.com"]) {
      try {
        document.cookie = name + "=; Max-Age=0; Path=/" + domain;
      } catch {
        // Some browsers do not permit cookie access.
      }
    }
  }
}

export default function Analytics({ choice }: { choice: Choice | null }) {
  const pathname = usePathname();
  const metrics = allowsMetrics(choice);
  const replay = allowsReplay(choice);
  const started = useRef({ metrics: false, replay: false });

  useEffect(() => {
    const previous = started.current;
    if (!metrics) clearCampaign();
    if (!replay) {
      if (previous.replay) {
        Clarity.consentV2({ ad_Storage: "denied", analytics_Storage: "denied" });
      }
      clearReplayCookies();
    }
    // Removing a script element cannot stop a running recorder or beacon.
    if ((previous.metrics && !metrics) || (previous.replay && !replay)) {
      window.location.reload();
      return;
    }
    if (metrics) previous.metrics = true;
    if (CLARITY_PROJECT_ID && replay && !previous.replay && allowsReplay(currentChoice())) {
      Clarity.init(CLARITY_PROJECT_ID);
      if (document.getElementById("clarity-script")) {
        Clarity.consentV2({ ad_Storage: "denied", analytics_Storage: "granted" });
        previous.replay = true;
      }
    }
  }, [metrics, replay]);

  useEffect(() => {
    if (!metrics) return;
    capture("visit");
    document.addEventListener("click", recordLink);
    return () => document.removeEventListener("click", recordLink);
  }, [metrics, pathname]);

  return metrics ? (
    <Script
      id="cf-web-analytics"
      strategy="afterInteractive"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: CF_BEACON_TOKEN })}
    />
  ) : null;
}
