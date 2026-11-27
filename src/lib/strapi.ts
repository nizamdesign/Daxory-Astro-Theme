import { STRAPI_URL, STRAPI_API_TOKEN } from 'astro:env/server';
import demo from '../data/demo-cms.json';

/** Image shape shared by every component, whatever its source. */
export interface ResponsiveImage {
  src: string;
  srcset?: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface Service {
  slug: string;
  title: string;
  order: number;
  image: ResponsiveImage;
}

export interface Project {
  slug: string;
  title: string;
  order: number;
  link: string;
  image: ResponsiveImage;
}

/* ---------- Strapi 5 REST response types ---------- */

interface StrapiMediaFormat {
  url: string;
  width: number;
  height: number;
}

interface StrapiMedia {
  url: string;
  alternativeText: string | null;
  width: number | null;
  height: number | null;
  formats: Record<string, StrapiMediaFormat> | null;
}

interface StrapiListResponse<T> {
  data: T[];
  meta: { pagination?: { page: number; pageCount: number } };
}

interface StrapiService {
  documentId: string;
  title: string;
  slug: string;
  order: number | null;
  image: StrapiMedia | null;
}

interface StrapiProject {
  documentId: string;
  title: string;
  slug: string;
  order: number | null;
  link: string | null;
  image: StrapiMedia | null;
}

const baseUrl = STRAPI_URL?.replace(/\/+$/, '');

/** True when the theme is wired to a Strapi instance. */
export const isStrapiEnabled = Boolean(baseUrl);

if (!isStrapiEnabled) {
  console.warn(
    '[strapi] STRAPI_URL is not set: rendering Services and Projects from src/data/demo-cms.json. ' +
      'Copy .env.example to .env and set STRAPI_URL to load them from Strapi.'
  );
}

/** Media from the local upload provider is relative ("/uploads/..."); cloud providers return absolute URLs. */
function mediaUrl(url: string): string {
  return /^https?:\/\//.test(url) ? url : `${baseUrl}${url}`;
}

/** Build a srcset from the responsive formats Strapi generates (thumbnail is skipped: it is a crop). */
function toImage(media: StrapiMedia | null, fallbackAlt: string): ResponsiveImage {
  if (!media) return { src: '', alt: fallbackAlt };

  const candidates = Object.entries(media.formats ?? {})
    .filter(([name]) => name !== 'thumbnail')
    .map(([, format]) => format);
  if (media.width) candidates.push({ url: media.url, width: media.width, height: media.height ?? 0 });

  const srcset = candidates
    .sort((a, b) => a.width - b.width)
    .map((f) => `${mediaUrl(f.url)} ${f.width}w`)
    .join(', ');

  return {
    src: mediaUrl(media.url),
    srcset: srcset || undefined,
    alt: media.alternativeText || fallbackAlt,
    width: media.width ?? undefined,
    height: media.height ?? undefined,
  };
}

/** Fetch every published entry of a collection, following pagination. */
async function fetchCollection<T>(pluralApiId: string): Promise<T[]> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (STRAPI_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_API_TOKEN}`;

  const items: T[] = [];
  let page = 1;
  let pageCount = 1;

  do {
    const params = new URLSearchParams({
      'populate[image]': 'true',
      'sort[0]': 'order:asc',
      'sort[1]': 'createdAt:asc',
      'pagination[page]': String(page),
      'pagination[pageSize]': '100',
    });
    const url = `${baseUrl}/api/${pluralApiId}?${params}`;

    let response: Response;
    try {
      response = await fetch(url, { headers });
    } catch (error) {
      throw new Error(`[strapi] Could not reach ${baseUrl}. Is Strapi running? (${(error as Error).message})`);
    }
    if (!response.ok) {
      const hint =
        response.status === 401 || response.status === 403
          ? ' Check STRAPI_API_TOKEN, or grant the Public role find access to this collection.'
          : '';
      throw new Error(`[strapi] GET /api/${pluralApiId} failed: ${response.status} ${response.statusText}.${hint}`);
    }

    const json = (await response.json()) as StrapiListResponse<T>;
    items.push(...json.data);
    pageCount = json.meta.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);

  return items;
}

let servicesCache: Promise<Service[]> | undefined;
let projectsCache: Promise<Project[]> | undefined;

export function getServices(): Promise<Service[]> {
  if (!isStrapiEnabled) return Promise.resolve(demo.services as Service[]);
  servicesCache ??= fetchCollection<StrapiService>('services').then((rows) =>
    rows.map((row, index) => ({
      slug: row.slug,
      title: row.title,
      order: row.order ?? index + 1,
      image: toImage(row.image, 'Service Image'),
    }))
  );
  return servicesCache;
}

export function getProjects(): Promise<Project[]> {
  if (!isStrapiEnabled) return Promise.resolve(demo.projects as Project[]);
  projectsCache ??= fetchCollection<StrapiProject>('projects').then((rows) =>
    rows.map((row, index) => ({
      slug: row.slug,
      title: row.title,
      order: row.order ?? index + 1,
      link: row.link || '#',
      image: toImage(row.image, 'Project Image'),
    }))
  );
  return projectsCache;
}
