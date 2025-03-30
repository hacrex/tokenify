
// Self-executing function to patch util.inherits immediately
(function patchInherits() {
  if (typeof window !== 'undefined') {
    // First ensure process exists
    if (!window.process) {
      window.process = { env: {} } as any;
    }
    
    // Make sure global is defined
    if (!window.global) {
      window.global = window;
    }

    // Create a robust inherits function that works in browsers
    // This will be used as a fallback if util.inherits is not available or broken
    const inheritsPolyfill = (ctor: any, superCtor: any) => {
      if (superCtor) {
        ctor.super_ = superCtor;
        Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
      }
    };
    
    // Assign to window so it's globally available
    window.customInherits = inheritsPolyfill;
    
    // Patch any existing util object
    if (window.util) {
      // Only override if it doesn't exist or is not a function
      if (typeof window.util.inherits !== 'function') {
        window.util.inherits = inheritsPolyfill;
      }
    } else {
      // Create util object if it doesn't exist
      window.util = { inherits: inheritsPolyfill };
    }
    
    console.log('util.inherits patched successfully');
  }
})();

export {};
