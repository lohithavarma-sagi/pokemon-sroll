import type { Species } from '../lib/scrollies'

/** Simple original creature drawn from a species' colours and feature. */
export function ScrollieArt({ species, size = 120 }: { species: Species; size?: number }) {
  const { color, belly, feature } = species
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={species.name}>
      <ellipse cx="50" cy="91" rx="26" ry="4.5" fill="rgba(0,0,0,0.12)" />

      {feature === 'ears' && (
        <g fill={color}>
          <ellipse cx="34" cy="30" rx="7" ry="15" transform="rotate(-18 34 30)" />
          <ellipse cx="66" cy="30" rx="7" ry="15" transform="rotate(18 66 30)" />
          <ellipse cx="34" cy="31" rx="3.5" ry="9" fill={belly} transform="rotate(-18 34 31)" />
          <ellipse cx="66" cy="31" rx="3.5" ry="9" fill={belly} transform="rotate(18 66 31)" />
        </g>
      )}
      {feature === 'fin' && <path d="M40 36 L54 10 L62 36 Z" fill={color} stroke={belly} strokeWidth="2" />}
      {feature === 'flame' && (
        <g>
          <path d="M50 8 C62 20 64 30 50 38 C36 30 40 20 50 8 Z" fill="#ffb347" />
          <path d="M50 18 C56 25 56 31 50 36 C44 31 45 25 50 18 Z" fill="#ffe08a" />
        </g>
      )}
      {feature === 'antennae' && (
        <g stroke="#3b3355" strokeWidth="2.2" strokeLinecap="round" fill="#3b3355">
          <path d="M43 33 L34 12" />
          <path d="M57 33 L66 12" />
          <circle cx="34" cy="11" r="3.5" fill={belly} />
          <circle cx="66" cy="11" r="3.5" fill={belly} />
        </g>
      )}
      {feature === 'horn' && <path d="M45 34 L50 8 L55 34 Z" fill="#fdfdfd" stroke="#b9dbe6" strokeWidth="1.5" />}
      {feature === 'sprout' && (
        <g>
          <path d="M50 34 L50 18" stroke="#4c8a3a" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="43" cy="17" rx="8" ry="4.5" fill="#6dbb4f" transform="rotate(-25 43 17)" />
          <ellipse cx="57" cy="17" rx="8" ry="4.5" fill="#6dbb4f" transform="rotate(25 57 17)" />
        </g>
      )}

      <ellipse cx="50" cy="60" rx="30" ry="28" fill={color} />
      <ellipse cx="50" cy="68" rx="18" ry="15" fill={belly} />
      <ellipse cx="37" cy="87" rx="8" ry="4" fill={color} />
      <ellipse cx="63" cy="87" rx="8" ry="4" fill={color} />

      <g>
        <ellipse cx="40" cy="52" rx="6.5" ry="7" fill="#fff" />
        <ellipse cx="60" cy="52" rx="6.5" ry="7" fill="#fff" />
        <circle cx="41" cy="53" r="4" fill="#25213a" />
        <circle cx="61" cy="53" r="4" fill="#25213a" />
        <circle cx="42.5" cy="51.2" r="1.4" fill="#fff" />
        <circle cx="62.5" cy="51.2" r="1.4" fill="#fff" />
      </g>
      <ellipse cx="31" cy="62" rx="4" ry="2.5" fill="#ff8fa3" opacity="0.6" />
      <ellipse cx="69" cy="62" rx="4" ry="2.5" fill="#ff8fa3" opacity="0.6" />
      <path d="M45 62 Q50 66 55 62" stroke="#25213a" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}
