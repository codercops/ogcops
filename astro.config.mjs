import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';
import { fileURLToPath } from 'node:url';

// On the server hb.js asks where its own file is, and a Worker can't say. The
// answer isn't used, because harfbuzz.server.ts hands it the compiled wasm.
const harfbuzzFilename = {
  name: 'ogcops:harfbuzz-filename',
  transform(code, id) {
    if (this.environment?.name === 'client' || !id.split('?')[0].endsWith('/harfbuzzjs/hb.js')) return;
    return { code: `var __filename = '/hb.js', __dirname = '/';${code}`, map: null };
  },
};

// satori imports 'harfbuzzjs', which can't load its wasm in a Worker or from a
// bundled page. src/lib/harfbuzz.*.ts load it the way each side needs.
const harfbuzz = {
  name: 'ogcops:harfbuzz',
  enforce: 'pre',
  resolveId(id) {
    if (id !== 'harfbuzzjs') return;
    const side = this.environment?.name === 'client' ? 'client' : 'server';
    return fileURLToPath(new URL(`./src/lib/harfbuzz.${side}.ts`, import.meta.url));
  },
  // `astro dev` prebundles packages without the plugins above. Leave satori out
  // so its import still comes through here, and prebundle the CommonJS packages
  // it needs.
  configEnvironment(name) {
    return {
      optimizeDeps: {
        exclude: ['satori'],
        include: [
          'harfbuzzjs/hb.js',
          'harfbuzzjs/hbjs.js',
          ...[
            '@shuding/opentype.js',
            'css-background-parser',
            'css-box-shadow',
            'css-gradient-parser',
            'css-to-react-native',
            'escape-html',
            'fflate',
            'linebreak',
            'parse-css-color',
            'postcss-value-parser',
          ].map((dep) => `satori > ${dep}`),
        ],
        ...(name === 'client' ? {} : { rolldownOptions: { plugins: [harfbuzzFilename] } }),
      },
    };
  },
};

export default defineConfig({
  output: 'server',
  site: 'https://og.codercops.com',
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/api/'),
    }),
  ],
  prefetch: true,
  // Astro 7 defaults to 'jsx' whitespace rules; keep the previous output.
  compressHTML: true,
  // No Astro sessions, so the Cloudflare adapter doesn't add or provision a
  // SESSION KV namespace.
  session: false,
  trailingSlash: 'never',
  // Every route renders in the Cloudflare Worker. The resvg wasm and the fonts
  // are bundled into it (see src/lib/og-engine.ts and src/lib/font-loader.ts).
  adapter: cloudflare({ imageService: 'passthrough' }),
  env: {
    // Read per request with getSecret(): Worker secrets don't exist at build
    // time, so import.meta.env would bake in `undefined`.
    schema: {
      UPSTASH_REDIS_REST_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      UPSTASH_REDIS_REST_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  vite: {
    plugins: [harfbuzz, harfbuzzFilename],
    optimizeDeps: {
      exclude: ['@resvg/resvg-wasm'],
    },
  },
});
