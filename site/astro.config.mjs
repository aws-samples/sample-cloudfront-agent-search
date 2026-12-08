import { defineConfig, passthroughImageService } from 'astro/config';
import node from '@astrojs/node';

// Every page is rendered on request by a plain Node HTTP server (see index.js).
// The canonical origin comes from SITE_ORIGIN at run time (src/lib/site.js),
// so no `site` is baked in at build time.
export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  // The journal used to live at /blog.
  redirects: {
    '/blog': '/journal',
    '/blog/[slug]': '/journal/[slug]',
  },
  server: { host: '0.0.0.0', port: 3000 },
  image: { service: passthroughImageService() },
  devToolbar: { enabled: false },
  // Bundle every server dependency into dist/server, so the deployed function
  // does not need a node_modules directory at run time.
  vite: { ssr: { noExternal: true } },
  markdown: {
    shikiConfig: { theme: 'github-light', wrap: false },
  },
});
