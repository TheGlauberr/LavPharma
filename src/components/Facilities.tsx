import { useTranslations } from "next-intl";
import Reveal from "./ui/Reveal";
import SplitSection from "./ui/SplitSection";

/** Real photos of the office and warehouse in San Juan Opico (files in public/facilities). */
const PHOTOS = [
  { key: "office", src: "/facilities/office.webp", width: 1400, height: 828, cell: "md:col-span-5" },
  { key: "storage", src: "/facilities/storage.webp", width: 900, height: 1272, cell: "md:col-span-2" },
  { key: "warehouse", src: "/facilities/warehouse.webp", width: 1400, height: 1050, cell: "md:col-span-3" },
] as const;

export default function Facilities() {
  const t = useTranslations("Facilities");

  return (
    <SplitSection
      id="instalaciones"
      eyebrow={t("badge")}
      title={t.rich("heading", { em: (chunks) => <em>{chunks}</em> })}
      lead={t("lead")}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {PHOTOS.map((photo, i) => (
          <Reveal key={photo.key} delay={i * 0.06} as="figure" className={`m-0 ${photo.cell}`}>
            <div
              className={`overflow-hidden rounded-[6px] border border-line bg-surface ${
                photo.key === "office" ? "aspect-[1400/828]" : "aspect-[4/3] md:aspect-auto md:h-[360px] lg:h-[420px]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={t(`photos.${photo.key}.alt`)}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 flex items-start gap-2 text-[14px] leading-snug text-mut">
              <span aria-hidden="true" className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent-blue" />
              {t(`photos.${photo.key}.caption`)}
            </figcaption>
          </Reveal>
        ))}
      </div>
    </SplitSection>
  );
}
