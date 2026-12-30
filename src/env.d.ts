/// <reference types="astro/client" />

// `.wasm?module` imports arrive precompiled, which is the only way Workers
// will run WebAssembly (see src/lib/og-engine.ts).
declare module 'harfbuzzjs/hb.js' {
  export interface HarfBuzzModule {
    wasmExports: Record<string, Function>;
    addFunction: (callback: Function, signature: string) => number;
  }
  const createHarfBuzz: (options: {
    locateFile?: () => string;
    instantiateWasm?: (
      imports: WebAssembly.Imports,
      done: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void
    ) => object;
  }) => Promise<HarfBuzzModule>;
  export default createHarfBuzz;
}
declare module 'harfbuzzjs/hbjs.js' {
  const hbjs: (module: import('harfbuzzjs/hb.js').HarfBuzzModule) => unknown;
  export default hbjs;
}

declare module '*.wasm?module' {
  const wasm: WebAssembly.Module;
  export default wasm;
}
