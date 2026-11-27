# Daxory CMS (Strapi 5)

Content backend for the Daxory Astro theme (the project root, one level up). It manages the two content-driven sections of the homepage: **Services** and **Projects**.

## Quick start

```sh
npm install
cp .env.example .env   # then replace every "tobemodified" value with a random secret
npm run develop        # admin at http://localhost:1337/admin
```

On first start Strapi:

1. creates the `service` and `project` collection types from `src/api/*/content-types`;
2. grants the **Public** role `find` and `findOne` on both, so the Astro build can read published content without a token;
3. imports the template's original 4 services and 4 projects with their images (`data/seed/`), published. A collection that already has entries is never touched. Set `SEED_DEMO_CONTENT=false` to skip this.

Then open `/admin` and create your admin account.

Use `PORT=1338 npm run develop` if 1337 is taken, and point the theme's `STRAPI_URL` to the same port.

## Content model

### Service (`api::service.service`)

| Field | Type | Notes |
| --- | --- | --- |
| `title` | Text, required, max 80 | e.g. "Web design" |
| `slug` | UID from title, required | |
| `order` | Integer ≥ 0 | Display order. The list number (01 /, 02 / …) is generated from it. |
| `image` | Single image, required | Shown on hover. Square images look best (originals are 764 × 764). Its alternative text is used as `alt`. |

### Project (`api::project.project`)

| Field | Type | Notes |
| --- | --- | --- |
| `title` | Text, required, max 120 | Used as the link's accessible name |
| `slug` | UID from title, required | |
| `order` | Integer ≥ 0 | The first four fill the large desktop slots; all appear in the mobile slider. |
| `link` | Text | External URL (`https://…`), path (`/…`) or anchor (`#…`). Opens in a new tab. |
| `image` | Single image, required | Landscape images look best (originals are about 1250 px wide). |

Both use Draft & Publish: only published entries reach the site.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled in `config/server.ts` (`mcp.enabled`, controlled by `MCP_ENABLED`). It serves content and media tools for both collections at `http://localhost:1337/mcp` (`list_service`, `create_service`, `update_service`, `publish_service`, `list_project`, … and `media_*`).

To connect an MCP client:

1. In the admin panel, create an **Admin token** with Content Manager permissions on Service and Project (plus Media Library read if you want the media tools).
2. Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
   ```

   Other clients use the same URL with the same `Authorization` header (streamable HTTP).

The MCP server manages entries and media. It does not create or change content types: the schema is defined in code under `src/api/` (or through the Content-Type Builder in development mode).

## Production

- Use PostgreSQL or MySQL (`DATABASE_CLIENT` and the related variables in `config/database.ts`) instead of SQLite.
- Use a cloud upload provider (S3, Cloudinary, …) if your host has an ephemeral filesystem. The theme handles both relative `/uploads/…` and absolute media URLs.
- Add a webhook that triggers a rebuild of the Astro site on publish, unpublish and delete.
- `npm run build && npm run start`.
