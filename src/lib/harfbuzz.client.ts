// The same as harfbuzz.server.ts, for the editor. In the browser 'harfbuzzjs'
// looks for hb.wasm next to the page's script, where the build doesn't put it.
import createHarfBuzz from 'harfbuzzjs/hb.js';
import hbjs from 'harfbuzzjs/hbjs.js';
import hbWasmUrl from 'harfbuzzjs/hb.wasm?url';

export default createHarfBuzz({ locateFile: () => hbWasmUrl }).then(hbjs);
