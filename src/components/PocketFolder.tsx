import { useId } from 'react';
import { Trophy } from 'lucide-react';

/** Front-document artwork carried by a pocket folder (registry `folderVariant` data). */
export type FolderVariant = 'code' | 'trophy';

interface Props {
  variant: FolderVariant;
  /**
   * Documents peek up (staggered translate/rotate). Callers own the gating:
   * DesktopIcons passes this only for fine-pointer hover when motion is
   * enabled; reduced-motion/low-power/touch paths keep it false (static).
   */
  peeked?: boolean;
  className?: string;
}

/** Per-document peek transforms: slight stagger in both lift and rotation. */
const DOC_PEEK = [
  { rotate: -8, lift: -2, origin: '24px 18px' },
  { rotate: 6, lift: -3.5, origin: '32px 18px' },
  { rotate: -2, lift: -5, origin: '28px 20px' },
] as const;

function docStyle(index: number, peeked: boolean) {
  const d = DOC_PEEK[index];
  return {
    transform: `translateY(${peeked ? d.lift : 0}px) rotate(${d.rotate}deg)`,
    transformOrigin: d.origin,
    transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
  } as const;
}

function LineDetails({ x, y, widths, fill }: { x: number; y: number; widths: number[]; fill: string }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * 4} width={w} height={1.8} rx={0.9} fill={fill} />
      ))}
    </>
  );
}

/**
 * Frosted blue pocket folder (v4 ticket 03), recreated as vector art — no
 * raster background, so it sits transparently on light or dark wallpapers:
 * blue back panel + tab, three white documents peeking over the top edge at
 * slight angles (line details), and a translucent front pocket (lower ~60%)
 * with a glass highlight and sheen over a soft shadow.
 *
 * The front document carries the registry variant: `code` shows `>_` plus
 * code-length line bars; `trophy` carries a small gold trophy seal. Hover
 * peeking is transform-only on the document groups (`peeked`, caller-gated).
 * Purely decorative — the enclosing button carries the accessible name.
 */
export function PocketFolder({ variant, peeked = false, className = 'h-12 w-14' }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const backId = `pf-back-${uid}`;
  const frontId = `pf-front-${uid}`;
  const shadowId = `pf-shadow-${uid}`;
  const clipId = `pf-clip-${uid}`;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 56 48" className={className}>
      <defs>
        <linearGradient id={backId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id={frontId} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.82" />
          <stop offset="55%" stopColor="#7dd3fc" stopOpacity="0.66" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.62" />
        </linearGradient>
        <filter id={shadowId} x="-40%" y="-160%" width="180%" height="420%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
        <clipPath id={clipId}>
          <rect x="6" y="25" width="44" height="19" rx="7" />
        </clipPath>
      </defs>

      {/* Soft drop shadow grounding the folder. */}
      <ellipse cx="28" cy="45" rx="19" ry="2.6" fill="#0f2a52" opacity="0.32" filter={`url(#${shadowId})`} />

      {/* Back panel tab + body. */}
      <rect x="9" y="10.5" width="15" height="6" rx="3" fill={`url(#${backId})`} opacity="0.9" />
      <rect x="6" y="13" width="44" height="31" rx="7" fill={`url(#${backId})`} />

      {/* Document peeking from the back, rotated left. */}
      <g style={docStyle(0, peeked)}>
        <rect x="13" y="5" width="23" height="28" rx="3" fill="#dbeafe" stroke="#bfdbfe" strokeWidth="0.7" />
        <LineDetails x={17} y={9.5} widths={[11, 8, 10]} fill="#93c5fd" />
      </g>

      {/* Document peeking from the back, rotated right. */}
      <g style={docStyle(1, peeked)}>
        <rect x="20" y="4" width="23" height="28" rx="3" fill="#f8fbff" stroke="#dbeafe" strokeWidth="0.7" />
        <LineDetails x={24} y={8.5} widths={[10, 13, 8]} fill="#a5c8f5" />
      </g>

      {/* Front document: carries the variant motif in its exposed top band. */}
      <g style={docStyle(2, peeked)}>
        <rect x="16.5" y="6" width="23" height="29" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.7" />
        {variant === 'code' ? (
          <>
            <text x="20" y="13.5" fontSize="6.5" fontWeight="700" fill="#2563eb" fontFamily="ui-monospace, monospace">
              {'>_'}
            </text>
            <LineDetails x={20} y={16.5} widths={[14, 10, 12]} fill="#93c5fd" />
          </>
        ) : (
          <>
            <Trophy x={30} y={7.5} width={9} height={9} color="#b45309" fill="#fbbf24" strokeWidth={2} />
            <LineDetails x={20} y={19} widths={[14, 10]} fill="#c3d9f7" />
          </>
        )}
      </g>

      {/* Translucent front pocket covering the lower ~60% of the panel. */}
      <rect x="6" y="25" width="44" height="19" rx="7" fill={`url(#${frontId})`} stroke="#e0f2fe" strokeOpacity="0.75" strokeWidth="0.8" />
      <g clipPath={`url(#${clipId})`}>
        <polygon points="13,44 25,25 32,25 20,44" fill="#ffffff" opacity="0.12" />
      </g>
      <rect x="11" y="28.5" width="34" height="2.6" rx="1.3" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}
