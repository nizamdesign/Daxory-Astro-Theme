import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  url: env('PUBLIC_URL', ''),
  app: {
    keys: env.array('APP_KEYS')!,
  },
  webhooks: {
    populateRelations: env.bool('WEBHOOKS_POPULATE_RELATIONS', false),
  },
  // Strapi MCP server (Strapi >= 5.47): exposes content and media tools at /mcp.
  // Clients authenticate with an Admin token: Authorization: Bearer <ADMIN_TOKEN>.
  mcp: {
    enabled: env.bool('MCP_ENABLED', true),
  },
});

export default config;
