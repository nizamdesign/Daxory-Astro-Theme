// @ts-check
import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';
import config from './src/config/config.json' with { type: 'json' };

// SITE_URL can come from the shell or from .env (astro.config does not load .env by itself).
const { SITE_URL } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// https://astro.build/config
export default defineConfig({
  site: SITE_URL || config.site.baseUrl,
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Always emit CSS as external /_astro/*.css files instead of inlining it.
    inlineStylesheets: 'never',
  },
  env: {
    schema: {
      // Base URL of the Strapi instance, e.g. http://localhost:1337. Leave empty to use the demo data.
      STRAPI_URL: envField.string({ context: 'server', access: 'public', optional: true }),
      // Read-only Strapi API token. Optional when the Public role can read services and projects.
      STRAPI_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
