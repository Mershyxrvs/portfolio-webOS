import { useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { AppEntry } from '../apps/registry';
import {
  clampWindowPosition,
  MENU_BAR_HEIGHT,
  type WindowState,
} from '../os/windowManager';

interface Props {
  app: AppEntry;
  win: WindowState;
  focused: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onFocus: () => void;
  onMove: (x: number, y: number, viewport: { width: number; height: number }) => void;
  children: ReactNode;
}

const lightBtn =
  'h-3.5 w-3.5 rounded-full ring-1 ring-black/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

export function WindowFrame({ app, win, focused, onClose, onMinimize, onToggleMaximize, onFocus, onMove, children }: Props) {
  const reduced = useReducedMotion();
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  function onTitlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: win.geometry.x, origY: win.geometry.y };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onTitlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || win.maximized) return;
    // Clamp with the viewport at drag time so the titlebar (and a usable
    // slice of the window) can never be dragged off-screen.
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const pos = clampWindowPosition(
      win.geometry,
      d.origX + (e.clientX - d.startX),
      d.origY + (e.clientY - d.startY),
      viewport,
    );
    onMove(pos.x, pos.y, viewport);
  }
  function endDrag() {
    dragRef.current = null;
  }

  // Maximized fills the viewport below the menu bar (full width, down to the
  // viewport bottom); the floating dock may overlay it.
  const style = win.maximized
    ? { left: 0, top: MENU_BAR_HEIGHT, width: '100%', height: `calc(100% - ${MENU_BAR_HEIGHT}px)`, zIndex: win.zIndex }
    : { left: win.geometry.x, top: win.geometry.y, width: win.geometry.width, height: win.geometry.height, zIndex: win.zIndex };

  const spring = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 320, damping: 30 };

  // Keyboard activation (click detail 0) of Close/Minimize unmounts this
  // window; without this, focus would drop to <body>. Land it on the app's
  // persistent dock button instead, so Enter restores/reopens right away.
  // Mouse clicks (detail >= 1) keep their existing focus behaviour.
  function focusDockButton() {
    document.querySelector<HTMLElement>(`[data-dock-app="${app.id}"]`)?.focus();
  }
  function onCloseClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (e.detail === 0) focusDockButton();
    onClose();
  }
  function onMinimizeClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (e.detail === 0) focusDockButton();
    onMinimize();
  }

  return (
    <motion.section
      role="dialog"
      aria-label={app.title}
      data-app-id={app.id}
      data-maximized={win.maximized ? 'true' : 'false'}
      data-focused={focused ? 'true' : 'false'}
      onPointerDown={onFocus}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
      transition={reduced ? { duration: 0 } : spring}
      className={`glass-window fixed flex flex-col overflow-hidden rounded-2xl ${focused ? '' : 'opacity-[0.97]'}`}
      style={style}
    >
      <div
        className="relative flex h-11 shrink-0 cursor-grab items-center px-3 active:cursor-grabbing"
        onPointerDown={onTitlePointerDown}
        onPointerMove={onTitlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: 'none' }}
      >
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`Close ${app.title} window`} onClick={onCloseClick} className={`${lightBtn} bg-[#ff5f57]`} />
          <button type="button" aria-label={`Minimize ${app.title} window`} onClick={onMinimizeClick} className={`${lightBtn} bg-[#febc2e]`} />
          {win.maximized ? (
            <button type="button" aria-label={`Restore ${app.title} window`} onClick={onToggleMaximize} className={`${lightBtn} bg-[#28c840]`} />
          ) : (
            <button type="button" aria-label={`Maximize ${app.title} window`} onClick={onToggleMaximize} className={`${lightBtn} bg-[#28c840]`} />
          )}
        </div>
        <h2 className="font-mono-os pointer-events-none absolute left-1/2 -translate-x-1/2 text-[13px] font-medium text-neutral-700 dark:text-neutral-200">
          {app.windowPath}
        </h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </motion.section>
  );
}
