import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ContactWindow } from './ContactWindow';
import { content } from '../content/content';

afterEach(() => cleanup());

function fillForm(name: string, email: string, message: string) {
  fireEvent.change(screen.getByLabelText(/name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/message/i), { target: { value: message } });
}

describe('Contact window shortcuts', () => {
  it('shows social/email shortcuts from the content module', () => {
    render(<ContactWindow onMailto={vi.fn()} fetchFn={vi.fn()} />);
    for (const s of content.identity.socials) {
      const link = screen.getByRole('link', { name: new RegExp(s.label, 'i') });
      expect(link.getAttribute('href')).toBe(s.url);
    }
    // email address itself is visible/reachable from content
    expect(screen.getByText(content.identity.email)).toBeInTheDocument();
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
    expect(screen.getByText(/mail app should open/i)).toBeInTheDocument();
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
    fillForm('Jane Doe', 'jane@example.com', 'Hello there!');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
    expect(onMailto).not.toHaveBeenCalled();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(endpoint);
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ name: 'Jane Doe', email: 'jane@example.com', message: 'Hello there!' });
  });

  it('shows failure feedback and preserves the typed message on non-2xx', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    render(<ContactWindow formEndpoint={endpoint} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Please keep this text');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/could not send|failed to send/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/message/i) as HTMLTextAreaElement).value).toBe('Please keep this text');
  });

  it('shows failure feedback and preserves the typed message on network error', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('offline'));
    render(<ContactWindow formEndpoint={endpoint} fetchFn={fetchFn} />);
    fillForm('Jane Doe', 'jane@example.com', 'Still keep this');
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/could not send|failed to send/i)).toBeInTheDocument();
    await waitFor(() =>
      expect((screen.getByLabelText(/message/i) as HTMLTextAreaElement).value).toBe('Still keep this'),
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
