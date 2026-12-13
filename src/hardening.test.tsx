import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { safeHref } from './content/content';
import { SocialLinkPill } from './components/SocialLinkPill';
import { queryByDataId } from './os/scrollTargetSeam';
import { ErrorBoundary } from './components/ErrorBoundary';

describe('P1 hardening: safeHref', () => {
  it('allows http/https/mailto and root-relative paths', () => {
    expect(safeHref('https://example.com/x')).toBe('https://example.com/x');
    expect(safeHref('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(safeHref('/assets/resume.pdf')).toBe('/assets/resume.pdf');
  });

  it('rejects javascript:, data:, protocol-relative and empty values', () => {
    expect(safeHref('javascript:alert(document.domain)')).toBeUndefined();
    expect(safeHref('data:text/html,<script>1</script>')).toBeUndefined();
    expect(safeHref('//evil.example/x')).toBeUndefined();
    expect(safeHref('')).toBeUndefined();
    expect(safeHref(undefined)).toBeUndefined();
  });
});

describe('P1 hardening: SocialLinkPill', () => {
  it('renders no link for an unsafe URL', () => {
    render(<SocialLinkPill link={{ label: 'Evil', url: 'javascript:alert(1)' }} />);
    expect(screen.queryByRole('link', { name: 'Evil' })).toBeNull();
    expect(screen.getByText('Evil')).toHaveAttribute('aria-disabled', 'true');
  });

  it('still renders a real link for https', () => {
    render(<SocialLinkPill link={{ label: 'GitHub', url: 'https://github.com/x' }} />);
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/x');
  });
});

describe('P1 hardening: queryByDataId', () => {
  it('does not throw on a selector-breaking id and finds nothing', () => {
    const root = document.createElement('div');
    root.innerHTML = '<span data-feed-post-id="ok-1"></span>';
    expect(() => queryByDataId(root, 'data-feed-post-id', 'a"]x')).not.toThrow();
    expect(queryByDataId(root, 'data-feed-post-id', 'ok-1')?.tagName).toBe('SPAN');
  });
});

describe('P1 hardening: ErrorBoundary', () => {
  it('renders the reload fallback instead of crashing', () => {
    function Boom(): never {
      throw new Error('boom');
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });
});
