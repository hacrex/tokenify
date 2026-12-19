// Initialize Buffer and process polyfills
import { Buffer } from 'buffer';
import process from 'process';

if (typeof window !== 'undefined') {
  // Ensure process is available
  window.process = process;
  window.global = window;
  
  // Ensure Buffer is available
  window.Buffer = window.Buffer || Buffer;
  
  // Create a global shim for estree-walker
  window.global.estreeWalker = {
    walk: function(ast: unknown, _callbacks: unknown) {
      console.warn('Using estree-walker shim implementation');
      return ast;
    }
  };
}

// Declare globals for TypeScript
declare global {
  interface Window {
    process: typeof process;
    Buffer: typeof Buffer;
    global: typeof globalThis;
  }
}

export {};