import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Footer from "@/components/Footer";
import { CookieSettings } from "@/components/CookieControls";
import { languageAlternates, localizedUrl, SITE_NAME } from "@/lib/site";

const providers = [
  ["Formspree", "https://formspree.io/legal/privacy-policy/"],
  ["Vercel", "https://vercel.com/legal/privacy-notice"],
  ["Cloudflare", "https://www.cloudflare.com/privacypolicy/"],
  ["Microsoft", "https://www.microsoft.com/en-us/privacy/privacystatement"],
  ["Google", "https://policies.google.com/privacy"],
  ["WhatsApp", "https://www.whatsapp.com/legal/privacy-policy"],
];
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Privacy" });
  const title = t("title") + " | " + SITE_NAME;
  const description = t("intro");
  const url = localizedUrl(locale, "/privacy");
  return {
    title, description, alternates: { canonical: url, languages: languageAlternates("/privacy") },
    openGraph: { title, description, url, type: "website" },
    twitter: { title, description, card: "summary" },
  };
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Privacy" });
  const email = <a className="text-accent-deep underline underline-offset-4" href="mailto:info@lavpharma.com">info@lavpharma.com</a>;

  return (
    <>
      <main data-privacy-page className="wrap py-12 md:py-20">
        <article className="mx-auto max-w-[46rem] break-words">
          <p className="eyebrow">{t("date")}</p>
          <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight md:text-5xl">{t("title")}</h1>
          <p className="mt-5 text-lg text-body">{t("intro")}</p>
          <CookieSettings className="btn mt-6" />
          {(["who", "contact", "site", "optional", "providers", "retention", "rights"] as const).map((key) => (
            <section className="mt-9 space-y-3 border-t border-line pt-6 leading-7 text-body" key={key}>
              <h2 className="text-2xl font-semibold tracking-tight text-ink">{t(key)}</h2>
              <p>{t(key + "Text")}</p>
              {key === "optional" && (["metrics", "replay"] as const).map((option) => (
                <div key={option} className="rounded-xl bg-soft p-5">
                  <h3 className="font-semibold text-ink">{t(option)}</h3>
                  <p className="mt-1">{t(option === "metrics" ? "trafficText" : "replayText")}</p>
                </div>
              ))}
              {key === "providers" && (
                <ul className="flex flex-wrap gap-x-5 gap-y-2">
                  {providers.map(([name, url]) => (
                    <li key={name}><a className="text-accent-deep underline underline-offset-4"
                      href={url} rel="noreferrer" target="_blank">{name}</a></li>
                  ))}
                </ul>
              )}
              {(key === "who" || key === "rights") && email}
            </section>
          ))}
        </article>
      </main>
      <Footer />
    </>
  );
}
