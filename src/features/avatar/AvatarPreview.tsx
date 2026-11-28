import { useId } from "react";
import { resolveAvatarAppearance } from "../../services/avatarService";
import type { AvatarConfig } from "../../types";

/**
 * Temporary trainer renderer. Trainer Studio's final AvatarPreview replaces
 * this file and must keep the same props.
 */
export interface AvatarPreviewProps {
  avatar: AvatarConfig;
  /** Rendered height in pixels. Width follows the 2:3 artboard. */
  size?: number;
  className?: string;
}

const OUTLINE = "rgba(7, 14, 27, 0.55)";

function shade(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  const adjusted = channels.map((channel) =>
    Math.max(0, Math.min(255, Math.round(amount < 0 ? channel * (1 + amount) : channel + (255 - channel) * amount))),
  );
  return `#${adjusted.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export default function AvatarPreview({ avatar, size = 240, className }: AvatarPreviewProps) {
  // React ids contain colons, which break url(#id) references in some browsers.
  const clipId = `avatar${useId().replace(/:/g, "")}`;
  const look = resolveAvatarAppearance(avatar);
  const skinShadow = shade(look.skin, -0.16);
  const shirtDark = shade(look.shirt.color, -0.25);
  const shirtLight = shade(look.shirt.color, 0.18);
  const pantsDark = shade(look.pants.color, -0.25);
  const hairLight = shade(look.hair.color, 0.2);
  const isShorts = look.pants.shape === "shorts";

  return (
    <svg
      className={className}
      width={(size * 2) / 3}
      height={size}
      viewBox="0 0 200 300"
      role="img"
      aria-label="Trainer avatar"
    >
      <defs>
        <clipPath id={`${clipId}-head`}>
          <ellipse cx="100" cy="88" rx="42" ry="44" />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="289" rx="48" ry="8" fill="rgba(4, 10, 20, 0.35)" />

      {/* Backpack sits behind the body */}
      {look.accessory === "backpack" && (
        <rect x="56" y="142" width="88" height="70" rx="16" fill="#E5566A" stroke={OUTLINE} strokeWidth="3" />
      )}

      {/* Long hair falls behind the head and shoulders */}
      {look.hair.shape === "long" && (
        <path
          d="M54 92 Q48 38 100 36 Q152 38 146 92 L150 152 Q132 162 122 142 L78 142 Q68 162 50 152 Z"
          fill={look.hair.color}
          stroke={OUTLINE}
          strokeWidth="3"
        />
      )}

      {/* Hoodie hood */}
      {look.shirt.shape === "hoodie" && (
        <path d="M70 140 Q100 118 130 140 Q118 150 100 150 Q82 150 70 140 Z" fill={shirtDark} />
      )}

      {/* Legs */}
      <g stroke={OUTLINE} strokeWidth="3">
        {isShorts && (
          <>
            <rect x="77" y="228" width="19" height="44" rx="8" fill={look.skin} />
            <rect x="104" y="228" width="19" height="44" rx="8" fill={look.skin} />
          </>
        )}
        <rect x="73" y="198" width="26" height={isShorts ? 40 : 74} rx="10" fill={look.pants.color} />
        <rect x="101" y="198" width="26" height={isShorts ? 40 : 74} rx="10" fill={look.pants.color} />
      </g>
      {!isShorts && (
        <g stroke={pantsDark} strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M86 214 L86 262" />
          <path d="M114 214 L114 262" />
          <rect x="76" y="230" width="10" height="12" rx="2" />
          <rect x="114" y="230" width="10" height="12" rx="2" />
        </g>
      )}

      {/* Shoes */}
      <g stroke={OUTLINE} strokeWidth="3">
        <path d="M68 270 Q68 262 80 262 L98 262 L98 282 L70 282 Q66 282 68 270 Z" fill="#F1F7FF" />
        <path d="M132 270 Q132 262 120 262 L102 262 L102 282 L130 282 Q134 282 132 270 Z" fill="#F1F7FF" />
      </g>
      <path d="M70 276 L98 276 M102 276 L130 276" stroke="#2589FF" strokeWidth="4" />

      {/* Arms */}
      <g strokeLinecap="round" fill="none">
        <path d="M68 150 L54 198" stroke={OUTLINE} strokeWidth="22" />
        <path d="M132 150 L146 198" stroke={OUTLINE} strokeWidth="22" />
        <path d="M68 150 L54 198" stroke={look.shirt.shape === "tee" ? look.skin : look.shirt.color} strokeWidth="17" />
        <path d="M132 150 L146 198" stroke={look.shirt.shape === "tee" ? look.skin : look.shirt.color} strokeWidth="17" />
        {look.shirt.shape === "tee" && (
          <>
            <path d="M68 150 L64 166" stroke={look.shirt.color} strokeWidth="19" />
            <path d="M132 150 L136 166" stroke={look.shirt.color} strokeWidth="19" />
          </>
        )}
      </g>
      <circle cx="53" cy="204" r="9" fill={look.skin} stroke={OUTLINE} strokeWidth="3" />
      <circle cx="147" cy="204" r="9" fill={look.skin} stroke={OUTLINE} strokeWidth="3" />

      {/* Torso */}
      <path
        d="M62 162 Q62 140 84 136 L116 136 Q138 140 138 162 L134 208 L66 208 Z"
        fill={look.shirt.color}
        stroke={OUTLINE}
        strokeWidth="3"
      />
      <path d="M118 140 Q134 146 134 164 L131 204 L120 204 Z" fill={shirtDark} opacity="0.45" />
      {look.shirt.shape === "jacket" && (
        <g>
          <path d="M100 140 L100 206" stroke={shirtDark} strokeWidth="3" />
          <path d="M86 136 L100 152 L114 136" fill={shirtLight} stroke={OUTLINE} strokeWidth="2.5" />
          <rect x="72" y="176" width="16" height="10" rx="3" fill={shirtDark} />
          <rect x="112" y="176" width="16" height="10" rx="3" fill={shirtDark} />
        </g>
      )}
      {look.shirt.shape === "hoodie" && (
        <g>
          <rect x="80" y="176" width="40" height="22" rx="8" fill={shirtDark} opacity="0.7" />
          <path d="M94 146 L92 166 M106 146 L108 166" stroke="#F1F7FF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {look.shirt.shape === "tee" && (
        <path d="M88 137 Q100 152 112 137" fill={look.skin} stroke={OUTLINE} strokeWidth="2.5" />
      )}
      <rect x="65" y="202" width="70" height="8" rx="3" fill="#17233A" />
      <rect x="95" y="202" width="10" height="8" rx="2" fill="#FFC94A" />

      {look.accessory === "backpack" && (
        <path d="M76 138 L74 196 M124 138 L126 196" stroke="#B33F52" strokeWidth="7" strokeLinecap="round" />
      )}

      {/* Neck and head */}
      <rect x="91" y="120" width="18" height="20" rx="6" fill={skinShadow} />
      <circle cx="58" cy="94" r="9" fill={look.skin} stroke={OUTLINE} strokeWidth="3" />
      <circle cx="142" cy="94" r="9" fill={look.skin} stroke={OUTLINE} strokeWidth="3" />
      <ellipse cx="100" cy="88" rx="42" ry="44" fill={look.skin} stroke={OUTLINE} strokeWidth="3" />
      <g clipPath={`url(#${clipId}-head)`}>
        <ellipse cx="128" cy="104" rx="26" ry="34" fill={skinShadow} opacity="0.35" />
      </g>

      {/* Face */}
      <ellipse cx="84" cy="96" rx="5.5" ry="7.5" fill="#1B2233" />
      <ellipse cx="116" cy="96" rx="5.5" ry="7.5" fill="#1B2233" />
      <circle cx="86" cy="93" r="2.2" fill="#FFFFFF" />
      <circle cx="118" cy="93" r="2.2" fill="#FFFFFF" />
      <ellipse cx="74" cy="110" rx="7" ry="4" fill="#FF8FA0" opacity="0.45" />
      <ellipse cx="126" cy="110" rx="7" ry="4" fill="#FF8FA0" opacity="0.45" />
      <path d="M92 111 Q100 118 108 111" stroke="#6B3A2E" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M78 82 Q84 78 90 81 M110 81 Q116 78 122 82" stroke={look.hair.color} strokeWidth="3" strokeLinecap="round" fill="none" />

      {/* Hair */}
      <g fill={look.hair.color} stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round">
        {(look.hair.shape === "short" || look.hair.shape === "long") && (
          <path d="M56 90 Q52 40 100 38 Q148 40 144 90 Q140 70 126 62 Q112 74 86 66 Q68 72 56 90 Z" />
        )}
        {look.hair.shape === "curly" && (
          <path d="M56 92 Q46 76 58 66 Q58 48 76 46 Q86 30 104 36 Q122 30 132 46 Q150 52 146 70 Q154 82 144 92 Q138 72 122 66 Q104 76 82 68 Q64 74 56 92 Z" />
        )}
        {look.hair.shape === "bun" && (
          <>
            <circle cx="100" cy="36" r="16" />
            <path d="M57 88 Q54 44 100 44 Q146 44 143 88 Q132 66 100 64 Q68 66 57 88 Z" />
          </>
        )}
        {look.hair.shape === "spiky" && (
          <path d="M56 88 L58 54 L72 62 L78 34 L94 52 L104 26 L114 50 L130 34 L132 60 L146 54 L144 88 Q132 66 100 66 Q68 66 56 88 Z" />
        )}
        {look.hair.shape === "buzz" && (
          <path d="M59 80 Q60 46 100 46 Q140 46 141 80 Q122 62 100 62 Q78 62 59 80 Z" />
        )}
      </g>
      {look.hair.shape !== "buzz" && (
        <path d="M78 50 Q92 44 108 46" stroke={hairLight} strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.7" />
      )}

      {/* Head accessories */}
      {look.accessory === "cap" && (
        <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round">
          <path d="M100 68 Q140 64 164 76 Q142 84 100 76 Z" fill="#17233A" />
          <path d="M56 74 Q56 34 100 34 Q144 34 144 74 Q100 64 56 74 Z" fill="#FFC94A" />
          <path d="M100 36 L100 68" stroke="#E0A92F" strokeWidth="2.5" />
          <circle cx="100" cy="54" r="7" fill="#2589FF" stroke={OUTLINE} strokeWidth="2.5" />
        </g>
      )}
      {look.accessory === "beanie" && (
        <g stroke={OUTLINE} strokeWidth="3">
          <circle cx="100" cy="28" r="9" fill="#F1F7FF" />
          <path d="M56 74 Q56 32 100 32 Q144 32 144 74 Z" fill="#9967F5" />
          <rect x="54" y="66" width="92" height="14" rx="6" fill="#7A4FD0" />
        </g>
      )}
      {look.accessory === "glasses" && (
        <g stroke="#0B1426" strokeWidth="3" fill="rgba(53, 217, 245, 0.18)">
          <rect x="72" y="86" width="24" height="20" rx="7" />
          <rect x="104" y="86" width="24" height="20" rx="7" />
          <path d="M96 94 L104 94" fill="none" />
        </g>
      )}
      {look.accessory === "headphones" && (
        <g stroke={OUTLINE} strokeWidth="3">
          <path d="M52 92 Q52 32 100 32 Q148 32 148 92" fill="none" stroke="#17233A" strokeWidth="8" />
          <rect x="44" y="80" width="18" height="28" rx="8" fill="#35D9F5" />
          <rect x="138" y="80" width="18" height="28" rx="8" fill="#35D9F5" />
        </g>
      )}
    </svg>
  );
}
