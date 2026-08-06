"use client";

import { motion } from "framer-motion";
import { EASE, viewportOnce } from "@/lib/motion";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  /** Word(s) rendered in the serif brass accent. */
  accent?: string;
  description?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  className?: string;
}

/**
 * Unified heading block for every section so the whole page shares one
 * typographic rhythm: small tracked eyebrow + large display title with an
 * italic serif accent + optional supporting line.
 */
export default function SectionHeading({
  eyebrow,
  title,
  accent,
  description,
  align = "left",
  tone = "dark",
  className = "",
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const titleColor = tone === "light" ? "text-ink" : "text-bone";
  const descriptionColor = tone === "light" ? "text-[#5f5a52]" : "text-muted";

  return (
    <div
      className={`flex flex-col ${isCenter ? "items-center text-center" : "items-start text-left"} ${className}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewportOnce}
        transition={{ duration: 0.6, ease: EASE }}
        className="flex items-center gap-3"
      >
        <span className="h-px w-8 bg-brass/60" />
        <span className="eyebrow">{eyebrow}</span>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewportOnce}
        transition={{ duration: 0.7, ease: EASE, delay: 0.08 }}
        className={`mt-5 max-w-3xl text-balance font-display text-[clamp(2.55rem,6vw,5.7rem)] font-medium leading-[0.94] tracking-[-0.035em] ${titleColor}`}
      >
        {title}
        {accent && (
          <>
            {" "}
            <span className="font-display font-normal italic text-brass">
              {accent}
            </span>
          </>
        )}
      </motion.h2>

      {description && (
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{ duration: 0.7, ease: EASE, delay: 0.16 }}
          className={`mt-6 max-w-xl text-pretty text-[0.98rem] leading-7 ${descriptionColor} ${isCenter ? "mx-auto" : ""}`}
        >
          {description}
        </motion.p>
      )}
    </div>
  );
}
