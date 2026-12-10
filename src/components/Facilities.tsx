import { useTranslations } from "next-intl";
import { Building2, ShieldCheck, Warehouse } from "lucide-react";
import ExpandingCards, { type ExpandingCardItem } from "./ui/ExpandingCards";
import Reveal from "./ui/Reveal";
import SplitSection from "./ui/SplitSection";

/** Real photos of the office and warehouse in San Juan Opico (files in public/facilities). */
const PHOTOS = [
  { key: "office", src: "/facilities/office.webp", width: 1400, height: 828, Icon: Building2 },
  { key: "storage", src: "/facilities/storage.webp", width: 900, height: 1272, Icon: ShieldCheck },
  { key: "warehouse", src: "/facilities/warehouse.webp", width: 1400, height: 1050, Icon: Warehouse },
] as const;

const ICON_SIZE = 22;

export default function Facilities() {
  const t = useTranslations("Facilities");

  const items: ExpandingCardItem[] = PHOTOS.map(({ key, src, width, height, Icon }) => ({
    id: key,
    title: t(`photos.${key}.title`),
    caption: t(`photos.${key}.caption`),
    imgSrc: src,
    imgAlt: t(`photos.${key}.alt`),
    width,
    height,
    icon: <Icon size={ICON_SIZE} strokeWidth={1.75} />,
  }));

  return (
    <SplitSection
      id="instalaciones"
      eyebrow={t("badge")}
      title={t.rich("heading", { em: (chunks) => <em>{chunks}</em> })}
      lead={t("lead")}
    >
      <Reveal>
        <ExpandingCards items={items} />
      </Reveal>
    </SplitSection>
  );
}
