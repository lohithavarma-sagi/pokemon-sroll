import { useState } from "react";
import { FALLBACK_CREATURE_IMAGE } from "../services/collectionService";

interface CreatureImageProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/** Creature artwork with a safe fallback for missing or broken files. */
export default function CreatureImage({ src, alt, className, eager }: CreatureImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;
  return (
    <img
      className={["creature-art", className].filter(Boolean).join(" ")}
      src={showFallback ? FALLBACK_CREATURE_IMAGE : src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => {
        if (!showFallback) setFailedSrc(src);
      }}
    />
  );
}
