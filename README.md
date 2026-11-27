# Daxory — Astro agency theme

A one-page agency and portfolio theme for Astro. **Services** and **Projects** are managed in [Strapi](https://strapi.io); everything else is edited in JSON files.

## Quick start

```sh
npm install
cp .env.example .env    # set STRAPI_URL (see "Strapi" below)
npm run dev             # http://localhost:4321
npm run build           # type-checks, then builds to dist/
npm run preview
```

Requires Node.js 22.23.4 or later.

Without `STRAPI_URL` the theme renders the demo content in `src/data/demo-cms.json` and prints a warning, so it builds anywhere. When `STRAPI_URL` is set and Strapi can't be reached, the build fails with a clear error instead of publishing stale or empty sections.

## Project structure

```text
public/
  images/              original template images (unchanged)
  js/interactions.js   interaction runtime: scroll, hover and loop animations
  js/jquery-3.5.1.min.js
src/
  config/
    config.json        site title, SEO defaults, logos, contact form endpoint, credits
    menu.json          main menu, CTA button, footer links
    social.json        footer social links
  data/
    homepage.json      hero, logos, about, testimonials, contact copy, marquee
    demo-cms.json      fallback Services and Projects (used only without STRAPI_URL)
  lib/strapi.ts        Strapi REST client (pagination, media URLs, srcset)
  layouts/BaseLayout.astro
  components/
    Navbar, Footer, PrimaryButton, SocialIcon, TextMarquee, ProjectCard
    sections/          Hero, LogoMarquee, About, Services, Projects, Testimonials, Contact
  pages/
    index.astro, style-guide.astro, 404.astro, sitemap.xml.ts, robots.txt.ts
  styles/              original stylesheets + homepage initial animation states
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `STRAPI_URL` | for CMS content | Strapi base URL, no trailing slash, e.g. `http://localhost:1337` |
| `STRAPI_API_TOKEN` | no | Read-only API token. Not needed while the Public role can read Services and Projects (the CMS grants that on first start). |
| `SITE_URL` | for production | Canonical URL, used for canonical links, Open Graph images and the sitemap. Falls back to `site.baseUrl` in `config.json`. |

`STRAPI_API_TOKEN` is declared a secret in `astro.config.mjs` and is used only at build time, so it never reaches the browser.

## Strapi

The CMS lives in [`strapi/`](strapi/) (see its README). Two collection types feed this site:

| Collection | Fields | Used in |
| --- | --- | --- |
| **Service** | `title`, `slug`, `order`, `image` | "Our service" list. The number (01 /, 02 / …) comes from the display order. The image shows on hover. |
| **Project** | `title`, `slug`, `order`, `link`, `image` | "Selected Works". The first four by `order` fill the four large desktop slots; every project appears in the mobile slider. |

Only published entries are shown, sorted by `order`. Images use the responsive formats Strapi generates (small, medium, large, plus the original) as `srcset`.

The site is static, so content changes appear after a rebuild. In production, add a Strapi webhook (Settings → Webhooks) on `entry.publish`, `entry.unpublish` and `entry.delete` that calls your host's deploy hook (Netlify, Vercel, Cloudflare Pages, etc.).

## Contact form

Set `contact.formAction` in `src/config/config.json` to a form endpoint that accepts `POST` with `FormData` and returns 2xx on success (Formspree, Basin, Getform, your own API, etc.). The form keeps the original states: "Please wait..." while sending, then the success or error panel. With no endpoint, submitting shows the error panel and logs a console warning.

## Animations

All scroll, hover and loop animations come from the interaction runtime in `public/js/interactions.js`, driven by the `data-w-id` attributes in the markup and the `data-ix-page` attribute on `<html>`. Keep those attributes when you edit components; the page ids are listed in `config.json → interactions`. Class-based interactions (service rows, project cards, buttons, social links) apply to any number of items.

## Adding a page

Create `src/pages/your-page.astro` using `BaseLayout`, `Navbar` and `Footer`, as in `style-guide.astro`, and add the route to `src/pages/sitemap.xml.ts`. Pass the style guide's page id (`config.interactions.pageIds.styleGuide`) to get its navbar and footer animations, or pass any new id for a static page.
