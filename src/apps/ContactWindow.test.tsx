import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { ContactWindow } from './ContactWindow';
import { content } from '../content/content';

afterEach(() => cleanup());

function fillForm(name: string, email: string, message: string, subject?: string) {
  fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: email } });
  if (subject !== undefined) {
    fireEvent.change(screen.getByLabelText(/^subject$/i), { target: { value: subject } });
  }
  fireEvent.change(screen.getByLabelText(/^message$/i), { target: { value: message } });
}

function social(id: string) {
  const link = content.identity.socials.find((s) => s.id === id);
  if (!link) throw new Error(`missing social ${id}`);
  return link;
}

describe('Contact window shortcuts', () => {
  it('shows Email as a direct link and GitHub/LinkedIn as confirmation shortcuts above the form', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);

    const email = screen.getByRole('link', { name: new RegExp(social('email').label, 'i') });
    expect(email.getAttribute('href')).toBe(social('email').url);

    for (const id of ['github', 'linkedin']) {
      expect(screen.getByRole('button', { name: new RegExp(social(id).label, 'i') })).toBeInTheDocument();
    }

    // Shortcuts sit above the form, not beside/below it.
    const form = screen.getByRole('button', { name: /send message/i }).closest('form');
    expect(form).not.toBeNull();
    for (const id of ['email', 'github', 'linkedin']) {
      const shortcut =
        id === 'email'
          ? screen.getByRole('link', { name: new RegExp(social(id).label, 'i') })
          : screen.getByRole('button', { name: new RegExp(social(id).label, 'i') });
      expect(shortcut.compareDocumentPosition(form!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('confirms before opening GitHub/LinkedIn, with the real URL, and Cancel stays put', async () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    for (const id of ['github', 'linkedin']) {
      const link = social(id);
      fireEvent.click(screen.getByRole('button', { name: new RegExp(link.label, 'i') }));
      const popover = await screen.findByRole('dialog', { name: new RegExp(`open ${link.label}\\?`, 'i') });
      expect(screen.getByRole('link', { name: /open link/i })).toHaveAttribute('href', link.url);
      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
      await waitFor(() => expect(screen.queryByRole('dialog', { name: new RegExp(`open ${link.label}\\?`, 'i') })).not.toBeInTheDocument());
      expect(popover).not.toBeInTheDocument();
    }
  });
});

describe('Contact split profile pane', () => {
  it('shows the 3D avatar, identity, open-to-work, location and pitch from content', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    const { identity } = content;
    const copy = content.copy.contact;

    const avatar = screen.getByRole('img', { name: new RegExp(`${identity.name} avatar`, 'i') });
    expect(avatar).toHaveAttribute('src', identity.avatar3dPath);
    expect(screen.getByRole('heading', { name: identity.name })).toBeInTheDocument();
    expect(screen.getByText(identity.role)).toBeInTheDocument();
    expect(screen.getByText(identity.location)).toBeInTheDocument();
    expect(screen.getByText(identity.tagline)).toBeInTheDocument();
    expect(screen.getByText(copy.openToWork)).toBeInTheDocument();
    expect(screen.getByText(copy.availability)).toBeInTheDocument();
  });

  it('stacks the shortcut rows with their full, untruncated values', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    const { identity } = content;
    const shortcuts = screen.getByRole('group', { name: content.copy.contact.shortcutsLabel });

    expect(within(shortcuts).getByText(identity.email)).toBeInTheDocument();
    for (const social of identity.socials.filter((s) => s.id !== 'email')) {
      const url = new URL(social.url);
      const host = url.hostname.replace(/^www\./, '');
      const fullValue = url.pathname === '/' ? host : `${host}${url.pathname}`;
      expect(within(shortcuts).getByText(fullValue)).toBeInTheDocument();
    }
    // The design's short handles are never shipped as fake values.
    expect(within(shortcuts).queryByText('github.com/mershy')).not.toBeInTheDocument();
    expect(within(shortcuts).queryByText('linkedin.com/in/mershy')).not.toBeInTheDocument();
  });

  it('keeps the profile pane ahead of the form so the split stacks on mobile', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    const profile = screen.getByRole('complementary', { name: content.copy.contact.profileLabel });
    const form = screen.getByRole('form', { name: content.copy.contact.heading });
    expect(profile.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(form).getByRole('button', { name: content.copy.contact.sendButton })).toBeInTheDocument();
  });

  it('offers a content-driven Download Résumé action in the profile pane', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    const profile = screen.getByRole('complementary', { name: content.copy.contact.profileLabel });
    const link = within(profile).getByRole('link', { name: content.copy.resume.downloadPdf });
    expect(link).toHaveAttribute('href', content.identity.resumePath);
    expect(link).toHaveAttribute('download');
  });

  it('does not copy the mockup response-time claim', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    expect(screen.queryByText(/replies usually within 2 days/i)).not.toBeInTheDocument();
  });
});

