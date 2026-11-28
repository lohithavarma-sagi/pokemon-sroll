import { useState } from "react";
import { ImageOff } from "lucide-react";

interface CreatureImageProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/**
 * Scrollie artwork. Transparent PNG/SVG is shown with object-fit: contain.
 * Missing or broken files render a neutral slot instead of a broken image.
 */
export default function CreatureImage({ src, alt, className, eager }: CreatureImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className={["art-missing", className].filter(Boolean).join(" ")} role={alt ? "img" : undefined} aria-label={alt || undefined}>
        <ImageOff aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      className={["creature-art", className].filter(Boolean).join(" ")}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
    />
  );
}
