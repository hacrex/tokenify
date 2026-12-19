// Runs before the app bundle. Kept as a separate file (not an inline script) so a strict
// Content-Security-Policy with script-src 'self' does not block it.
window.process = window.process || { env: {} };
window.global = window;
