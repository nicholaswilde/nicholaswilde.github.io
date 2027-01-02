import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const VALID_CATEGORIES = [
  'rust-cli',
  'esp32-cyd',
  'mcp',
  'homelab',
  'data-science',
  'woodworking',
  'notes-docs',
] as const;

type ProjectCategory = (typeof VALID_CATEGORIES)[number];

const DEFAULT_SHELVES: Partial<Record<ProjectCategory, string[]>> = {
  'rust-cli': ['rust-cli'],
  'esp32-cyd': ['esp32-cyd'],
  mcp: ['homelab-mcp'],
  homelab: ['homelab-mcp'],
  woodworking: ['woodworking-kitchen'],
};

const HELP = `Usage: bun scripts/add-project.ts [options]

Add, update, or remove a project entry in src/content/projects/<slug>.md.

Options:
  --title, --name <str>      Project display title (alias: --name)
  --summary <str>            Short 1-2 sentence project summary (required for add/update)
  --category <str>           One of: ${VALID_CATEGORIES.join(', ')}
  --year <str>               Year string (default: current year)
  --shelves <csv>            Comma-separated shelf IDs (auto-inferred from category if omitted)
  --tags <csv>               Comma-separated tags
  --repo <url>               GitHub repository URL
  --url <url>                Live demo or docs URL
  --flash-url <url>          Browser Web Flasher URL
  --album-url <url>          External photo album URL
  --image <path>             Image path under public/ (e.g. /images/foo.png)
  --role <str>               Project role (default: Owner)
  --stars <int>              Fallback GitHub star count
  --featured                 Mark project as featured on home page
  --featured-order <int>     Display order among featured projects
  --slug <str>               Override auto-generated filename slug
  --body <str>               Markdown body content
  --update                   Allow overwriting an existing project file
  --remove                   Delete src/content/projects/<slug>.md
  --dry-run                  Print output without writing or deleting files
  --dir <path>               Projects directory (default: src/content/projects)
  --public-dir <path>        Public assets directory (default: public)
  --help                     Show this help message
`;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/@/g, '-at-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseCsv(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseOptionalInt(value: string | undefined, flag: string): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || String(parsed) !== value.trim()) {
    throw new Error(`Invalid integer for ${flag}: "${value}"`);
  }
  return parsed;
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