describe('Contact form fields', () => {
  it('includes name, email, subject and message with a live message counter', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    for (const label of [/^name$/i, /^email$/i, /^subject$/i, /^message$/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('0 / 5000')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^message$/i), { target: { value: 'Hello' } });
    expect(screen.getByText('5 / 5000')).toBeInTheDocument();
  });
});

describe('Contact form mailto fallback (no endpoint configured)', () => {
  it('composes a mailto to the content recipient with subject/body prefilled on valid submit', () => {
    const onMailto = vi.fn();
    const fetchFn = vi.fn();
    render(<ContactWindow onMailto={onMailto} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Hello Alex, loved your portfolio!');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(fetchFn).not.toHaveBeenCalled();
    expect(onMailto).toHaveBeenCalledTimes(1);
    const url = onMailto.mock.calls[0][0] as string;
    expect(url.startsWith(`mailto:${content.identity.email}?`)).toBe(true);
    const parsed = new URL(url.replace(/^mailto:/, 'https://mail.example/'));
    expect(parsed.searchParams.get('subject')).toContain('Jane Doe');
    const body = parsed.searchParams.get('body') ?? '';
    expect(body).toContain('Jane Doe');
    expect(body).toContain('jane@example.com');
    expect(body).toContain('Hello Alex, loved your portfolio!');
    // Honest feedback: mail app should open, not "message sent"
    expect(screen.getByRole('status')).toHaveTextContent(/mail app should open/i);
  });

  it('uses the typed subject in the mail draft when one is provided', () => {
    const onMailto = vi.fn();
    render(<ContactWindow onMailto={onMailto} fetchFn={vi.fn()} />);
    fillForm('Jane Doe', 'jane@example.com', 'Hello there', 'Question about demoexam');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    const url = onMailto.mock.calls[0][0] as string;
    const parsed = new URL(url.replace(/^mailto:/, 'https://mail.example/'));
    expect(parsed.searchParams.get('subject')).toBe('Question about demoexam');
    expect(parsed.searchParams.get('body')).toContain('Question about demoexam');
  });

  it('encodes CR/LF in the name so subject headers cannot be injected', () => {
    const onMailto = vi.fn();
    render(<ContactWindow onMailto={onMailto} fetchFn={vi.fn()} />);
    fillForm('Jane\r\nBcc: victim@example.com', 'jane@example.com', 'Hi there');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    const url = onMailto.mock.calls[0][0] as string;
    expect(url).not.toContain('\r');
    expect(url).not.toContain('\n');
    expect(url.toLowerCase()).not.toContain('&bcc=');
    const parsed = new URL(url.replace(/^mailto:/, 'https://mail.example/'));
    expect(parsed.searchParams.has('bcc')).toBe(false);
    expect(parsed.searchParams.get('subject')).not.toContain('\n');
    expect(parsed.searchParams.get('subject')).not.toContain('\r');
  });
});

describe('Contact form endpoint submission (endpoint configured)', () => {
  const endpoint = 'https://form.example.com/contact';

  it('posts the form to the configured endpoint and shows success feedback on 2xx', async () => {
    const onMailto = vi.fn();
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    render(<ContactWindow formEndpoint={endpoint} onMailto={onMailto} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Hello there!', 'Deployment question');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/message sent/i);
    expect(onMailto).not.toHaveBeenCalled();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(endpoint);
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      subject: 'Deployment question',
      message: 'Hello there!',
    });
  });

  it('shows failure feedback and preserves the typed message on non-2xx', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    render(<ContactWindow formEndpoint={endpoint} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Please keep this text');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send|failed to send/i);
    expect((screen.getByLabelText(/^message$/i) as HTMLTextAreaElement).value).toBe('Please keep this text');
  });

  it('shows failure feedback and preserves the typed message on network error', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('offline'));
    render(<ContactWindow formEndpoint={endpoint} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Still keep this');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send|failed to send/i);
    await waitFor(() =>
      expect((screen.getByLabelText(/^message$/i) as HTMLTextAreaElement).value).toBe('Still keep this'),
    );
  });
});

describe('Contact form validation', () => {
  it('shows visible errors for empty name, bad email and empty message, and does not submit', () => {
    const onMailto = vi.fn();
    const fetchFn = vi.fn();
    render(<ContactWindow onMailto={onMailto} fetchFn={fetchFn} />);
    fillForm('', 'not-an-email', '');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a message/i)).toBeInTheDocument();
    expect(onMailto).not.toHaveBeenCalled();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('treats whitespace-only name/message as invalid and makes no submission', () => {
    const onMailto = vi.fn();
    render(<ContactWindow onMailto={onMailto} fetchFn={vi.fn()} />);
    fillForm('   ', 'jane@example.com', '   ');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a message/i)).toBeInTheDocument();
    expect(onMailto).not.toHaveBeenCalled();
  });
});
