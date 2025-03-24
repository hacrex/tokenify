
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
  
  // Detailed polyfill for stream module
  (window as any).stream = {
    Readable: class {
      static from() { return new (window as any).stream.Readable(); }
      pipe() { return this; }
      on() { return this; }
      push() { return true; }
      destroy() {}
      removeAllListeners() { return this; }
      resume() { return this; }
      pause() { return this; }
      isPaused() { return false; }
      setEncoding() { return this; }
      read() { return null; }
    },
    PassThrough: class {
      constructor() {
        return new (window as any).stream.Readable();
      }
    },
    Writable: class {
      static from() { return new (window as any).stream.Writable(); }
      end() {}
      write() { return true; }
      on() { return this; }
      once() { return this; }
      emit() { return true; }
      destroy() {}
    },
    Duplex: class {
      constructor() {
        return new (window as any).stream.Readable();
      }
    },
    Transform: class {
      constructor() {
        return new (window as any).stream.Readable();
      }
    },
    pipeline: () => Promise.resolve(),
    finished: () => Promise.resolve(),
  };
  
  // Add Stream prototype properties
  (window as any).stream.Readable.prototype = (window as any).stream.Readable.prototype || {};
  (window as any).stream.Writable.prototype = (window as any).stream.Writable.prototype || {};
  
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
    request: () => new (window as any).stream.Writable()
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
    createReadStream: () => new (window as any).stream.Readable(),
    createWriteStream: () => new (window as any).stream.Writable(),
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
    }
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
    }
  };
}

// Console information about polyfills
console.log('Polyfills loaded: Buffer and other Node.js globals');
