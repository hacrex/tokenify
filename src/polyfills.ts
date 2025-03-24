
// Import the Buffer polyfill
import { Buffer } from 'buffer';
import * as process from 'process';
import streamBrowserify from 'stream-browserify';

// Make Buffer available globally
window.Buffer = window.Buffer || Buffer;

// Add the global object for compatibility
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
  
  // Use stream-browserify for comprehensive stream implementation
  (window as any).stream = streamBrowserify;
  
  // Create Node.js stream classes if they're not properly defined by stream-browserify
  if (!(window as any).stream) {
    console.log('Creating fallback stream implementation');
    (window as any).stream = {};
  }
  
  // Ensure ReadableStream is available in the global context
  if (typeof ReadableStream === 'undefined' && (window as any).stream) {
    (window as any).ReadableStream = (window as any).stream.Readable;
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
  
  // Fix util polyfill, which might be needed by stream implementation
  (window as any).util = {
    inherits: function(ctor: any, superCtor: any) {
      if (ctor === undefined || ctor === null) throw new TypeError('The constructor to "inherits" must not be null or undefined');
      if (superCtor === undefined || superCtor === null) throw new TypeError('The super constructor to "inherits" must not be null or undefined');
      if (superCtor.prototype === undefined) throw new TypeError('The super constructor to "inherits" must have a prototype');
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
    }
  };
}

// Convert ArrayBuffer to Buffer for compatibility if needed
if (!ArrayBuffer.prototype.hasOwnProperty('toBuffer')) {
  Object.defineProperty(ArrayBuffer.prototype, 'toBuffer', {
    value: function() {
      return Buffer.from(this);
    },
    enumerable: false
  });
}

// Console information about polyfills
console.log('Enhanced polyfills loaded for Metaplex compatibility');
