"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, Download, FileText } from "lucide-react";
import { FORMSPREE_ENDPOINT } from "@/lib/site";
import { CHECKLIST_ID, checklistFile } from "@/lib/checklist";

type Status = "idle" | "sending" | "success" | "error";

const POINT_KEYS = ["point1", "point2", "point3", "point4"] as const;

interface ChecklistDownloadProps {
  /** Where the form was shown (for example "resources" or an article slug). Sent with the lead. */
  source: string;
}

interface FieldProps {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  type?: string;
  autoComplete: string;
}

function Field({ id, name, label, placeholder, type = "text", autoComplete }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow mb-2 block text-[11px]">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="field"
      />
    </div>
  );
}

function Unlocked({ href, label, message }: { href: string; label: string; message: string }) {
  return (
    <div className="grid gap-4">
      <p className="flex items-center gap-2 text-[15px] font-medium text-ok">
        <Check size={18} aria-hidden="true" />
        {message}
      </p>
      <a href={href} download className="btn w-full">
        <Download size={16} aria-hidden="true" />
        {label}
      </a>
    </div>
  );
}

/**
 * Lead form that gates the checklist PDF. Submissions go to the same Formspree form as the
 * contact form, tagged with a subject line so they are easy to filter in the inbox.
 */
export default function ChecklistDownload({ source }: ChecklistDownloadProps) {
  const t = useTranslations("Checklist");
  const locale = useLocale();
  const [status, setStatus] = useState<Status>("idle");
  const file = checklistFile(locale);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: new FormData(e.currentTarget),
        headers: { Accept: "application/json" },
      });
      setStatus(res.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section aria-labelledby="checklist-heading" className="@container mt-[72px]">
      <div className="card grid gap-8 overflow-hidden p-5 sm:p-8 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @2xl:gap-10">
        <div>
          <p className="eyebrow flex items-center gap-2 text-accent-deep">
            <FileText size={14} aria-hidden="true" />
            {t("eyebrow")}
          </p>
          <h2
            id="checklist-heading"
            className="mt-4 text-[clamp(24px,1.3rem+0.8vw,30px)] font-semibold leading-[1.15] tracking-[-0.035em] text-balance"
          >
            {t("title")}
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-mut">{t("lead")}</p>
          <ul className="mt-5 grid gap-2.5">
            {POINT_KEYS.map((key) => (
              <li key={key} className="flex items-start gap-2.5 text-[15px] leading-snug">
                <Check size={16} aria-hidden="true" className="mt-0.5 flex-none text-accent-deep" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-band p-5 sm:p-6">
          {status === "success" ? (
            <Unlocked href={file} label={t("download")} message={t("success")} />
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-4">
              <input type="hidden" name="_subject" value={t("subject")} />
              <input type="hidden" name="form" value={CHECKLIST_ID} />
              <input type="hidden" name="page" value={source} />
              <input type="hidden" name="locale" value={locale} />
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              <Field id={`checklist-name-${source}`} name="name" autoComplete="name" label={t("name")} placeholder={t("namePlaceholder")} />
              <Field
                id={`checklist-company-${source}`}
                name="company"
                autoComplete="organization"
                label={t("company")}
                placeholder={t("companyPlaceholder")}
              />
              <Field
                id={`checklist-email-${source}`}
                name="email"
                type="email"
                autoComplete="email"
                label={t("email")}
                placeholder={t("emailPlaceholder")}
              />
              <button type="submit" disabled={status === "sending"} className="btn mt-1 w-full">
                {status === "sending" ? t("sending") : t("submit")}
                {status !== "sending" ? <ArrowRight size={16} aria-hidden="true" /> : null}
              </button>
              <p role="status" aria-live="polite" className="text-center text-sm empty:hidden">
                {status === "error" ? <span className="text-red-600 dark:text-red-400">{t("error")}</span> : null}
              </p>
              <p className="text-[12.5px] leading-relaxed text-faint">{t("privacy")}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
