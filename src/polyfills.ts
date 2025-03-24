// Import Buffer directly from 'buffer' package and ensure it's available globally
import { Buffer } from 'buffer';

// Make Buffer available globally immediately
if (typeof window !== 'undefined') {
  window.Buffer = Buffer;
  window.global = window;
}

// Then import other polyfills
import * as process from 'process';
import streamBrowserify from 'stream-browserify';

// Complete the global setup after Buffer is established
if (typeof window !== 'undefined') {
  // Make process available globally with proper environment
  window.process = window.process || {
    ...process,
    env: { ...process.env, NODE_ENV: 'production' },
    version: '',
    browser: true,
    nextTick: (fn: Function, ...args: any[]) => setTimeout(() => fn(...args), 0),
    title: 'browser',
    versions: { node: '16.0.0' },
    platform: 'browser',
  };
  
  // Create a proper stream implementation
  window.stream = window.stream || streamBrowserify;
  
  // Set up the Readable stream from stream-browserify with proper prototypes
  const ReadableStream = streamBrowserify.Readable;
  if (ReadableStream && !window.ReadableStream) {
    window.ReadableStream = ReadableStream;
    
    // Add static methods if they don't exist
    if (window.ReadableStream && !window.ReadableStream.from) {
      window.ReadableStream.from = function from(iterable: any) {
        const readable = new streamBrowserify.Readable();
        if (iterable && typeof iterable[Symbol.iterator] === 'function') {
          try {
            for (const chunk of iterable) {
              readable.push(chunk);
            }
          } catch (e) {
            console.error("Error reading from iterable", e);
          }
        }
        readable.push(null);
        return readable;
      };
    }
  }
  
  // Better polyfill for util, this is critical for Metaplex and helps prevent the prototype error
  window.util = window.util || {
    inherits: function(ctor: any, superCtor: any) {
      if (ctor === undefined || ctor === null) {
        throw new TypeError('The constructor to "inherits" must not be null or undefined');
      }
      
      // Safety check - if superCtor is undefined or null, create a simple empty object
      // This prevents "Cannot read properties of undefined (reading 'prototype')" errors
      if (!superCtor) {
        console.warn('superCtor is undefined in util.inherits, creating empty object');
        superCtor = Object.create(null);
        superCtor.prototype = Object.create(null);
      } else if (!superCtor.prototype) {
        console.warn('superCtor.prototype is undefined, creating empty prototype');
        superCtor.prototype = Object.create(null);
      }
      
      ctor.super_ = superCtor;
      Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
    },
    inspect: function(obj: any) { return obj ? obj.toString() : ''; },
    debuglog: () => function() {},
    deprecate: (fn: Function) => fn,
    format: (format: string, ...args: any[]) => {
      if (typeof format !== 'string') {
        return args.map(arg => String(arg)).join(' ');
      }
      let i = 0;
      return format.replace(/%[sdj%]/g, (match: string) => {
        if (match === '%%') return '%';
        if (i >= args.length) return match;
        switch (match) {
          case '%s': return String(args[i++]);
          case '%d': return Number(args[i++]).toString();
          case '%j': 
            try {
              return JSON.stringify(args[i++]);
            } catch (e) {
              return '[Circular]';
            }
          default: return match;
        }
      });
    },
    types: {
      isArray: Array.isArray,
      isBoolean: (arg: any) => typeof arg === 'boolean',
      isNull: (arg: any) => arg === null,
      isNullOrUndefined: (arg: any) => arg === null || arg === undefined,
      isNumber: (arg: any) => typeof arg === 'number',
      isString: (arg: any) => typeof arg === 'string',
      isSymbol: (arg: any) => typeof arg === 'symbol',
      isUndefined: (arg: any) => arg === undefined,
      isObject: (arg: any) => arg !== null && typeof arg === 'object',
      isFunction: (arg: any) => typeof arg === 'function',
    }
  };

  // Better polyfill for http module 
  window.http = window.http || {
    STATUS_CODES: {
      200: 'OK',
      201: 'Created',
      202: 'Accepted',
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      500: 'Internal Server Error',
      503: 'Service Unavailable'
    },
    createServer: () => ({
      listen: () => ({})
    }),
    request: () => {
      if (window.stream && window.stream.Writable) {
        return new window.stream.Writable();
      }
      return { on: () => {} };
    }
  };
  
  // Better polyfill for url module
  window.url = window.url || {
    URL: window.URL,
    URLSearchParams: window.URLSearchParams,
    parse: (url: string) => {
      try {
        const parsed = new URL(url, window.location.origin);
        return {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port,
          pathname: parsed.pathname,
          search: parsed.search,
          hash: parsed.hash
        };
      } catch (e) {
        return {};
      }
    },
    format: (urlObj: any) => {
      try {
        if (typeof urlObj === 'string') return urlObj;
        return `${urlObj.protocol}//${urlObj.hostname}${urlObj.port ? ':' + urlObj.port : ''}${urlObj.pathname}${urlObj.search}${urlObj.hash}`;
      } catch (e) {
        return '';
      }
    },
    resolve: () => '',
  };
  
  // Add fs mock for any code that might reference it
  window.fs = window.fs || {
    createReadStream: () => {
      if (window.stream && window.stream.Readable) {
        return new window.stream.Readable();
      }
      return { on: () => {}, pipe: () => {} };
    },
    createWriteStream: () => {
      if (window.stream && window.stream.Writable) {
        return new window.stream.Writable();
      }
      return { on: () => {}, write: () => {} };
    },
    readFile: (path: string, options: any, callback: Function) => {
      if (typeof options === 'function') {
        callback = options;
      }
      callback(new Error('fs.readFile is not supported in the browser'));
    },
    writeFile: (path: string, data: any, options: any, callback: Function) => {
      if (typeof options === 'function') {
        callback = options;
      }
      callback(new Error('fs.writeFile is not supported in the browser'));
    },
    promises: {
      readFile: () => Promise.reject(new Error('fs.promises.readFile is not supported in the browser')),
      writeFile: () => Promise.reject(new Error('fs.promises.writeFile is not supported in the browser')),
    },
    constants: {
      F_OK: 0,
      R_OK: 4,
      W_OK: 2,
      X_OK: 1
    },
    Stats: function() {},
    existsSync: () => false,
    mkdirSync: () => {},
    readdirSync: () => [],
    statSync: () => ({
      isDirectory: () => false,
      isFile: () => false
    }),
  };
  
  // Add path mock
  window.path = window.path || {
    join: (...args: string[]) => args.join('/').replace(/\/+/g, '/'),
    resolve: (...args: string[]) => args.join('/').replace(/\/+/g, '/'),
    dirname: (path: string) => path.split('/').slice(0, -1).join('/') || '.',
    basename: (path: string, ext?: string) => {
      const base = path.split('/').pop() || '';
      if (!ext) return base;
      return base.endsWith(ext) ? base.slice(0, -ext.length) : base;
    },
    extname: (path: string) => {
      const base = path.split('/').pop() || '';
      const i = base.lastIndexOf('.');
      return i < 0 ? '' : base.substring(i);
    },
    parse: (pathString: string) => {
      const parsed = pathString.split('/');
      const base = parsed.pop() || '';
      const i = base.lastIndexOf('.');
      return {
        root: '',
        dir: parsed.join('/'),
        base,
        ext: i < 0 ? '' : base.substring(i),
        name: i < 0 ? base : base.substring(0, i)
      };
    },
    sep: '/',
    delimiter: ':',
    isAbsolute: (path: string) => path.startsWith('/'),
    normalize: (path: string) => path.replace(/\/+/g, '/'),
  };
  
  // Add crypto polyfill for Node.js built-in crypto
  if (!window.crypto) {
    window.crypto = {
      getRandomValues: function(buffer: Uint8Array) {
        for (let i = 0; i < buffer.length; i++) {
          buffer[i] = Math.floor(Math.random() * 256);
        }
        return buffer;
      }
    };
  }
  
  // Add events polyfill
  window.events = window.events || {
    EventEmitter: class EventEmitter {
      listeners: Record<string, Function[]> = {};
      addListener(event: string, listener: Function) { return this.on(event, listener); }
      on(event: string, listener: Function) { 
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(listener);
        return this;
      }
      removeListener(event: string, listener: Function) { return this; }
      removeAllListeners(event?: string) { return this; }
      emit(event: string, ...args: any[]) { 
        if (this.listeners[event]) {
          this.listeners[event].forEach((fn: Function) => fn(...args));
        }
        return true;
      }
      once(event: string, listener: Function) { return this; }
    }
  };
}

