
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { NodeGlobalsPolyfillPlugin } from '@esbuild-plugins/node-globals-polyfill';
import { NodeModulesPolyfillPlugin } from '@esbuild-plugins/node-modules-polyfill';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Add specific alias for Node.js built-ins
      "buffer": "buffer",
      "stream": "stream-browserify",
      "util": "util",
      "process": "process",
      "events": "events",
      "path": "path-browserify",
      "crypto": "crypto-browserify",
      "http": "stream-http",
      "https": "https-browserify",
      "zlib": "browserify-zlib",
      "assert": "assert",
      "fs": "browserify-fs",
    },
  },
  // Define globals more explicitly
  define: {
    'global': 'globalThis',
    'process.env': process.env,
    // Add additional globals
    '__filename': JSON.stringify('browser-filename'),
    '__dirname': JSON.stringify('browser-dirname'),
  },
  // More comprehensive optimization for Node.js modules
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
      plugins: [
        NodeGlobalsPolyfillPlugin({
          buffer: true,
          process: true
        }),
        NodeModulesPolyfillPlugin()
      ],
      // Ensure these are properly handled
      inject: [
        path.resolve(__dirname, './src/polyfills.ts'),
      ],
    },
    // Include these dependencies for optimization
    include: [
      'buffer',
      'process',
      'stream-browserify',
      'util',
      'events',
      '@metaplex-foundation/js',
      '@solana/web3.js',
      '@solana/spl-token',
    ]
  },
  // Add specific handling for node built-ins
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      plugins: [],
    },
  }
}));
