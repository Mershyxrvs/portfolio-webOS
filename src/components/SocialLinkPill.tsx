import { safeHref, type SocialLink } from '../content/content';

interface Props {
  link: Pick<SocialLink, 'label' | 'url'>;
  /** Extra classes (e.g. vertical padding differs between About Me and Contact). */
  className?: string;
}

/** Shared social-link pill used by About Me and Contact. */
export function SocialLinkPill({ link, className = '' }: Props) {
  const href = safeHref(link.url);
  const external = href?.startsWith('http') ?? false;
  const classes = `rounded-full bg-white/50 font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20 ${className}`;
  // Unsafe scheme (e.g. javascript:) from content: render inert text, never a link.
  if (!href) {
    return (
      <span aria-disabled="true" className={classes}>
        {link.label}
      </span>
    );
  }
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      className={classes}
    >
      {link.label}
    </a>
  );
}
