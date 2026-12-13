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
import { content, type SocialLink } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { AppIcon, GlassSquircle } from './AppIcon';
import { GithubGlyph, LinkedinGlyph } from './BrandIcons';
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

/** Dock social ids: the exhaustive set of content socials with dock brand icons. */
type SocialId = 'github' | 'linkedin';

const SOCIAL_ICONS: Record<SocialId, { gradient: string; Glyph: typeof GithubGlyph }> = {
  github: { gradient: 'from-neutral-700 to-neutral-900 dark:from-neutral-600 dark:to-neutral-800', Glyph: GithubGlyph },
  linkedin: { gradient: 'from-sky-400 to-blue-700', Glyph: LinkedinGlyph },
};

function isSocialId(id: string): id is SocialId {
  return Object.prototype.hasOwnProperty.call(SOCIAL_ICONS, id);
}

type DockSocial = Omit<SocialLink, 'id'> & { id: SocialId };

export function Dock({ windowManagerState, onOpenApp, activeAppId, onHome, isMobile }: Props) {
  // Continuous magnification + launch bounce; both off under reduced
  // motion / low power (identical layout, scale 1) and on touch/mobile
  // (v2 ticket 06: static tiles, tap feedback only, no stuck scale).
  const motionDisabled = useMotionDisabled();
  const touchStatic = isMobile ?? onHome !== undefined;
  const effectsDisabled = motionDisabled || touchStatic;

  // Dock order follows the content socials order, restricted to the
  // exhaustive SocialId set above (unknown ids are excluded by type).
  const socials: DockSocial[] = content.identity.socials.filter(
    (s): s is DockSocial => isSocialId(s.id),
  );
  const itemCount = APPS.length + socials.length;

  // Motion values only: no React state per mousemove (v3 ticket 01).
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const centersRef = useRef<number[]>([]);
  const measuredRef = useRef(false);
  const [bouncingId, setBouncingId] = useState<AppId | null>(null);
  const bounceTimer = useRef<number | undefined>(undefined);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const [openSocialId, setOpenSocialId] = useState<SocialId | null>(null);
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

  // Clear the launch-bounce timer on unmount (no setState after unmount).
  useEffect(() => () => window.clearTimeout(bounceTimer.current), []);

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

  function onSocialClick(event: ReactMouseEvent<HTMLButtonElement>, id: SocialId) {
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
      aria-label={content.copy.shell.dockLabel}
      className="glass fixed bottom-3 left-1/2 z-[90] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-2 rounded-[26px] px-3 pb-2 pt-2"
      onMouseEnter={onNavMouseEnter}
      onMouseMove={onNavMouseMove}
      onMouseLeave={onNavMouseLeave}
    >
      {onHome && (
        <button
          type="button"
          aria-label={content.copy.shell.dockHomeLabel}
          onClick={onHome}
          className="relative flex flex-col items-center transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          <GlassSquircle
            gradient="from-neutral-200/80 to-neutral-400/70 text-white dark:from-neutral-600/80 dark:to-neutral-800/70"
            className="h-12 w-12 max-md:h-10 max-md:w-10"
          >
            <Home className="relative h-6 w-6 max-md:h-5 max-md:w-5" />
          </GlassSquircle>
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
            aria-label={fillTemplate(content.copy.shell.dockAppLabel, { title: app.title })}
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
        const Glyph = icon.Glyph;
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
            <GlassSquircle
              gradient={`${icon.gradient} text-white`}
              className="h-12 w-12 max-md:h-10 max-md:w-10"
            >
              <Glyph className="relative h-6 w-6 max-md:h-5 max-md:w-5" />
            </GlassSquircle>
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
