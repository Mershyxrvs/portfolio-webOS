import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronRight, Code2, Download, Mail, MapPin, Send } from 'lucide-react';
import { content, safeHref, type SocialLink } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { ConfirmPopover } from '../components/ConfirmPopover';
import { BRAND_SOCIAL_ICONS, isBrandSocialId } from '../components/BrandIcons';
import {
  EMAIL_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  validateContactForm,
  buildMailto,
  hasErrors,
  type ContactFormErrors,
  type ContactFormValues,
} from './contactForm';

export interface ContactWindowProps {
  /** Defaults to content.contactFormEndpoint ('' = unconfigured -> mailto). */
  formEndpoint?: string;
  /** Seam for tests / hosts: receives the composed mailto URL on the fallback path. */
  onMailto?: (url: string) => void;
  /** Seam for tests: fetch implementation used on the endpoint path. */
  fetchFn?: typeof fetch;
}

const inputClass =
  'w-full rounded-xl bg-white/70 px-3 py-2 text-sm ring-1 ring-black/15 placeholder:text-neutral-500 focus-visible:outline-2 focus-visible:outline-sky-500 max-md:min-h-11 dark:bg-white/10 dark:ring-white/20 dark:placeholder:text-neutral-400';

const errorClass = 'mt-1 text-xs font-medium text-red-700 dark:text-red-300';

type SubmitStatus = { kind: 'mailto' | 'success' | 'failure' } | null;

/** Email first (direct action), then the confirmed external profiles. */
const SHORTCUT_RANK: Record<string, number> = { email: 0, github: 1, linkedin: 2 };
const UNRANKED_SHORTCUT = Object.keys(SHORTCUT_RANK).length;

function shortcutRank(id: string): number {
  return SHORTCUT_RANK[id] ?? UNRANKED_SHORTCUT;
}

/** What a shortcut card shows under its label: the address, not the raw URL. */
function shortcutValue(link: SocialLink, email: string): string {
  if (link.url.startsWith('mailto:')) return email;
  try {
    const url = new URL(link.url);
    const host = url.hostname.replace(/^www\./, '');
    return url.pathname === '/' ? host : `${host}${url.pathname}`;
  } catch {
    return link.url;
  }
}

/**
 * Contact (v5 parity): the design page's split layout. The left profile pane
 * carries the supplied 3D avatar, identity, availability and the full-value
 * shortcut rows; the right pane is the message form. Both panes are one flex
 * column on mobile (stacked) and side by side from `md`. Email opens directly;
 * GitHub/LinkedIn keep the shared external-link confirmation. The form keeps
 * its validation, endpoint-or-mailto fallback and announced statuses.
 */
