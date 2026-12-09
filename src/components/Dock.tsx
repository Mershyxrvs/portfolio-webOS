import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject } from 'react';
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { Home } from 'lucide-react';
import { APPS, type AppId } from '../apps/registry';
import { isRunning, type WindowManagerState } from '../os/windowManager';
import {
  dockScaleForDistance,
  elementCenters,
  useMotionDisabled,
} from '../os/motion';
import { content } from '../content/content';
import { AppIcon } from './AppIcon';
import { ConfirmPopover } from './ConfirmPopover';

interface Props {
  windowManagerState: WindowManagerState;
  onOpenApp: (id: AppId, source?: 'dock' | 'desktop') => void;
  /**
   * Mobile only: app whose sheet is open. When provided (including null),
   * the running dot reflects the active mobile sheet ONLY; when omitted
   * (desktop), dots reflect desktop window-manager running state.
   */
  activeAppId?: AppId | null;
  /** Mobile only: when set, a Home button returns to the home-screen grid. */
  onHome?: () => void;
  /**
   * Mobile/touch presentation: dock tiles are static (same fallback as
   * `onHome` presence when omitted) — no magnification or launch bounce,
   * tap feedback only.
   */
  isMobile?: boolean;
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, value),
    template,
  );
}

/** Inline brand glyphs (lucide-react no longer ships brand icons). */
function GithubGlyph({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.56 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function LinkedinGlyph({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
    </svg>
  );
}

interface MagnifyingButtonProps {
  mouseX: MotionValue<number>;
  /** Centers measured once per hover session/resize (read at transform time). */
  centersRef: RefObject<number[]>;
  index: number;
  enabled: boolean;
  className?: string;
  [key: string]: unknown;
  children: ReactNode;
}

/**
 * One dock item. Scale is a spring-smoothed motion value derived from the
 * shared cursor-x motion value and the session-measured centers —
 * pointer movement never triggers a React render.
 */
function MagnifyingButton({ mouseX, centersRef, index, enabled, children, ...rest }: MagnifyingButtonProps) {
  const rawScale = useTransform(mouseX, (x) => {
    if (!enabled) return 1;
    const center = centersRef.current?.[index];
    return center === undefined ? 1 : dockScaleForDistance(Math.abs(x - center), true);
  });
  const scale = useSpring(rawScale, { stiffness: 450, damping: 32, mass: 0.6, restDelta: 0.001 });
  return (
    <motion.button
      {...rest}
      style={{ scale, transformOrigin: 'bottom center' }}
    >
      {children}
    </motion.button>
  );
}

const SOCIAL_ICONS: Record<string, { gradient: string; Glyph: typeof GithubGlyph }> = {
  github: { gradient: 'from-neutral-700 to-neutral-900 dark:from-neutral-600 dark:to-neutral-800', Glyph: GithubGlyph },
  linkedin: { gradient: 'from-sky-400 to-blue-700', Glyph: LinkedinGlyph },
};

export function Dock({ windowManagerState, onOpenApp, activeAppId, onHome, isMobile }: Props) {
  // Continuous magnification + launch bounce; both off under reduced
  // motion / low power (identical layout, scale 1) and on touch/mobile
  // (v2 ticket 06: static tiles, tap feedback only, no stuck scale).
  const motionDisabled = useMotionDisabled();
  const touchStatic = isMobile ?? onHome !== undefined;
  const effectsDisabled = motionDisabled || touchStatic;

  const socials = ['github', 'linkedin']
    .map((id) => content.identity.socials.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const itemCount = APPS.length + socials.length;

  // Motion values only: no React state per mousemove (v3 ticket 01).
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const centersRef = useRef<number[]>([]);
  const measuredRef = useRef(false);
  const [bouncingId, setBouncingId] = useState<AppId | null>(null);
  const bounceTimer = useRef<number | undefined>(undefined);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const [openSocialId, setOpenSocialId] = useState<string | null>(null);
  const socialAnchorRef = useRef<HTMLButtonElement | null>(null);

  /**
   * Consolidated-center measurement (single helper, once per hover
   * session / focus / resize — never per mousemove). Missing rects
   * (jsdom/zero layout) fall back to 56px synthetic spacing so
   * focus/hover magnification still behaves sensibly.
   */
  function measureCenters(anchorIndex = 0, anchorX = 0) {
    const points = elementCenters(itemRefs.current.slice(0, itemCount));
    const firstIdx = points.findIndex((p) => p !== null);
    const numeric = points.map((p, i) => {
      if (p) return p.x;
      if (firstIdx >= 0) return points[firstIdx]!.x + (i - firstIdx) * 56;
      return anchorX + (i - anchorIndex) * 56;
    });
    centersRef.current = numeric;
    measuredRef.current = true;
  }

  // Re-measure on resize (layout changed), feeding motion values only.
  useEffect(() => {
    if (effectsDisabled) return;
    function onResize() {
      if (measuredRef.current) {
        measureCenters();
        // Recompute transforms against the fresh centers.
        const x = mouseX.get();
        if (Number.isFinite(x)) mouseX.set(x + 0.001);
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [effectsDisabled]);

  function pointAt(index: number) {
    measureCenters(index);
    const center = centersRef.current[index];
    if (center !== undefined) mouseX.set(center);
  }

  function onNavMouseEnter(e: ReactMouseEvent<HTMLElement>) {
    if (effectsDisabled) return;
    if (!measuredRef.current) measureCenters(0, e.clientX);
    mouseX.set(e.clientX);
  }

  function onNavMouseMove(e: ReactMouseEvent<HTMLElement>) {
    if (effectsDisabled) return;
    if (!measuredRef.current) measureCenters(0, e.clientX);
    mouseX.set(e.clientX);
  }

  function onNavMouseLeave() {
    mouseX.set(Number.POSITIVE_INFINITY);
    measuredRef.current = false;
  }

  function launch(app: { id: AppId }) {
    // Bounce only on an actual open transition (closed/minimized ->
    // opening/restoring); re-clicking an already-open app just focuses it.
    const currentlyOpen = activeAppId !== undefined
      ? activeAppId === app.id
      : windowManagerState.windows[app.id]?.status === 'open';
    if (!effectsDisabled && !currentlyOpen) {
      setBouncingId(app.id);
      window.clearTimeout(bounceTimer.current);
      bounceTimer.current = window.setTimeout(() => setBouncingId(null), 560);
    }
    onOpenApp(app.id, 'dock');
  }

  function onSocialClick(event: ReactMouseEvent<HTMLButtonElement>, id: string) {
    socialAnchorRef.current = event.currentTarget;
    setOpenSocialId((current) => (current === id ? null : id));
  }

  const copy = content.copy.confirmPopover;
  const openSocial = socials.find((s) => s.id === openSocialId) ?? null;

  const itemButtonProps = (index: number) => ({
    ref: (el: HTMLButtonElement | null) => { itemRefs.current[index] = el; },
    onMouseEnter: (e: ReactMouseEvent<HTMLButtonElement>) => {
      if (effectsDisabled) return;
      if (!measuredRef.current) measureCenters(index, e.clientX);
    },
    onFocus: () => { if (!effectsDisabled) pointAt(index); },
    onBlur: () => mouseX.set(Number.POSITIVE_INFINITY),
  });

  return (
    <nav
      aria-label="Dock"
      className="glass fixed bottom-3 left-1/2 z-[90] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-2 rounded-[26px] px-3 pb-2 pt-2"
      onMouseEnter={onNavMouseEnter}
      onMouseMove={onNavMouseMove}
      onMouseLeave={onNavMouseLeave}
    >
      {onHome && (
        <button
          type="button"
          aria-label="Home screen (dock)"
          onClick={onHome}
          className="relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br from-neutral-200/80 to-neutral-400/70 text-white shadow-lg ring-1 ring-white/50 max-md:h-10 max-md:w-10 dark:from-neutral-600/80 dark:to-neutral-800/70"
          >
            <Home className="h-6 w-6 max-md:h-5 max-md:w-5" />
          </span>
        </button>
      )}
      {APPS.map((app, i) => {
        const running =
          activeAppId !== undefined ? activeAppId === app.id : isRunning(windowManagerState, app.id);
        const bouncing = !effectsDisabled && bouncingId === app.id;
        return (
          <MagnifyingButton
            key={app.id}
            mouseX={mouseX}
            centersRef={centersRef}
            index={i}
            enabled={!effectsDisabled}
            type="button"
            data-dock-app={app.id}
            aria-label={`${app.title} (dock)`}
            aria-current={activeAppId === app.id ? 'true' : undefined}
            onClick={() => launch(app)}
            className={`group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500${touchStatic ? ' active:scale-95' : ''}`}
            {...itemButtonProps(i)}
          >
            <span
              {...(bouncing ? { 'data-launch-bounce': 'true' } : {})}
              style={bouncing ? { animation: 'dockLaunchBounce 560ms cubic-bezier(0.34, 1.56, 0.64, 1)' } : undefined}
              className="flex"
            >
              <AppIcon
                app={app}
                className="h-12 w-12 max-md:h-10 max-md:w-10"
                iconClassName="h-6 w-6 max-md:h-5 max-md:w-5"
              />
            </span>
            {running && (
              <span
                data-testid={`dock-dot-${app.id}`}
                aria-hidden="true"
                className="absolute -bottom-1.5 h-1.5 w-1.5 rounded-full bg-neutral-800/80 dark:bg-white/90"
              />
            )}
          </MagnifyingButton>
        );
      })}
      {socials.length > 0 && (
        <span aria-hidden="true" className="mx-0.5 mb-1 h-10 w-px self-center bg-neutral-400/50 dark:bg-white/25" />
      )}
      {socials.map((social, sIdx) => {
        const index = APPS.length + sIdx;
        const icon = SOCIAL_ICONS[social.id];
        const Glyph = icon?.Glyph ?? GithubGlyph;
        return (
          <MagnifyingButton
            key={social.id}
            mouseX={mouseX}
            centersRef={centersRef}
            index={index}
            enabled={!effectsDisabled}
            type="button"
            data-dock-social={social.id}
            aria-label={fillTemplate(copy.socialAriaLabel, { label: social.label })}
            aria-haspopup="dialog"
            aria-expanded={openSocialId === social.id}
            onClick={(e: ReactMouseEvent<HTMLButtonElement>) => onSocialClick(e, social.id)}
            className={`group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500${touchStatic ? ' active:scale-95' : ''}`}
            {...itemButtonProps(index)}
          >
            <span
              aria-hidden="true"
              className={`relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br text-white shadow-lg ring-1 ring-white/40 max-md:h-10 max-md:w-10 ${icon?.gradient ?? 'from-neutral-500 to-neutral-700'}`}
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-white/5 to-black/10" />
              <Glyph className="relative h-6 w-6 max-md:h-5 max-md:w-5" />
            </span>
          </MagnifyingButton>
        );
      })}
      {openSocial && (
        <ConfirmPopover
          variant="confirm-visit"
          anchorRef={socialAnchorRef as RefObject<HTMLElement | null>}
          title={fillTemplate(copy.titleVisit, { label: openSocial.label })}
          body={fillTemplate(copy.bodyVisit, { destination: openSocial.url })}
          cancelLabel={copy.cancel}
          visitLabel={copy.visit}
          visitUrl={openSocial.url}
          onDismiss={() => setOpenSocialId(null)}
        />
      )}
    </nav>
  );
}
