
// Initialize global process immediately
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  console.info('Initializing polyfills - first step');
  window.process = window.process || { env: {} } as any;
  window.global = window.global || window as any;
}

// Now import the required polyfills
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';
import './utils/patchInherits';

// Reinforce the polyfills after imports
if (typeof window !== 'undefined') {
  // Log initial status
  console.info('Initial polyfill status:', {
    process: Boolean(window.process),
    buffer: Boolean(window.Buffer),
    global: Boolean(window.global),
    util: Boolean(window.util)
  });

  // Ensure process is available
  window.process = process;
  window.global = window;
  
  // Ensure Buffer is available
  window.Buffer = Buffer;
  
  // Properly set up util
  window.util = util;
  
  // Create a custom version of util with fixed inherits if necessary
  if (!window.customUtil) {
    window.customUtil = { ...util };
    
    // Create a backup version of inherits if the original has issues
    if (typeof util.inherits === 'function') {
      window.customUtil.inherits = function inheritsPolyfill(ctor, superCtor) {
        if (superCtor) {
          ctor.super_ = superCtor;
          Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
        }
      };
    }
  }
  
  // Handle estree-walker specific error
  try {
    // Create a global shim for estree-walker
    if (!window.global.estreeWalker) {
      window.global.estreeWalker = {
        // Minimal implementation that might be needed
        walk: function(ast, callbacks) {
          console.warn('Using estree-walker shim implementation');
          // This is a very minimal implementation
          // In production, you would want to implement a proper walker
          return ast;
        }
      };
    }
  } catch (e) {
    console.warn('Failed to set up estree-walker shim:', e);
  }
  
  // Log success
  console.info('Polyfills loaded:', {
    process: Boolean(window.process),
    buffer: Boolean(window.Buffer)
  });
}

// Declare the globals we're patching so TypeScript is aware
declare global {
  interface Window {
    process: typeof process;
    Buffer: typeof Buffer;
    global: typeof globalThis;
    util: typeof util;
    customUtil: any;
    customInherits: (ctor: any, superCtor: any) => void;
  }
}

export {};
