import { useEffect, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react';
import { animate as animateValue, motion, useMotionValue, type AnimationPlaybackControls } from 'framer-motion';
import type { AppEntry } from '../apps/registry';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import {
  clampWindowPosition,
  DOCK_CLEARANCE,
  MENU_BAR_HEIGHT,
  resizeGeometry,
  type ResizeEdge,
  type WindowGeometry,
  type WindowState,
} from '../os/windowManager';
import {
  dockIconSelector,
  measureElementCenter,
  jelloForVelocity,
  originTransformFor,
  useMotionDisabled,
  type OriginTransform,
  type Point,
} from '../os/motion';

interface Props {
  app: AppEntry;
  win: WindowState;
  focused: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onFocus: () => void;
  onMove: (x: number, y: number, viewport: { width: number; height: number }) => void;
  /** Free-resize commit: geometry is already clamped to the work area. */
  onResize: (geometry: WindowGeometry) => void;
  /** Center (viewport px) of the icon this window was launched from, if measured. */
  originPoint?: Point | null;
  /**
   * Pending terminal-originated fade-close request for this window (v3:
   * fade+scale in place instead of v2 dock travel). Consumed once
   * (nonce); the owner clears it via onFadeCloseSettled when the fade
   * commits, and clears it early to cancel a pending fade on reopen.
   */
  fadeCloseRequest?: { nonce: number } | null;
  onFadeCloseSettled?: () => void;
  children: ReactNode;
}

const controlBtn =
  'h-3.5 w-3.5 rounded-full ring-1 ring-black/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

/** How long the genie minimize travel runs before the real state change. */
const TRAVEL_MS = 420;
/** v3 close fade: opacity to 0 with a slight scale-down over ~200ms. */
const FADE_CLOSE_MS = 200;
const FADE_CLOSE_SCALE = 0.96;

/** Eight resize grips: four edges plus four corners. */
const RESIZE_HANDLES: Array<{ edge: ResizeEdge; className: string }> = [
  { edge: 'n', className: 'inset-x-2 top-0 h-1.5 cursor-ns-resize' },
  { edge: 's', className: 'inset-x-2 bottom-0 h-1.5 cursor-ns-resize' },
  { edge: 'e', className: 'inset-y-2 right-0 w-1.5 cursor-ew-resize' },
  { edge: 'w', className: 'inset-y-2 left-0 w-1.5 cursor-ew-resize' },
  { edge: 'ne', className: 'right-0 top-0 h-3 w-3 cursor-nesw-resize' },
  { edge: 'nw', className: 'left-0 top-0 h-3 w-3 cursor-nwse-resize' },
  { edge: 'se', className: 'bottom-0 right-0 h-3 w-3 cursor-nwse-resize' },
  { edge: 'sw', className: 'bottom-0 left-0 h-3 w-3 cursor-nesw-resize' },
];

export function WindowFrame({ app, win, focused, onClose, onMinimize, onToggleMaximize, onFocus, onMove, onResize, originPoint, fadeCloseRequest, onFadeCloseSettled, children }: Props) {
  const motionDisabled = useMotionDisabled();
  const dragRef = useRef<{
    startX: number; startY: number; origX: number; origY: number;
    lastX: number; lastY: number; lastT: number; vx: number; vy: number;
  } | null>(null);
  const resizeRef = useRef<{
    edge: ResizeEdge; startX: number; startY: number; orig: WindowGeometry;
  } | null>(null);
  const travelTimer = useRef<number | undefined>(undefined);
  const fadeTimer = useRef<number | undefined>(undefined);
  const decayTimer = useRef<number | undefined>(undefined);
  const [travel, setTravel] = useState<{ transform: OriginTransform } | null>(null);
  const [closing, setClosing] = useState(false);

  // Jello: motion values set directly from drag velocity while dragging;
  // on release an under-damped spring animates them back to identity, so
  // the settle overshoots subtly before coming to rest.
  const skewX = useMotionValue(0);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);
  const jelloControls = useRef<AnimationPlaybackControls[]>([]);

  function setJello(vx: number, vy: number) {
    const j = jelloForVelocity(vx, vy, !motionDisabled && !win.maximized);
    skewX.set(j.skewX);
    scaleX.set(j.scaleX);
    scaleY.set(j.scaleY);
  }

  // Stationary-hold decay: while dragging, if no move events arrive, poll
  // the last-move timestamp and decay the smoothed velocity toward zero so
  // the wobble springs back to identity BEFORE pointerup.
  function startDecayPolling() {
    stopDecayPolling();
    decayTimer.current = window.setInterval(() => {
      const d = dragRef.current;
      if (!d) { stopDecayPolling(); return; }
      if (Date.now() - d.lastT < 120) return;
      d.vx *= 0.4;
      d.vy *= 0.4;
      setJello(d.vx, d.vy);
      if (Math.hypot(d.vx, d.vy) < 60) { d.vx = 0; d.vy = 0; setJello(0, 0); }
    }, 40);
  }
  function stopDecayPolling() {
    window.clearInterval(decayTimer.current);
    decayTimer.current = undefined;
  }

  function onTitlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    jelloControls.current.forEach((c) => c.stop());
    dragRef.current = {
      startX: e.clientX, startY: e.clientY, origX: win.geometry.x, origY: win.geometry.y,
      lastX: e.clientX, lastY: e.clientY, lastT: Date.now(), vx: 0, vy: 0,
    };
    startDecayPolling();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onTitlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || win.maximized) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const pos = clampWindowPosition(
      win.geometry,
      d.origX + (e.clientX - d.startX),
      d.origY + (e.clientY - d.startY),
      viewport,
    );
    onMove(pos.x, pos.y, viewport);
    // Smoothed pointer velocity (px/s) feeds the jello springs.
    const now = Date.now();
    const dt = Math.max(8, now - d.lastT) / 1000;
    const instVx = (e.clientX - d.lastX) / dt;
    const instVy = (e.clientY - d.lastY) / dt;
    d.vx = d.vx * 0.35 + instVx * 0.65;
    d.vy = d.vy * 0.35 + instVy * 0.65;
    d.lastX = e.clientX; d.lastY = e.clientY; d.lastT = now;
    setJello(d.vx, d.vy);
  }
  function endDrag() {
    dragRef.current = null;
    stopDecayPolling();
    // Release: under-damped springs return to identity with subtle overshoot.
    if (motionDisabled) {
      skewX.set(0);
      scaleX.set(1);
      scaleY.set(1);
      return;
    }
    jelloControls.current.forEach((c) => c.stop());
    jelloControls.current = [
      animateValue(skewX, 0, { type: 'spring', stiffness: 340, damping: 11, mass: 0.7 }),
      animateValue(scaleX, 1, { type: 'spring', stiffness: 280, damping: 11, mass: 0.7 }),
      animateValue(scaleY, 1, { type: 'spring', stiffness: 280, damping: 11, mass: 0.7 }),
    ];
  }

  function onResizePointerDown(edge: ResizeEdge, e: ReactPointerEvent<HTMLDivElement>) {
    if (win.maximized) return;
    resizeRef.current = {
      edge,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...win.geometry },
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onResizePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const r = resizeRef.current;
    if (!r || win.maximized) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    onResize(
      resizeGeometry(
        r.orig,
        r.edge,
        e.clientX - r.startX,
        e.clientY - r.startY,
        app.minSize,
        viewport,
      ),
    );
  }
  function endResize() {
    resizeRef.current = null;
  }

  // Window rect at committed geometry (maximized fills the work area between
  // the menu bar and the dock — v5-03 keeps the dock off window content).
  const rect = win.maximized
    ? { x: 0, y: MENU_BAR_HEIGHT, width: typeof window !== 'undefined' ? window.innerWidth : win.geometry.width, height: typeof window !== 'undefined' ? window.innerHeight - MENU_BAR_HEIGHT - DOCK_CLEARANCE : win.geometry.height }
    : win.geometry;

  const openOrigin = !motionDisabled ? originTransformFor(rect, originPoint ?? null) : null;

  const style = win.maximized
    ? { left: 0, top: MENU_BAR_HEIGHT, width: '100%', height: `calc(100% - ${MENU_BAR_HEIGHT + DOCK_CLEARANCE}px)`, zIndex: win.zIndex }
    : { left: win.geometry.x, top: win.geometry.y, width: win.geometry.width, height: win.geometry.height, zIndex: win.zIndex };

  const spring = motionDisabled
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 320, damping: 24 };

  // Keyboard activation (click detail 0) of Close/Minimize unmounts this
  // window; without this, focus would drop to <body>. Land it on the app's
  // persistent dock button instead, so Enter restores/reopens right away.
  function focusDockButton() {
    document.querySelector<HTMLElement>(dockIconSelector(app.id))?.focus();
  }

  /** Start a genie-lite minimize travel, then commit. (Close no longer travels.) */
  function travelTo(point: Point | null, commit: () => void) {
    if (motionDisabled) { commit(); return; }
    const t = originTransformFor(rect, point);
    if (!t) { commit(); return; } // unmeasured target: plain fallback, no travel
    setTravel({ transform: t });
    window.clearTimeout(travelTimer.current);
    travelTimer.current = window.setTimeout(commit, TRAVEL_MS);
  }

  const fadeStartZRef = useRef<number | null>(null);

  function cancelFadeClose() {
    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = undefined;
    fadeStartZRef.current = null;
    setClosing(false);
  }

  /**
   * v3 delay-commit fade-close: play opacity->0 + scale-down in place for
   * ~200ms, then dispatch the real close and settle the owner's request.
   * Minimized state is untouched (close only commits after the fade, and
   * only while this frame is still mounted/open — see cleanup + the
   * request-clear cancel effect below). Disabled motion commits instantly.
   */
  function fadeClose() {
    if (closing) return;
    if (motionDisabled) {
      onFadeCloseSettled?.();
      onClose();
      return;
    }
    // A fade supersedes any in-flight minimize travel for this window.
    window.clearTimeout(travelTimer.current);
    setTravel(null);
    fadeStartZRef.current = win.zIndex;
    setClosing(true);
    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => {
      fadeTimer.current = undefined;
      onFadeCloseSettled?.();
      onClose();
    }, FADE_CLOSE_MS);
  }

  function onCloseClick(e: React.MouseEvent<HTMLButtonElement>) {
    // Keyboard activation (detail 0): dock focus must happen at click time,
    // before the fade unmounts this window (v2-07 behavior, preserved).
    if (e.detail === 0) focusDockButton();
    fadeClose();
  }
  function onMinimizeClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (e.detail === 0) focusDockButton();
    const point = measureElementCenter(dockIconSelector(app.id));
    travelTo(point, onMinimize);
  }

  // Terminal-originated fade-close (close <app> / exit): same fade as the
  // window-control close, then dispatch the real close. The request is
  // consumed exactly once (nonce) and settled (cleared) by this frame at
  // commit time; the owner may also clear it early to cancel (reopen).
  const consumedFadeNonce = useRef<number | null>(null);
  useEffect(() => {
    if (!fadeCloseRequest) return;
    if (consumedFadeNonce.current === fadeCloseRequest.nonce) return;
    consumedFadeNonce.current = fadeCloseRequest.nonce;
    fadeClose();
    // fadeCloseRequest nonce drives this; fadeClose reads the current
    // render's motionDisabled/onClose at consumption time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fadeCloseRequest, motionDisabled]);

  // Reopen during the fade cancels the pending close, via two signals:
  // (1) terminal path: the owner clears its request (openApp/overview/
  //     spotlight cancel) — only counts if a request was actually present
  //     (window-control fades have no owner request);
  // (2) any path: a WM `open`/bring-to-front bumps zIndex, unlike the
  //     zIndex captured when the fade started (dock/desktop/terminal
  //     reopen of a window-control-fading window lands here).
  const prevFadeRequestRef = useRef(fadeCloseRequest);
  useEffect(() => {
    const hadRequest = prevFadeRequestRef.current;
    prevFadeRequestRef.current = fadeCloseRequest;
    if (closing && hadRequest && !fadeCloseRequest) cancelFadeClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fadeCloseRequest, closing]);
  useEffect(() => {
    if (closing && fadeStartZRef.current !== null && win.zIndex !== fadeStartZRef.current) {
      cancelFadeClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.zIndex, closing]);

  // Stop decay polling + pending commits if the window unmounts mid-drag,
  // mid-travel, or mid-fade (state-driven unmount: restart/power).
  useEffect(() => () => {
    stopDecayPolling();
    jelloControls.current.forEach((c) => c.stop());
    jelloControls.current = [];
    dragRef.current = null;
    resizeRef.current = null;
    window.clearTimeout(travelTimer.current);
    window.clearTimeout(fadeTimer.current);
  }, []);

  const initial = motionDisabled
    ? { opacity: 0 }
    : openOrigin
      ? { opacity: 0, x: openOrigin.x, y: openOrigin.y, scale: openOrigin.scale }
      : { opacity: 0, scale: 0.94, y: 12 };
  // Unfocused windows dim to 0.97 via the framer opacity target (an
  // `opacity-[0.97]` class alone never applied: framer's inline opacity wins).
  const animate = motionDisabled
    ? { opacity: focused ? 1 : 0.97 }
    : closing
      ? { opacity: 0, x: 0, y: 0, scale: FADE_CLOSE_SCALE }
      : travel
        ? { opacity: 0, x: travel.transform.x, y: travel.transform.y, scale: travel.transform.scale }
        : { opacity: focused ? 1 : 0.97, x: 0, y: 0, scale: 1 };
  const closeTransition = closing
    ? { duration: FADE_CLOSE_MS / 1000, ease: 'easeOut' as const }
    : spring;
  // Exit (state-driven unmount, e.g. restart reset): quick v1-style fade so
  // the AnimatePresence clone clears promptly. After a fade/travel phase
  // the window is already invisible, so this is a no-op visually.
  const exit = motionDisabled
    ? { opacity: 0, transition: { duration: 0 } }
    : { opacity: 0, scale: 0.94, y: 16, transition: { type: 'spring' as const, stiffness: 500, damping: 40 } };

  return (
    <motion.section
      role="dialog"
      aria-label={app.title}
      data-app-id={app.id}
      data-maximized={win.maximized ? 'true' : 'false'}
      data-focused={focused ? 'true' : 'false'}
      onPointerDown={onFocus}
      initial={initial}
      animate={animate}
      exit={exit}
      transition={closeTransition}
      className={`glass-window fixed flex flex-col overflow-hidden rounded-[var(--os-radius-lg)] ${travel || closing ? 'pointer-events-none' : ''}`}
      style={{ ...style, skewX, scaleX, scaleY }}
    >
      <div
        className="relative flex h-11 shrink-0 cursor-grab items-center px-3 active:cursor-grabbing"
        onPointerDown={onTitlePointerDown}
        onPointerMove={onTitlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(e) => {
          // Double-clicking the title bar toggles maximize; a control press never does.
          if ((e.target as HTMLElement).closest('button')) return;
          onToggleMaximize();
        }}
        style={{ touchAction: 'none' }}
      >
        <h2 className="font-mono-os pointer-events-none absolute left-1/2 -translate-x-1/2 text-[13px] font-medium text-neutral-700 dark:text-neutral-200">
          {app.windowPath}
        </h2>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" aria-label={fillTemplate(content.copy.shell.windowMinimizeLabel, { title: app.title })} onClick={onMinimizeClick} className={`${controlBtn} bg-[#febc2e]`} />
          {win.maximized ? (
            <button type="button" aria-label={fillTemplate(content.copy.shell.windowRestoreLabel, { title: app.title })} onClick={onToggleMaximize} className={`${controlBtn} bg-[#28c840]`} />
          ) : (
            <button type="button" aria-label={fillTemplate(content.copy.shell.windowMaximizeLabel, { title: app.title })} onClick={onToggleMaximize} className={`${controlBtn} bg-[#28c840]`} />
          )}
          <button type="button" aria-label={fillTemplate(content.copy.shell.windowCloseLabel, { title: app.title })} onClick={onCloseClick} className={`${controlBtn} bg-[#ff5f57] hover:bg-[#e81123]`} />
        </div>
      </div>
      <div data-window-body className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      {!win.maximized &&
        RESIZE_HANDLES.map(({ edge, className }) => (
          <div
            key={edge}
            data-resize-edge={edge}
            aria-hidden="true"
            className={`absolute z-20 ${className}`}
            style={{ touchAction: 'none' }}
            onPointerDown={(e) => onResizePointerDown(edge, e)}
            onPointerMove={onResizePointerMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
          />
        ))}
    </motion.section>
  );
}
