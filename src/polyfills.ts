
// Import the Buffer polyfill
import { Buffer } from 'buffer';

// Make Buffer available globally
window.Buffer = Buffer;

// Add the global object for compatibility
if (typeof window !== 'undefined') {
  (window as any).global = window;
}