export function ContactWindow(props: ContactWindowProps) {
  const { identity } = content;
  const copy = content.copy.contact;
  const confirmCopy = content.copy.confirmPopover;
  const [values, setValues] = useState<ContactFormValues>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>(null);
  const [pending, setPending] = useState(false);
  const [openShortcutId, setOpenShortcutId] = useState<string | null>(null);
  const shortcutAnchorRef = useRef<HTMLButtonElement | null>(null);
  // P2: abort an in-flight submit on unmount and never setState after it.
  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const shortcuts: SocialLink[] = [...identity.socials].sort(
    (a, b) => shortcutRank(a.id) - shortcutRank(b.id),
  );
  if (!shortcuts.some((s) => s.id === 'email')) {
    shortcuts.unshift({ id: 'email', label: copy.emailShortcutLabel, url: `mailto:${identity.email}` });
  }
  const openShortcut = shortcuts.find((s) => s.id === openShortcutId) ?? null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const nextErrors = validateContactForm(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    const endpoint = (props.formEndpoint ?? content.contactFormEndpoint).trim();
    if (!endpoint) {
      const url = buildMailto(identity.email, values);
      if (props.onMailto) props.onMailto(url);
      else window.location.href = url;
      setStatus({ kind: 'mailto' });
      return;
    }

    const doFetch = props.fetchFn ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
    setPending(true);
    setStatus(null);
    // 10s timeout (weather uses 4s): a hanging endpoint must not strand the
    // user on "Sending…" forever. Abort on unmount via abortRef cleanup.
    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await doFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Form endpoint responded ${res.status}`);
      if (!mountedRef.current) return;
      setStatus({ kind: 'success' });
      setValues({ name: '', email: '', subject: '', message: '' });
    } catch {
      if (mountedRef.current) setStatus({ kind: 'failure' });
    } finally {
      window.clearTimeout(timeout);
      if (abortRef.current === controller) abortRef.current = null;
      if (mountedRef.current) setPending(false);
    }
  }

  function setField(field: keyof ContactFormValues) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      setErrors((err) => ({ ...err, [field]: undefined }));
    };
  }

  function counter(field: 'subject' | 'message', value: string, max: number) {
    const label = field === 'subject' ? copy.subjectLabel : copy.messageLabel;
    return (
      <span
        id={`contact-${field}-count`}
        aria-label={fillTemplate(copy.counterLabel, {
          field: label,
          count: String(value.length),
          max: String(max),
        })}
        className="text-xs tabular-nums opacity-70"
      >
        {fillTemplate(copy.counter, { count: String(value.length), max: String(max) })}
      </span>
    );
  }

  return (
    <div className="flex min-w-0 flex-col text-neutral-800 dark:text-neutral-100 md:flex-row md:items-stretch">
      <aside
        aria-label={copy.profileLabel}
        className="flex min-w-0 flex-col gap-4 border-b border-black/10 bg-white/25 p-4 sm:p-6 md:w-80 md:shrink-0 md:border-b-0 md:border-r dark:border-white/15 dark:bg-white/5 lg:w-96"
      >
        <div className="flex min-w-0 items-start gap-4">
          <img
            src={identity.avatar3dPath}
            alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
            className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-lg ring-1 ring-white/60"
          />
          <div className="min-w-0">
            <h3 className="text-2xl font-bold leading-tight">{identity.name}</h3>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
            <p className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {copy.openToWork}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm opacity-80">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
              {identity.location}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm opacity-80">
              <Code2 aria-hidden="true" className="h-4 w-4 shrink-0" />
              {copy.focus}
            </p>
          </div>
        </div>

        <p className="text-sm leading-relaxed opacity-90">{identity.tagline}</p>

        <div role="group" aria-label={copy.shortcutsLabel} className="flex flex-col gap-2">
          {shortcuts.map((link) => {
            const href = safeHref(link.url);
            const external = href?.startsWith('http') ?? false;
            const brand = isBrandSocialId(link.id) ? BRAND_SOCIAL_ICONS[link.id] : null;
            const Glyph = brand?.Glyph ?? Mail;
            const tile = brand
              ? `${brand.gradient} text-white`
              : 'from-sky-400 to-blue-600 text-white';
            const inner = (
              <>
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tile}`}
                >
                  <Glyph className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-sm font-semibold">{link.label}</span>
                  <span className="block break-words text-xs opacity-75 [overflow-wrap:anywhere]">
                    {shortcutValue(link, identity.email)}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
              </>
            );
            const cardClass =
              'flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white/55 p-3 ring-1 ring-black/10 transition hover:bg-white/80 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-sky-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20';
            if (!external) {
              return (
                <a key={link.id} href={href} className={cardClass}>
                  {inner}
                </a>
              );
            }
            return (
              <button
                key={link.id}
                type="button"
                ref={openShortcutId === link.id ? shortcutAnchorRef : undefined}
                aria-haspopup="dialog"
                aria-expanded={openShortcutId === link.id}
                title={copy.shortcutHint}
                onClick={(e) => {
                  shortcutAnchorRef.current = e.currentTarget;
                  setOpenShortcutId((current) => (current === link.id ? null : link.id));
                }}
                className={cardClass}
              >
                {inner}
              </button>
            );
          })}
        </div>

        <a
          href={safeHref(identity.resumePath)}
          download
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 max-md:min-h-11"
        >
          <Download aria-hidden="true" className="h-3.5 w-3.5" />
          {content.copy.resume.downloadPdf}
        </a>

        <p className="mt-auto inline-flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {copy.availability}
        </p>
      </aside>

      <div className="min-w-0 flex-1 p-4 pb-24 sm:p-6">
        <form onSubmit={handleSubmit} noValidate aria-label={copy.heading} className="flex flex-col gap-4">
          <h3 className="text-lg font-semibold">{copy.heading}</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="mb-1 block text-sm font-medium">
                {copy.nameLabel}
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX_LENGTH}
                placeholder={copy.namePlaceholder}
                value={values.name}
                onChange={setField('name')}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contact-name-error' : undefined}
                className={inputClass}
              />
              {errors.name && (
                <p id="contact-name-error" className={errorClass}>
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1 block text-sm font-medium">
                {copy.emailLabel}
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={EMAIL_MAX_LENGTH}
                placeholder={copy.emailPlaceholder}
                value={values.email}
                onChange={setField('email')}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contact-email-error' : undefined}
                className={inputClass}
              />
              {errors.email && (
                <p id="contact-email-error" className={errorClass}>
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="mb-1 block text-sm font-medium">
              {copy.subjectLabel}
            </label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              maxLength={SUBJECT_MAX_LENGTH}
              placeholder={copy.subjectPlaceholder}
              value={values.subject}
              onChange={setField('subject')}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={
                [errors.subject ? 'contact-subject-error' : null, 'contact-subject-count']
                  .filter(Boolean)
                  .join(' ')
              }
              className={inputClass}
            />
            <div className="mt-1 flex items-start justify-between gap-2">
              {errors.subject ? (
                <p id="contact-subject-error" className={errorClass}>
                  {errors.subject}
                </p>
              ) : (
                <span />
              )}
              {counter('subject', values.subject, SUBJECT_MAX_LENGTH)}
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-1 block text-sm font-medium">
              {copy.messageLabel}
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder={copy.messagePlaceholder}
              value={values.message}
              onChange={setField('message')}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                [errors.message ? 'contact-message-error' : null, 'contact-message-count']
                  .filter(Boolean)
                  .join(' ')
              }
              className={inputClass}
            />
            <div className="mt-1 flex items-start justify-between gap-2">
              {errors.message ? (
                <p id="contact-message-error" className={errorClass}>
                  {errors.message}
                </p>
              ) : (
                <span />
              )}
              {counter('message', values.message, MESSAGE_MAX_LENGTH)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-60 max-md:min-h-11"
            >
              <Send aria-hidden="true" className="h-4 w-4" />
              {pending ? copy.sendingButton : copy.sendButton}
            </button>
          </div>

          {status?.kind === 'mailto' && (
            <p role="status" aria-atomic="true" className="text-sm text-neutral-700 dark:text-neutral-200">
              {fillTemplate(copy.mailtoStatus, { email: identity.email })}
            </p>
          )}
          {status?.kind === 'success' && (
            <p
              role="status"
              aria-atomic="true"
              className="text-sm font-medium text-emerald-800 dark:text-emerald-300"
            >
              {copy.successStatus}
            </p>
          )}
          {status?.kind === 'failure' && (
            <p role="alert" aria-atomic="true" className="text-sm font-medium text-red-700 dark:text-red-300">
              {copy.failureStatus}
            </p>
          )}
        </form>
      </div>

      {openShortcut && (
        <ConfirmPopover
          anchorRef={shortcutAnchorRef}
          title={fillTemplate(confirmCopy.titleVisit, { label: openShortcut.label })}
          body={fillTemplate(confirmCopy.bodyVisit, { destination: openShortcut.url })}
          cancelLabel={confirmCopy.cancel}
          visitLabel={confirmCopy.visit}
          visitUrl={openShortcut.url}
          onDismiss={() => setOpenShortcutId(null)}
        />
      )}
    </div>
  );
}
