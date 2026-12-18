import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'framer-motion';
import { APPS, type AppEntry, type AppId } from '../apps/registry';
import { useMotionDisabled } from '../os/motion';
import { content, type SocialLink } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { AppIcon, GlassSquircle } from './AppIcon';
import { BRAND_SOCIAL_ICONS, isBrandSocialId, type BrandSocialId } from './BrandIcons';
import { ConfirmPopover } from './ConfirmPopover';

interface EntryProps {
  app: AppEntry;
  onOpenApp: (id: AppId, source?: 'dock' | 'desktop') => void;
}

/**
 * One desktop entry (v3-05): presentation kind comes from the registry
 * (`desktopKind`) — folder entries render the v4 pocket folder (front
 * document variant from registry `folderVariant`), app entries render the
 * squircle tile directly.
 *
 * Hover/press feedback is transform/opacity-only (lift + slight scale with
 * a spring settle on hover, press squash, and an opacity-driven glow halo;
 * pocket documents additionally peek up with a stagger on folder hover) and
 * is fully gated by `useMotionDisabled` (reduced-motion/low-power gives the
 * identical static layout). Hover is pointer-type gated: touch pointers
 * never trigger hover lift, so taps cannot leave a stuck hover state.
 */
function DesktopEntry({ app, onOpenApp }: EntryProps) {
  const motionDisabled = useMotionDisabled();
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  // Last pointer type seen: touch compat mouseenter events (fired after a
  // tap) must not lift the entry, so mouseenter checks this ref.
  const lastPointerType = useRef<string>('');

  // Touch pointers must not lift the entry on tap; an absent pointerType
  // (synthetic/test events) is treated as a fine pointer.
  const isFinePointer = (e: ReactPointerEvent<HTMLElement>) =>
    !e.pointerType || e.pointerType === 'mouse' || e.pointerType === 'pen';

  const resetHoverState = () => {
    lastPointerType.current = '';
    setHovered(false);
    setPressed(false);
  };

  const animate = motionDisabled
    ? { y: 0, scale: 1 }
    : pressed
      ? { y: -1, scale: 0.94 }
      : hovered
        ? { y: -4, scale: 1.06 }
        : { y: 0, scale: 1 };

  return (
    <motion.button
      type="button"
      aria-label={fillTemplate(content.copy.shell.openAppLabel, { title: app.title })}
      data-desktop-app={app.id}
      onClick={() => onOpenApp(app.id, 'desktop')}
      // pointerover/out (not enter/leave): React synthesizes enter/leave
      // from over/out, and over carries the pointerType needed for the
      // touch gate before any compat mouseenter arrives.
      onPointerOver={(e) => {
        lastPointerType.current = e.pointerType ?? '';
        if (!motionDisabled && isFinePointer(e)) setHovered(true);
      }}
      onMouseEnter={() => {
        if (!motionDisabled && lastPointerType.current !== 'touch') setHovered(true);
      }}
      onPointerOut={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) resetHoverState();
      }}
      onPointerLeave={resetHoverState}
      onMouseLeave={resetHoverState}
      onPointerDown={(e) => {
        lastPointerType.current = e.pointerType ?? '';
        if (!motionDisabled && isFinePointer(e)) setPressed(true);
      }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      // Keyboard focus gets the same lift/halo feedback as pointer hover.
      onFocus={() => { if (!motionDisabled) setHovered(true); }}
      onBlur={resetHoverState}
      initial={false}
      animate={animate}
      transition={
        motionDisabled
          ? { duration: 0 }
          : { type: 'spring' as const, stiffness: 420, damping: 17, mass: 0.55 }
      }
      className="group relative flex w-[76px] flex-col items-center gap-1 rounded-lg p-1.5 text-white drop-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {/* Glow halo: opacity-only, behind the icon artwork. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-0 h-14 w-14 -translate-x-1/2 rounded-full bg-blue-300/50 blur-md transition-opacity duration-200 ${
          !motionDisabled && hovered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <span className="relative">
        {app.desktopKind === 'folder' ? (
          <AppIcon app={app} variant="folder" peeked={!motionDisabled && hovered} />
        ) : (
          <AppIcon app={app} className="h-12 w-12" iconClassName="h-6 w-6" />
        )}
      </span>
      {/* Dark pill keeps white label text legible over bright wallpaper areas. */}
      <span className="relative rounded bg-black/45 px-1 text-[11px] font-medium leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
        {app.title}
      </span>
    </motion.button>
  );
}

type DesktopSocial = Omit<SocialLink, 'id'> & { id: BrandSocialId };

/**
 * Right-hand desktop social entry (v5-03): the same glass tile language as
 * the dock, but the external-link confirmation is mandatory before opening
 * GitHub/LinkedIn. Cancel returns focus to the tile and stays put.
 */
function DesktopSocialEntry({ social }: { social: DesktopSocial }) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const copy = content.copy.confirmPopover;
  const icon = BRAND_SOCIAL_ICONS[social.id];
  const Glyph = icon.Glyph;
  return (
    <div className="flex w-[76px] flex-col items-center gap-1">
      <button
        ref={anchorRef}
        type="button"
        data-desktop-social={social.id}
        aria-label={fillTemplate(copy.desktopSocialAriaLabel, { label: social.label })}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <GlassSquircle gradient={`${icon.gradient} text-white`} className="h-12 w-12">
          <Glyph className="relative h-6 w-6" />
        </GlassSquircle>
      </button>
      <span className="rounded bg-black/45 px-1 text-[11px] font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
        {social.label}
      </span>
      {open && (
        <ConfirmPopover
          variant="confirm-visit"
          anchorRef={anchorRef}
          title={fillTemplate(copy.titleVisit, { label: social.label })}
          body={fillTemplate(copy.bodyVisit, { destination: social.url })}
          cancelLabel={copy.cancel}
          visitLabel={copy.visit}
          visitUrl={social.url}
          onDismiss={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function DesktopIcons({ onOpenApp }: { onOpenApp: (id: AppId, source?: 'dock' | 'desktop') => void }) {
  const socials = content.identity.socials.filter(
    (s): s is DesktopSocial => isBrandSocialId(s.id),
  );
  return (
    <>
      <div className="fixed left-3 top-12 z-[1] flex flex-col gap-4" aria-label={content.copy.shell.desktopIconsLabel}>
        {APPS.map((app) => (
          <DesktopEntry key={app.id} app={app} onOpenApp={onOpenApp} />
        ))}
      </div>
      {socials.length > 0 && (
        <div
          className="fixed right-3 top-12 z-[1] flex flex-col gap-4"
          aria-label={content.copy.shell.desktopSocialsLabel}
        >
          {socials.map((social) => (
            <DesktopSocialEntry key={social.id} social={social} />
          ))}
        </div>
      )}
    </>
  );
}