let values: ReturnType<typeof parseArgs>['values'];
try {
  ({ values } = parseArgs({
    options: {
      title: { type: 'string' },
      name: { type: 'string' },
      summary: { type: 'string' },
      category: { type: 'string' },
      year: { type: 'string' },
      shelves: { type: 'string' },
      tags: { type: 'string' },
      repo: { type: 'string' },
      url: { type: 'string' },
      'flash-url': { type: 'string' },
      'album-url': { type: 'string' },
      image: { type: 'string' },
      role: { type: 'string', default: 'Owner' },
      stars: { type: 'string' },
      featured: { type: 'boolean', default: false },
      'featured-order': { type: 'string' },
      slug: { type: 'string' },
      body: { type: 'string' },
      update: { type: 'boolean', default: false },
      remove: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      dir: { type: 'string', default: 'src/content/projects' },
      'public-dir': { type: 'string', default: 'public' },
      help: { type: 'boolean', default: false },
    },
    strict: true,
  }));
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const title = (values.title ?? values.name) as string | undefined;
const dir = values.dir as string;
const publicDir = values['public-dir'] as string;
const dryRun = Boolean(values['dry-run']);
const remove = Boolean(values.remove);
const update = Boolean(values.update);

const rawSlug = (values.slug as string | undefined) ?? title;
if (!rawSlug) {
  fail('Provide --title/--name (or --slug with --remove).');
}

const slug = slugify(rawSlug);
if (!slug) {
  fail(`Could not derive valid slug from "${rawSlug}".`);
}

const targetPath = join(dir, `${slug}.md`);

if (remove) {
  if (!existsSync(targetPath)) {
    fail(`Project file not found: ${targetPath}`);
  }
  if (dryRun) {
    console.log(`[dry-run] Would remove ${targetPath}`);
  } else {
    unlinkSync(targetPath);
    console.log(`Removed ${targetPath}`);
  }
  process.exit(0);
}

if (!title) {
  fail('--title (or --name) is required when adding or updating a project.');
}

const summary = values.summary as string | undefined;
if (!summary) {
  fail('--summary is required when adding or updating a project.');
}

const category = values.category as ProjectCategory | undefined;
if (!category || !VALID_CATEGORIES.includes(category)) {
  fail(`--category is required and must be one of: ${VALID_CATEGORIES.join(', ')}`);
}

if (existsSync(targetPath) && !update) {
  fail(`Project already exists at ${targetPath}. Pass --update to overwrite.`);
}

const image = values.image as string | undefined;
if (image) {
  if (!image.startsWith('/')) {
    fail(`--image must start with "/" (e.g. /images/example.png), got "${image}".`);
  }
  const diskImage = join(publicDir, image.replace(/^\/+/, ''));
  if (!existsSync(diskImage)) {
    fail(`Image file not found at ${diskImage}.`);
  }
}

let stars: number | undefined;
let featuredOrder: number | undefined;
try {
  stars = parseOptionalInt(values.stars as string | undefined, '--stars');
  featuredOrder = parseOptionalInt(
    values['featured-order'] as string | undefined,
    '--featured-order',
  );
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

const year = (values.year as string | undefined) ?? String(new Date().getFullYear());
const role = (values.role as string | undefined) ?? 'Owner';
const shelves =
  values.shelves !== undefined
    ? parseCsv(values.shelves as string)
    : (DEFAULT_SHELVES[category] ?? []);
const tags = parseCsv(values.tags as string | undefined);
const repo = values.repo as string | undefined;
const url = values.url as string | undefined;
const flashUrl = values['flash-url'] as string | undefined;
const albumUrl = values['album-url'] as string | undefined;
const featured = Boolean(values.featured);

const frontmatter: string[] = [
  '---',
  `title: ${JSON.stringify(title)}`,
  `summary: ${JSON.stringify(summary)}`,
  `year: ${JSON.stringify(year)}`,
  `category: ${JSON.stringify(category)}`,
  `shelves: ${JSON.stringify(shelves)}`,
  `tags: ${JSON.stringify(tags)}`,
  `role: ${JSON.stringify(role)}`,
];

if (repo) frontmatter.push(`repo: ${JSON.stringify(repo)}`);
if (url) frontmatter.push(`url: ${JSON.stringify(url)}`);
if (flashUrl) frontmatter.push(`flashUrl: ${JSON.stringify(flashUrl)}`);
if (albumUrl) frontmatter.push(`albumUrl: ${JSON.stringify(albumUrl)}`);
if (image) frontmatter.push(`image: ${JSON.stringify(image)}`);
if (stars !== undefined) frontmatter.push(`stars: ${stars}`);
if (featured) frontmatter.push('featured: true');
if (featuredOrder !== undefined) frontmatter.push(`featuredOrder: ${featuredOrder}`);
frontmatter.push('---');

const defaultBody = `${summary}\n\nPart of the **${category}** collection (role: ${role}).${
  repo ? '\n\nExplore the repository or live documentation using the links above.' : ''
}`;
const body = ((values.body as string | undefined) ?? defaultBody).trim();
const content = `${frontmatter.join('\n')}\n\n${body}\n`;

if (dryRun) {
  console.log(`[dry-run] Would write ${targetPath}:\n\n${content}`);
  process.exit(0);
}

mkdirSync(dir, { recursive: true });
writeFileSync(targetPath, content, 'utf8');
console.log(`${update ? 'Updated' : 'Created'} ${targetPath}`);
