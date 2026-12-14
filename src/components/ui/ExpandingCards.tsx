"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/*
 * Adapted from "Expanding Cards" by Vaibhav Kumar Singh (21st.dev/@vaib215).
 * One card opens on hover, focus or tap; the rest shrink to a slim strip.
 * When the mouse leaves, the default card opens again.
 * Rows on mobile, columns from md up. Layout is pure CSS, so the server and
 * the browser render the same markup.
 */

export interface ExpandingCardItem {
  id: string;
  title: string;
  caption: string;
  imgSrc: string;
  imgAlt: string;
  width: number;
  height: number;
  /** CSS object-position, to keep the subject in view when the card is narrow. */
  focus?: string;
  icon?: ReactNode;
}

interface ExpandingCardsProps {
  items: readonly ExpandingCardItem[];
  defaultActiveIndex?: number;
  className?: string;
}

const ACTIVE_SHARE = "4fr";
const IDLE_SHARE = "1fr";

export default function ExpandingCards({
  items,
  defaultActiveIndex = 0,
  className = "",
}: ExpandingCardsProps) {
  const [activeIndex, setActiveIndex] = useState(defaultActiveIndex);

  const template = items
    .map((_, i) => (i === activeIndex ? ACTIVE_SHARE : IDLE_SHARE))
    .join(" ");

  return (
    <ul
      className={`m-0 grid h-[560px] list-none grid-cols-1 grid-rows-[var(--cards)] gap-2 p-0 transition-[grid-template-columns,grid-template-rows] duration-500 ease-out md:h-[440px] md:grid-cols-[var(--cards)] md:grid-rows-1 lg:h-[480px] ${className}`}
      style={{ "--cards": template } as CSSProperties}
      onMouseLeave={() => setActiveIndex(defaultActiveIndex)}
    >
      {items.map((item, i) => {
        const isActive = i === activeIndex;
        return (
          <li key={item.id} className="min-h-0 min-w-0">
            <button
              type="button"
              aria-expanded={isActive}
              data-active={isActive}
              onMouseEnter={() => setActiveIndex(i)}
              onFocus={() => setActiveIndex(i)}
              onClick={() => setActiveIndex(i)}
              className="group relative block h-full w-full cursor-pointer overflow-hidden rounded-[6px] border border-line bg-surface p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imgSrc}
                alt={item.imgAlt}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
                style={item.focus ? { objectPosition: item.focus } : undefined}
                className="absolute inset-0 h-full w-full scale-105 object-cover grayscale-[70%] transition-[transform,filter] duration-500 ease-out group-data-[active=true]:scale-100 group-data-[active=true]:grayscale-0"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy-darker/85 via-navy-darker/30 to-transparent transition-opacity duration-500 group-data-[active=true]:via-navy-darker/20"
              />

              {/* Slim label while the card is closed */}
              <span
                aria-hidden="true"
                className="absolute bottom-3 left-4 text-[13px] font-medium uppercase tracking-[0.14em] text-white/85 transition-opacity duration-300 group-data-[active=true]:opacity-0 md:bottom-5 md:left-1/2 md:-translate-x-1/2 md:rotate-180 md:[writing-mode:vertical-rl]"
              >
                {item.title}
              </span>

              {/* Full content while the card is open */}
              <span className="absolute inset-x-0 bottom-0 flex translate-y-2 flex-col gap-2 p-5 opacity-0 transition-[opacity,transform] duration-300 ease-out group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 group-data-[active=true]:delay-150 md:p-6">
                {item.icon ? (
                  <span aria-hidden="true" className="text-white/90">
                    {item.icon}
                  </span>
                ) : null}
                <span className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-white">
                  {item.title}
                </span>
                <span className="max-w-sm text-[14px] leading-snug text-white/80">
                  {item.caption}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
