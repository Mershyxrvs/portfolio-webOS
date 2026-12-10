import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from '../App';
import { content } from '../content/content';

function mockMatchMedia(prefersDark: boolean, reducedMotion = false) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? prefersDark
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function unlockLockIfPresent() {
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

async function renderApp() {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia(false, true);
  render(<App />);
  unlockLockIfPresent();
  // Reduced motion in tests skips the boot splash; About Me auto-opens.
  return screen.findByRole('dialog', { name: /about me/i });
}

afterEach(() => cleanup());
beforeEach(() => {
  localStorage.clear();
  mockMatchMedia(false, true);
});

describe('Projects & Experience windows in the desktop shell (v3-02)', () => {
  it('Projects opens from a desktop icon with content cards and participates in maximize/minimize/close', async () => {
    await renderApp();

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const dialog = await screen.findByRole('dialog', { name: /projects/i });
    for (const project of content.projects) {
      expect(within(dialog).getByRole('heading', { name: project.title })).toBeInTheDocument();
    }
    expect(within(dialog).queryByText(/placeholder/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /maximize projects window/i }));
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /restore projects window/i }));
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    expect(screen.getByTestId('dock-dot-projects')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /projects.*dock|dock.*projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
  });

  // v3-02 supersedes the Certifications-window test: Experience opens from the dock.
  it('Experience opens from the dock with content cards, stacks in front of Projects on focus, and closes', async () => {
    await renderApp();

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const projectsWin = await screen.findByRole('dialog', { name: /projects/i });

    fireEvent.click(screen.getByRole('button', { name: /experience.*dock|dock.*experience/i }));
    const certsWin = await screen.findByRole('dialog', { name: /experience/i });
    for (const cert of content.experience.certifications) {
      expect(within(certsWin).getByRole('heading', { name: cert.title })).toBeInTheDocument();
      expect(within(certsWin).getByText(cert.issuer)).toBeInTheDocument();
    }
    expect(within(certsWin).queryByText(/placeholder/i)).not.toBeInTheDocument();
    expect(Number(certsWin.style.zIndex)).toBeGreaterThan(Number(projectsWin.style.zIndex));

    // Pointer interaction brings Projects back to the front.
    fireEvent.pointerDown(projectsWin);
    expect(Number(screen.getByRole('dialog', { name: /projects/i }).style.zIndex)).toBeGreaterThan(
      Number(screen.getByRole('dialog', { name: /experience/i }).style.zIndex),
    );

    fireEvent.click(screen.getByRole('button', { name: /minimize experience window/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: /open experience/i }));
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close experience window/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument(),
    );
  });
});
