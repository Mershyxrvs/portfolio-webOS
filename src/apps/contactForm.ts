import { content } from '../content/content';

export interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

/** Field limits shared by the inputs, counters and validation. */
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const SUBJECT_MAX_LENGTH = 120;
export const MESSAGE_MAX_LENGTH = 5000;

/** Deliberately simple client-side email check (one @, dotted domain). */
export function isPlausibleEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim());
}

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const messages = content.copy.contact.validation;
  const errors: ContactFormErrors = {};
  if (!values.name.trim()) errors.name = messages.name;
  if (!isPlausibleEmail(values.email)) errors.email = messages.email;
  if (values.subject.length > SUBJECT_MAX_LENGTH) {
    errors.subject = messages.subject.replace('{max}', String(SUBJECT_MAX_LENGTH));
  }
  if (!values.message.trim()) errors.message = messages.message;
  return errors;
}

export function hasErrors(errors: ContactFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** Collapse CR/LF so a value cannot inject extra mail headers / lines. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Compose a pre-addressed mailto URL. The typed subject wins; without one the
 * subject falls back to the sender's name (keeps old drafts recognizable).
 * Subject/body are encodeURIComponent'd; CR/LF in the sender name/email are
 * collapsed before encoding.
 */
export function buildMailto(recipient: string, values: ContactFormValues): string {
  const name = oneLine(values.name);
  const email = oneLine(values.email);
  const typedSubject = oneLine(values.subject);
  const message = values.message.replace(/\r\n?/g, '\n').trim();
  const subject = typedSubject || `Message from ${name}`;
  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    ...(typedSubject ? [`Subject: ${typedSubject}`] : []),
    '',
    message,
  ].join('\n');
  return `mailto:${recipient.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
