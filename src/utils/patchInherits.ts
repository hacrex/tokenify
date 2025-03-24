
/**
 * Utility to patch the util.inherits function in libraries
 * This addresses the "Cannot set property inherits of #<Object> which has only a getter" error
 */

// Ensure process is defined
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  console.log('Setting empty process in patchInherits.ts');
  window.process = window.process || { env: {} } as any;
}

// Our custom inherits function that works properly
export function customInherits(ctor: any, superCtor: any): void {
  if (ctor === undefined || ctor === null) {
    throw new TypeError('The constructor to "inherits" must not be null or undefined');
  }
  
  // If superCtor is undefined, create a placeholder
  if (!superCtor) {
    console.warn('customInherits received undefined superCtor - creating placeholder');
    superCtor = function(){};
    superCtor.prototype = Object.create(null);
  }
  
  // If superCtor.prototype is undefined, create an empty object
  if (!superCtor.prototype) {
    console.warn('customInherits received superCtor with undefined prototype - creating placeholder');
    superCtor.prototype = Object.create(null);
  }
  
  ctor.super_ = superCtor;
  Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
}

// Function to patch modules that use util.inherits
export function patchUtilInherits(): void {
  if (typeof window === 'undefined') return;
  
  // Store our custom inherits function globally so it can be accessed everywhere
  window.customInherits = customInherits;
  
  console.log('Patching util.inherits');
  
  // Create a proxy to intercept attempts to use util.inherits
  if (typeof window.require === 'function') {
    // This is a complex operation that might not always work,
    // but it's one approach to intercept require calls for 'util'
    const originalRequire = window.require;
    window.require = function(path: string) {
      const result = originalRequire(path);
      if (path === 'util' && result) {
        // Replace the inherits function
        console.log('Intercepted require for util, patching inherits');
        if (typeof result.inherits === 'function') {
          result.inherits = customInherits;
        }
      }
      return result;
    } as any; // Using 'any' to avoid the TypeScript error
  }
  
  // For ES modules, we need a different approach
  // This is more speculative and may need adjustment
  if (window.util) {
    console.log('Attempting to patch window.util');
    try {
      // Create a wrapper object with our custom inherits
      const utilWrapper = {
        ...window.util,
        inherits: customInherits
      };
      
      // Try to make libraries use our wrapper
      window.customUtil = utilWrapper;
    } catch (err) {
      console.error('Error patching util:', err);
    }
  }
}

// Execute the patch immediately
patchUtilInherits();

// Export for convenience
export { customInherits as inherits };
