// satori shapes text with HarfBuzz and imports 'harfbuzzjs' for it. That package
// compiles wasm while it runs, which Cloudflare Workers refuse, so
// astro.config.mjs points the import here on the server. Same API, with
// everything compiled at build time.
import createHarfBuzz from 'harfbuzzjs/hb.js';
import hbjs from 'harfbuzzjs/hbjs.js';
import hbWasm from 'harfbuzzjs/hb.wasm?module';

export default createHarfBuzz({
  instantiateWasm(imports, done) {
    WebAssembly.instantiate(hbWasm, imports).then((instance) => done(instance, hbWasm));
    return {};
  },
}).then((module) => {
  // hbjs registers one callback at startup, `(ptr) => free(ptr)`, and compiles a
  // small wrapper for it. The wasm function it calls has the same signature
  // ('vi') and needs no wrapper. satori doesn't use the parts of hbjs that
  // register other callbacks.
  const { addFunction } = module;
  module.addFunction = (callback, signature) =>
    addFunction(signature === 'vi' ? module.wasmExports.free : callback, signature);
  return hbjs(module);
});
