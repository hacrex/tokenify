// Import the Buffer polyfill and cache
import { Buffer, nodePolyfillCache } from '@/utils/cache';
import * as process from 'process';
import streamBrowserify from 'stream-browserify';

// Make Buffer available globally - need to do this before any other code
if (typeof window !== 'undefined' && !window.Buffer) {
  window.Buffer = Buffer;
  window.global = window;
  
  // Initialize the cache to ensure Buffer is properly polyfilled
  nodePolyfillCache.getBuffer('init');
}

// The rest of the polyfills
if (typeof window !== 'undefined') {
  // Define global for compatibility
  (window as any).global = window;
  
  // Make process available globally with proper environment
  (window as any).process = {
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
  (window as any).stream = streamBrowserify;
  
  // Explicitly set up a ReadableStream if it doesn't exist
  if (typeof (window as any).ReadableStream === 'undefined') {
    // Use a proper class with static methods
    (window as any).ReadableStream = class ReadableStream {
      static from(iterable: any) {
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
      }
      
      constructor(options?: any) {
        return new streamBrowserify.Readable(options);
      }
    };
    
    // Add standard methods used by original readable stream
    (window as any).ReadableStream.prototype = streamBrowserify.Readable.prototype;
  }
  
  // Better polyfill for http module 
  (window as any).http = {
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
      if ((window as any).stream && (window as any).stream.Writable) {
        return new (window as any).stream.Writable();
      }
      return { on: () => {} };
    }
  };
  
  // Better polyfill for url module
  (window as any).url = {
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
  (window as any).fs = {
    createReadStream: () => {
      if ((window as any).stream && (window as any).stream.Readable) {
        return new (window as any).stream.Readable();
      }
      return { on: () => {}, pipe: () => {} };
    },
    createWriteStream: () => {
      if ((window as any).stream && (window as any).stream.Writable) {
        return new (window as any).stream.Writable();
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
  (window as any).path = {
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
  
  // Complete util polyfill, crucial for stream/Metaplex
  (window as any).util = {
    inherits: function(ctor: any, superCtor: any) {
      if (ctor === undefined || ctor === null) throw new TypeError('The constructor to "inherits" must not be null or undefined');
      if (superCtor === undefined || superCtor === null) throw new TypeError('The super constructor to "inherits" must not be null or undefined');
      if (superCtor.prototype === undefined) throw new TypeError('The super constructor to "inherits" must have a prototype');
      
      ctor.super_ = superCtor;
      ctor.prototype = Object.create(superCtor.prototype, {
        constructor: {
          value: ctor,
          enumerable: false,
          writable: true,
          configurable: true
        }
      });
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
  
  // Add crypto polyfill for Node.js built-in crypto
  if (!window.crypto) {
    (window as any).crypto = {
      getRandomValues: function(buffer: Uint8Array) {
        for (let i = 0; i < buffer.length; i++) {
          buffer[i] = Math.floor(Math.random() * 256);
        }
        return buffer;
      }
    };
  }
  
  // Add events polyfill
  (window as any).events = {
    EventEmitter: class EventEmitter {
      listeners = {};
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

// Before setting MetaplexMetadata on window, we need to declare it on the Window interface
declare global {
  interface Window {
    MetaplexMetadata?: any;
    global: any;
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
if (!ArrayBuffer.prototype.hasOwnProperty('toBuffer')) {
  Object.defineProperty(ArrayBuffer.prototype, 'toBuffer', {
    value: function() {
      return nodePolyfillCache.arrayBufferToBuffer(this);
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

console.log('Enhanced polyfills loaded for Metaplex compatibility');
