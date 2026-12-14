import { CalendarDays } from "lucide-react";
import { useTranslations } from "next-intl";
import { CALENDAR } from "@/lib/attribution";

export default function BookingLink({ className }: { className: string }) {
  const t = useTranslations("Contact");
  return (
    <a className={className} href={CALENDAR} target="_blank" rel="noopener noreferrer">
      <CalendarDays size={17} aria-hidden="true" />
      {t("bookCall")}
    </a>
  );
}
