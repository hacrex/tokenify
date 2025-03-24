
/**
 * Primary Node.js polyfills for browser environment
 * This file must be imported as early as possible
 */

// Initialize empty process object immediately in case it's not already set
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  window.process = window.process || { env: {} } as any;
  console.log('Basic process initialized first in polyfills.ts');
}

// --- Core Node.js Built-ins ---
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';
import * as streamBrowserify from 'stream-browserify';
import * as events from 'events';
import * as path from 'path-browserify';

// Immediately initialize global polyfills
if (typeof window !== 'undefined') {
  console.log('Initializing polyfills - first step');
  
  // Critical polyfills first - process must be defined before anything else
  if (!window.process || !window.process.env) {
    console.log('Setting process from polyfills.ts');
    window.process = process;
  }
  
  // Buffer and other polyfills
  window.Buffer = window.Buffer || Buffer;
  window.global = window.global || window;
  window.util = window.util || util;
  
  // Check if the polyfills are working
  console.log('Initial polyfill status:', {
    process: Boolean(window.process),
    buffer: Boolean(window.Buffer),
    global: Boolean(window.global),
    util: Boolean(window.util)
  });
  
  // Stream and events
  window.stream = streamBrowserify;
  window.events = events;
  
  // Path
  window.path = path;
  
  // Create our own custom inherits function instead of modifying util.inherits
  // This is critical for @metaplex-foundation/js
  const customInherits = function(ctor: any, superCtor: any) {
    if (ctor === undefined || ctor === null) {
      throw new TypeError('The constructor to "inherits" must not be null or undefined');
    }
    
    // If superCtor is undefined, create a placeholder
    if (!superCtor) {
      console.warn('util.inherits received undefined superCtor - creating placeholder');
      superCtor = function(){};
      superCtor.prototype = Object.create(null);
    }
    
    // If superCtor.prototype is undefined, create an empty object
    if (!superCtor.prototype) {
      console.warn('util.inherits received superCtor with undefined prototype - creating placeholder');
      superCtor.prototype = Object.create(null);
    }
    
    ctor.super_ = superCtor;
    Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
  };
  
  // Add our custom inherits function to window
  window.customInherits = customInherits;
  
  // Create a custom util object that includes our inherits function
  window.customUtil = {
    ...util,
    inherits: customInherits
  };
}

// Type definitions for global augmentations
declare global {
  interface Window {
    Buffer: typeof Buffer;
    global: Window;
    process: typeof process;
    util: typeof util;
    customUtil: typeof util & { inherits: (ctor: any, superCtor: any) => void };
    customInherits: (ctor: any, superCtor: any) => void;
    stream: typeof streamBrowserify;
    events: typeof events;
    path: typeof path;
    require?: any; // Add this to fix TypeScript error
  }
}

// Final check to verify polyfills are available
console.log('Polyfills loaded:', {
  process: typeof window !== 'undefined' ? Boolean(window.process) : 'not in browser',
  buffer: typeof window !== 'undefined' ? Boolean(window.Buffer) : 'not in browser'
});

// Export for convenience
export { Buffer, process };
