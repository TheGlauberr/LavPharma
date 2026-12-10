import { useTranslations } from "next-intl";
import { Building2, DoorOpen, ShieldCheck, Warehouse } from "lucide-react";
import ExpandingCards, { type ExpandingCardItem } from "./ui/ExpandingCards";
import Reveal from "./ui/Reveal";
import SplitSection from "./ui/SplitSection";

/** Real photos of the office and warehouse in San Juan Opico (files in public/facilities). */
const PHOTOS = [
  { key: "entrance", src: "/facilities/entrance.webp", width: 1280, height: 474, focus: "30% 70%", Icon: DoorOpen },
  { key: "office", src: "/facilities/office.webp", width: 1400, height: 828, focus: "center", Icon: Building2 },
  { key: "storage", src: "/facilities/storage.webp", width: 900, height: 1272, focus: "center", Icon: ShieldCheck },
  { key: "warehouse", src: "/facilities/warehouse.webp", width: 1400, height: 1050, focus: "center", Icon: Warehouse },
] as const;

const ICON_SIZE = 22;
/** Open the office photo first; the entrance has no sign yet. */
const DEFAULT_OPEN = PHOTOS.findIndex((photo) => photo.key === "office");

export default function Facilities() {
  const t = useTranslations("Facilities");

  const items: ExpandingCardItem[] = PHOTOS.map(({ key, src, width, height, focus, Icon }) => ({
    id: key,
    focus,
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
        <ExpandingCards items={items} defaultActiveIndex={DEFAULT_OPEN} />
      </Reveal>
    </SplitSection>
  );
}
