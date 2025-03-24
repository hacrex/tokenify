
// Import the Buffer polyfill
import { Buffer } from 'buffer';
import * as process from 'process';

// Make Buffer available globally
window.Buffer = Buffer;

// Add the global object for compatibility
if (typeof window !== 'undefined') {
  // Define global for compatibility
  (window as any).global = window;
  
  // Additional polyfills for Node.js built-ins
  // that might be needed by Solana-related libraries
  (window as any).process = {
    ...process,
    env: { ...process.env },
    version: '',
    nextTick: (fn: Function) => setTimeout(fn, 0)
  };
  
  // Polyfill for stream module
  (window as any).stream = {
    Readable: class {},
    PassThrough: class {},
    Writable: class {},
    Duplex: class {},
    Transform: class {},
  };
  
  // Polyfill for http module
  (window as any).http = {
    STATUS_CODES: {}
  };
  
  // Polyfill for url module
  (window as any).url = {
    URL: window.URL,
    parse: () => ({}),
    format: () => '',
  };
}

// Console information about polyfills
console.log('Polyfills loaded: Buffer and other Node.js globals');
