import { useState, type FormEvent } from 'react';
import { content } from '../content/content';
import {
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
  'w-full rounded-lg bg-white/70 px-3 py-2 text-sm ring-1 ring-black/15 placeholder:text-neutral-600 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:bg-white/10 dark:ring-white/20 dark:placeholder:text-neutral-400';

type SubmitStatus = { kind: 'mailto' | 'success' | 'failure' } | null;

export function ContactWindow(props: ContactWindowProps) {
  const { identity } = content;
  const [values, setValues] = useState<ContactFormValues>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>(null);
  const [pending, setPending] = useState(false);

  const hasEmailShortcut = identity.socials.some(
    (s) => s.url.toLowerCase().startsWith('mailto:') || s.id === 'email',
  );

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
    try {
      const res = await doFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          message: values.message.trim(),
        }),
      });
      if (!res.ok) throw new Error(`Form endpoint responded ${res.status}`);
      setStatus({ kind: 'success' });
      setValues({ name: '', email: '', message: '' });
    } catch {
      setStatus({ kind: 'failure' });
    } finally {
      setPending(false);
    }
  }

  function setField(field: keyof ContactFormValues) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      setErrors((err) => ({ ...err, [field]: undefined }));
    };
  }

  return (
    <div className="flex flex-col gap-5 p-6 text-neutral-800 dark:text-neutral-100">
      <div>
        <h3 className="text-lg font-semibold">Get in touch</h3>
        <p className="mt-1 text-sm opacity-80">
          Email me at <span className="font-medium">{identity.email}</span>, reach out via a
          social shortcut, or send a message below.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {identity.socials.map((s) => (
            <a
              key={s.id}
              href={s.url}
              target={s.url.startsWith('http') ? '_blank' : undefined}
              rel={s.url.startsWith('http') ? 'noreferrer' : undefined}
              className="rounded-full bg-white/50 px-3 py-1.5 text-xs font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
            >
              {s.label}
            </a>
          ))}
          {!hasEmailShortcut && (
            <a
              href={`mailto:${identity.email}`}
              className="rounded-full bg-white/50 px-3 py-1.5 text-xs font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
            >
              Email
            </a>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-sm font-medium">
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={setField('name')}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            className={inputClass}
          />
          {errors.name && (
            <p id="contact-name-error" className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={setField('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="contact-email-error" className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-1 block text-sm font-medium">
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            value={values.message}
            onChange={setField('message')}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            className={inputClass}
          />
          {errors.message && (
            <p id="contact-message-error" className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">
              {errors.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-60"
        >
          {pending ? 'Sending…' : 'Send message'}
        </button>

        {status?.kind === 'mailto' && (
          <p role="status" className="text-sm text-neutral-700 dark:text-neutral-200">
            Your mail app should open with the message addressed to {identity.email} — just press
            send there to deliver it.
          </p>
        )}
        {status?.kind === 'success' && (
          <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
            Message sent — thank you, I'll get back to you soon.
          </p>
        )}
        {status?.kind === 'failure' && (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
            Could not send your message. Please try again — your text below is preserved.
          </p>
        )}
      </form>
    </div>
  );
}
