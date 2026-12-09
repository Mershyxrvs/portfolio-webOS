import { useRef, useState, type MouseEvent } from 'react';
import { Home } from 'lucide-react';
import { APPS, type AppId } from '../apps/registry';
import { isRunning, type WindowManagerState } from '../os/windowManager';
import { dockScaleForDistance, elementCenter, useMotionDisabled, type Point } from '../os/motion';
import { AppIcon } from './AppIcon';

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

export function Dock({ windowManagerState, onOpenApp, activeAppId, onHome, isMobile }: Props) {
  // Continuous magnification + launch bounce; both off under reduced
  // motion / low power (identical layout, scale 1) and on touch/mobile
  // (v2 ticket 06: static tiles, tap feedback only, no stuck scale).
  const motionDisabled = useMotionDisabled();
  const touchStatic = isMobile ?? onHome !== undefined;
  const effectsDisabled = motionDisabled || touchStatic;
  const [cursorX, setCursorX] = useState<number | null>(null);
  const [centers, setCenters] = useState<(number | null)[]>([]);
  const [bouncingId, setBouncingId] = useState<AppId | null>(null);
  const bounceTimer = useRef<number | undefined>(undefined);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  /** Measured center of every dock button (null entries when unmeasured). */
  function measureButtonCenters(): (Point | null)[] {
    return APPS.map((_, i) => {
      const el = buttonRefs.current[i + (onHome ? 1 : 0)] ?? buttonRefs.current[i];
      return elementCenter(el);
    });
  }

  function measureCenters(anchorIndex: number, anchorX: number) {
    const measured = measureButtonCenters().map((c) => (c ? c.x : null));
    // No layout available (jsdom/zero rects): synthesize spacing around the
    // anchor so focus/hover magnification still behaves sensibly.
    if (measured.every((c) => c === null)) {
      setCenters(APPS.map((_, i) => anchorX + (i - anchorIndex) * 56));
    } else {
      setCenters(measured.map((c, i) => c ?? anchorX + (i - anchorIndex) * 56));
    }
  }

  function pointAt(index: number, clientX?: number) {
    const el = buttonRefs.current[index + (onHome ? 1 : 0)] ?? buttonRefs.current[index];
    const center: Point | null = elementCenter(el);
    const x = clientX ?? center?.x ?? 0;
    setCursorX(x);
    measureCenters(index, center?.x ?? x);
  }

  function onNavMouseMove(e: MouseEvent<HTMLElement>) {
    if (effectsDisabled) return;
    setCursorX(e.clientX);
    // Refresh centers from live rects (cheap, per move) when measured.
    const measured = measureButtonCenters().map((c) => (c ? c.x : null));
    if (measured.some((c) => c !== null)) setCenters(measured.map((c, i) => c ?? e.clientX + (i * 56)));
  }

  function onNavMouseLeave() {
    setCursorX(null);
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

  return (
    <nav
      aria-label="Dock"
      className="glass fixed bottom-3 left-1/2 z-[90] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-2 rounded-[26px] px-3 pb-2 pt-2"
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
        const center = centers[i];
        const distance = cursorX === null || center === null || center === undefined
          ? Number.POSITIVE_INFINITY
          : Math.abs(cursorX - center);
        const scale = dockScaleForDistance(distance, !effectsDisabled);
        const running =
          activeAppId !== undefined ? activeAppId === app.id : isRunning(windowManagerState, app.id);
        const bouncing = !effectsDisabled && bouncingId === app.id;
        return (
          <button
            key={app.id}
            ref={(el) => { buttonRefs.current[i + (onHome ? 1 : 0)] = el; }}
            type="button"
            data-dock-app={app.id}
            aria-label={`${app.title} (dock)`}
            aria-current={activeAppId === app.id ? 'true' : undefined}
            onClick={() => launch(app)}
            onMouseEnter={() => { if (!effectsDisabled) pointAt(i); }}
            onFocus={() => { if (!effectsDisabled) pointAt(i); }}
            onBlur={() => setCursorX(null)}
            className={`group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500${touchStatic ? ' active:scale-95' : ''}`}
            style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center', transition: effectsDisabled ? 'none' : 'transform 140ms ease-out' }}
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
          </button>
        );
      })}
    </nav>
  );
}