// Declare global interface augmentations before setting properties on window
declare global {
  interface Window {
    MetaplexMetadata?: any;
    global: Window;
    process: any;
    stream: any;
    ReadableStream: any;
    Buffer: any;
    http: any;
    url: any;
    fs: any;
    path: any;
    events: any;
    util: any;
    crypto: any;
  }
}

// Convert ArrayBuffer to Buffer for compatibility if needed
if (typeof ArrayBuffer !== 'undefined' && !ArrayBuffer.prototype.hasOwnProperty('toBuffer')) {
  Object.defineProperty(ArrayBuffer.prototype, 'toBuffer', {
    value: function() {
      return Buffer.from(this);
    },
    enumerable: false
  });
}

// Import the MetaplexMetadata class from its proper location
import { MetaplexMetadata } from '@/utils/metaplexMetadata';

// Set the MetaplexMetadata class on the window object for global access
if (typeof window !== 'undefined' && !window.MetaplexMetadata) {
  window.MetaplexMetadata = MetaplexMetadata;
}

// Add more explicit console logs to track Buffer availability
console.log('Polyfills loaded - Buffer available:', typeof window !== 'undefined' ? Boolean(window.Buffer) : false);
console.log('Polyfills loaded - global available:', typeof window !== 'undefined' ? Boolean(window.global) : false);
console.log('Enhanced polyfills loaded for Metaplex compatibility');

