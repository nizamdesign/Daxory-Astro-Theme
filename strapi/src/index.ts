import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';

type SeedEntry = { title: string; slug: string; order: number; image: string; alt: string; link?: string };
type SeedContent = { services: SeedEntry[]; projects: SeedEntry[] };

const SEED_DIR = path.join(process.cwd(), 'data', 'seed');
const PUBLIC_READ_ACTIONS = [
  'api::service.service.find',
  'api::service.service.findOne',
  'api::project.project.find',
  'api::project.project.findOne',
];

/** Let the Astro frontend read published Services and Projects without a token. */
async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) return;

  for (const action of PUBLIC_READ_ACTIONS) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: publicRole.id } });
    if (!existing) {
      await strapi.db
        .query('plugin::users-permissions.permission')
        .create({ data: { action, role: publicRole.id } });
    }
  }
}

async function uploadSeedImage(strapi: Core.Strapi, fileName: string, alt: string) {
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: fileName } });
  if (existing) return existing;

  const filepath = path.join(SEED_DIR, 'images', fileName);
  const [file] = await strapi
    .plugin('upload')
    .service('upload')
    .upload({
      data: { fileInfo: { name: fileName, alternativeText: alt } },
      files: {
        filepath,
        originalFilename: fileName,
        mimetype: 'image/webp',
        size: fs.statSync(filepath).size,
      },
    });
  return file;
}

async function seedCollection(
  strapi: Core.Strapi,
  uid: 'api::service.service' | 'api::project.project',
  entries: SeedEntry[]
) {
  const count = await strapi.documents(uid).count({});
  if (count > 0) return;

  for (const { image, alt, ...fields } of entries) {
    const file = await uploadSeedImage(strapi, image, alt);
    await strapi.documents(uid).create({
      data: { ...fields, image: file.id } as never,
      status: 'published',
    });
  }
  strapi.log.info(`[seed] Created ${entries.length} ${uid} entries.`);
}

export default {
  register() {},

  /**
   * On first start: grant public read access and, unless SEED_DEMO_CONTENT=false,
   * import the template's original Services and Projects. Existing content is never touched.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);

    if (process.env.SEED_DEMO_CONTENT === 'false') return;
    const seedFile = path.join(SEED_DIR, 'content.json');
    if (!fs.existsSync(seedFile)) return;

    const content: SeedContent = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    try {
      await seedCollection(strapi, 'api::service.service', content.services);
      await seedCollection(strapi, 'api::project.project', content.projects);
    } catch (error) {
      strapi.log.error(`[seed] Demo content import failed: ${(error as Error).message}`);
    }
  },
};
