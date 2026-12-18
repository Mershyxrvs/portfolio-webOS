import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

// `window.location` is global state shared by every test in a file. The v5
// deep-link router writes the current app into the URL, so tests that open
// apps would otherwise leak `?app=…` into later tests (turning a normal boot
// into a deep-link fast path). Reset it like localStorage between tests.
afterEach(() => {
  window.history.replaceState({}, '', '/');
});
