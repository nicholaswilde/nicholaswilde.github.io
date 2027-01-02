import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const VALID_CATEGORIES = ['woodworking', 'hardware'] as const;
const VALID_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.avif'] as const;

type PhotoCategory = (typeof VALID_CATEGORIES)[number];

interface SidecarMetadata {
  description?: string;
  year?: string;
}

interface OptimizeOptions {
  optimize: boolean;
  maxWidth: number;
  quality: number;
}

const HELP = `Usage: bun scripts/add-photo.ts [options]

Add, update, remove, or batch-import Google Photos .zip albums into
src/content/photos/<slug>.md and src/assets/photos/.
Images are automatically rotated, resized, converted to WebP, and stripped of
EXIF/GPS metadata via sharp (disable with --no-optimize).

Options:
  --src <path>               Single source image file (.jpg/.jpeg/.png/.webp/.avif)
  --zip <path>               Google Photos .zip album containing multiple images
  --title <str>              Photo or album title (required for add/update/zip)
  --caption <str>            Photo caption (required for --src; optional fallback for --zip)
  --category <str>           One of: ${VALID_CATEGORIES.join(', ')} (required for add/update/zip)
  --date <str>               Year or date string (zip default: sidecar/filename year or current year)
  --project <slug>           Optional linked project slug (must exist in projects dir)
  --album-url <url>          Optional external album URL (e.g. Google Photos / Instagram)
  --order <int>              Start sort order on /photos and home strip (default: 99, zip: 10)
  --set-hero                 Also update image: in linked project frontmatter to this photo
  --hero-index <int>         1-based image index from --zip to use with --set-hero (default: 1)
  --replace-project-photos   With --zip and --project, remove existing photos for that project first
  --max-width <int>          Max image width/height px when optimizing (default: 1600)
  --quality <int>            WebP quality 1..100 when optimizing (default: 82)
  --limit <int>              Optional max number of images to import from --zip
  --no-optimize              Copy original image files without resize/WebP conversion
  --slug <str>               Override auto-generated filename slug (or zip base slug)
  --update                   Allow overwriting existing photo entries (and assets)
  --remove                   Delete photo entry (and asset if unreferenced elsewhere)
  --dry-run                  Preview actions without writing or deleting files
  --photos-dir <path>        Photos content dir (default: src/content/photos)
  --assets-dir <path>        Photos assets dir (default: src/assets/photos)
  --projects-dir <path>      Projects content dir (default: src/content/projects)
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

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function parseOptionalInt(value: string | undefined, flag: string): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || String(parsed) !== value.trim()) {
    throw new Error(`Invalid integer for ${flag}: "${value}"`);
  }
  return parsed;
}

function extractField(markdown: string, field: string): string | undefined {
  const match = markdown.match(new RegExp(`^${field}:\\s*"([^"]+)"`, 'm'));
  return match?.[1];
}

function countReferences(dir: string, needle: string, skipPaths: Set<string>): number {
  if (!existsSync(dir)) return 0;
  let count = 0;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.md')) continue;
    const full = join(dir, name);
    if (skipPaths.has(resolve(full))) continue;
    const text = readFileSync(full, 'utf8');
    if (text.includes(needle)) count++;
  }
  return count;
}

function setProjectHeroImage(projectPath: string, imageRef: string, dryRun: boolean): void {
  const raw = readFileSync(projectPath, 'utf8');
  let updated: string;
  if (/^image:\s*.+$/m.test(raw)) {
    updated = raw.replace(/^image:\s*.+$/m, `image: ${JSON.stringify(imageRef)}`);
  } else {
    updated = raw.replace(/\n---\n/, `\nimage: ${JSON.stringify(imageRef)}\n---\n`);
  }
  if (dryRun) {
    console.log(`[dry-run] Would set hero image in ${projectPath} to ${imageRef}`);
  } else {
    writeFileSync(projectPath, updated, 'utf8');
    console.log(`Updated hero image in ${projectPath} -> ${imageRef}`);
  }
}

function formatEntry(entry: {
  title: string;
  caption: string;
  imageRef: string;
  date: string;
  category: PhotoCategory;
  projectSlug?: string;
  albumUrl?: string;
  order: number;
}): string {
  const lines = [
    '---',
    `title: ${JSON.stringify(entry.title)}`,
    `caption: ${JSON.stringify(entry.caption)}`,
    `image: ${JSON.stringify(entry.imageRef)}`,
    `date: ${JSON.stringify(entry.date)}`,
    `category: ${JSON.stringify(entry.category)}`,
  ];
  if (entry.projectSlug) lines.push(`projectSlug: ${JSON.stringify(entry.projectSlug)}`);
  if (entry.albumUrl) lines.push(`albumUrl: ${JSON.stringify(entry.albumUrl)}`);
  lines.push(`order: ${entry.order}`);
  lines.push('---');
  lines.push('');
  return lines.join('\n');
}

function readSidecar(imgPath: string): SidecarMetadata {
  const candidates = [`${imgPath}.json`, `${imgPath}.supplemental-metadata.json`];
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue;
    try {
      const data = JSON.parse(readFileSync(candidate, 'utf8')) as {
        description?: string;
        photoTakenTime?: { timestamp?: string | number };
      };
      const meta: SidecarMetadata = {};
      if (typeof data.description === 'string' && data.description.trim()) {
        meta.description = data.description.trim();
      }
      const ts = data.photoTakenTime?.timestamp;
      if (ts !== undefined) {
        const ms = Number(ts) * 1000;
        if (Number.isFinite(ms) && ms > 0) {
          meta.year = String(new Date(ms).getUTCFullYear());
        }
      }
      return meta;
    } catch {
      // Ignore malformed sidecar JSON
    }
  }
  return {};
}

function yearFromFilename(filename: string): string | undefined {
  const match = filename.match(/(?:^|[^0-9])(19\d{2}|20\d{2})(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])/);
  return match?.[1];
}

function collectZipImages(
  extractDir: string,
): { images: string[]; skippedNonImages: number } {
  const rootResolved = resolve(extractDir);
  const images: string[] = [];
  let skippedNonImages = 0;

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const name = entry.name;
      if (name === '__MACOSX' || name.startsWith('.') || name.startsWith('._')) {
        continue;
      }
      const full = join(dir, name);
      const resolvedFull = resolve(full);
      if (!resolvedFull.startsWith(rootResolved + sep)) {
        throw new Error(`Refusing unsafe path outside extraction root: ${name}`);
      }
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const ext = extname(name).toLowerCase();
        if (VALID_EXTS.includes(ext as (typeof VALID_EXTS)[number])) {
          images.push(full);
        } else {
          skippedNonImages++;
        }
      }
    }
  };

  walk(extractDir);
  images.sort((a, b) =>
    relative(extractDir, a).localeCompare(relative(extractDir, b), undefined, {
      numeric: true,
      sensitivity: 'base',
    }),
  );
  return { images, skippedNonImages };
}

async function processImage(
  srcPath: string,
  assetsDir: string,
  slug: string,
  opts: OptimizeOptions,
): Promise<{ filename: string; destPath: string; imageRef: string }> {
  const ext = opts.optimize ? '.webp' : extname(srcPath).toLowerCase();
  const filename = `${slug}${ext}`;
  const destPath = join(assetsDir, filename);
  const imageRef = `../../assets/photos/${filename}`;
  mkdirSync(assetsDir, { recursive: true });

  if (opts.optimize) {
    await sharp(srcPath)
      .rotate()
      .resize({
        width: opts.maxWidth,
        height: opts.maxWidth,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: opts.quality })
      .toFile(destPath);
  } else {
    copyFileSync(srcPath, destPath);
  }
  return { filename, destPath, imageRef };
}

function cleanupUnreferencedAssets(
  imageRefs: string[],
  photosDir: string,
  assetsDir: string,
  projectsDir: string,
  removedEntries: Set<string>,
  dryRun: boolean,
): void {
  const uniqueRefs = [...new Set(imageRefs)];
  for (const ref of uniqueRefs) {
    if (!ref.startsWith('../../assets/photos/')) continue;
    const filename = ref.slice('../../assets/photos/'.length);
    const assetPath = join(assetsDir, filename);
    const remainingRefs =
      countReferences(photosDir, ref, removedEntries) +
      countReferences(projectsDir, ref, removedEntries);
    if (remainingRefs === 0 && existsSync(assetPath)) {
      if (dryRun) {
        console.log(`[dry-run] Would remove unreferenced asset ${assetPath}`);
      } else {
        unlinkSync(assetPath);
        console.log(`Removed unreferenced asset ${assetPath}`);
      }
    }
  }
}

async function main(): Promise<void> {
  let values: ReturnType<typeof parseArgs>['values'];
  try {
    ({ values } = parseArgs({
      options: {
        src: { type: 'string' },
        zip: { type: 'string' },
        title: { type: 'string' },
        caption: { type: 'string' },
        category: { type: 'string' },
        date: { type: 'string' },
        project: { type: 'string' },
        'album-url': { type: 'string' },
        order: { type: 'string' },
        'set-hero': { type: 'boolean', default: false },
        'hero-index': { type: 'string' },
        'replace-project-photos': { type: 'boolean', default: false },
        'max-width': { type: 'string' },
        quality: { type: 'string' },
        limit: { type: 'string' },
        'no-optimize': { type: 'boolean', default: false },
        slug: { type: 'string' },
        update: { type: 'boolean', default: false },
        remove: { type: 'boolean', default: false },
        'dry-run': { type: 'boolean', default: false },
        'photos-dir': { type: 'string', default: 'src/content/photos' },
        'assets-dir': { type: 'string', default: 'src/assets/photos' },
        'projects-dir': { type: 'string', default: 'src/content/projects' },
        help: { type: 'boolean', default: false },
      },
      strict: true,
    }));
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }

  if (values.help) {
    console.log(HELP);
    return;
  }

  const photosDir = values['photos-dir'] as string;
  const assetsDir = values['assets-dir'] as string;
  const projectsDir = values['projects-dir'] as string;
  const dryRun = Boolean(values['dry-run']);
  const remove = Boolean(values.remove);
  const update = Boolean(values.update);
  const setHero = Boolean(values['set-hero']);
  const replaceProjectPhotos = Boolean(values['replace-project-photos']);
  const srcPath = values.src as string | undefined;
  const zipPath = values.zip as string | undefined;
  const title = values.title as string | undefined;
  const captionArg = values.caption as string | undefined;
  const dateArg = values.date as string | undefined;
  const projectSlug = values.project as string | undefined;
  const albumUrl = values['album-url'] as string | undefined;
  const optimize = !values['no-optimize'];

  if (srcPath && zipPath) {
    fail('Use either --src or --zip, not both.');
  }
  if (remove && (srcPath || zipPath)) {
    fail('--remove cannot be combined with --src or --zip.');
  }

  let maxWidth: number;
  let quality: number;
  let orderArg: number | undefined;
  let heroIndex: number;
  let limit: number | undefined;
  try {
    maxWidth = parseOptionalInt(values['max-width'] as string | undefined, '--max-width') ?? 1600;
    quality = parseOptionalInt(values.quality as string | undefined, '--quality') ?? 82;
    orderArg = parseOptionalInt(values.order as string | undefined, '--order');
    heroIndex = parseOptionalInt(values['hero-index'] as string | undefined, '--hero-index') ?? 1;
    limit = parseOptionalInt(values.limit as string | undefined, '--limit');
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }

  if (maxWidth < 1) fail('--max-width must be >= 1.');
  if (quality < 1 || quality > 100) fail('--quality must be between 1 and 100.');
  if (heroIndex < 1) fail('--hero-index must be >= 1.');
  if (limit !== undefined && limit < 1) fail('--limit must be >= 1.');

  const optConfig: OptimizeOptions = { optimize, maxWidth, quality };

  // Remove mode
  if (remove) {
    const rawSlug = (values.slug as string | undefined) ?? title;
    if (!rawSlug) fail('Provide --slug (or --title) with --remove.');
    const slug = slugify(rawSlug);
    if (!slug) fail(`Could not derive valid slug from "${rawSlug}".`);
    const entryPath = join(photosDir, `${slug}.md`);
    if (!existsSync(entryPath)) {
      fail(`Photo entry not found: ${entryPath}`);
    }
    const existingImage = extractField(readFileSync(entryPath, 'utf8'), 'image');
    const removedSet = new Set([resolve(entryPath)]);
    if (dryRun) {
      console.log(`[dry-run] Would remove ${entryPath}`);
    } else {
      unlinkSync(entryPath);
      console.log(`Removed ${entryPath}`);
    }
    if (existingImage) {
      cleanupUnreferencedAssets([existingImage], photosDir, assetsDir, projectsDir, removedSet, dryRun);
    }
    return;
  }

  // Validate shared fields for add / update / zip
  if (!title) fail('--title is required.');
  const category = values.category as PhotoCategory | undefined;
  if (!category || !VALID_CATEGORIES.includes(category)) {
    fail(`--category is required and must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }

  let projectPath: string | undefined;
  if (projectSlug) {
    projectPath = join(projectsDir, `${projectSlug}.md`);
    if (!existsSync(projectPath)) {
      fail(`Linked project not found: ${projectPath}`);
    }
  }
  if (setHero && !projectPath) {
    fail('--set-hero requires --project <slug>.');
  }
  if (replaceProjectPhotos && !projectSlug) {
    fail('--replace-project-photos requires --project <slug>.');
  }

  // Zip batch import mode
  if (zipPath) {
    if (!existsSync(zipPath)) fail(`Zip file not found: ${zipPath}`);
    const baseSlug = slugify((values.slug as string | undefined) ?? projectSlug ?? title);
    if (!baseSlug) fail('Could not derive valid base slug.');

    const extractDir = mkdtempSync(join(tmpdir(), 'nw-gphotos-'));
    try {
      const unzipProc = Bun.spawnSync(['unzip', '-q', '-o', zipPath, '-d', extractDir], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      if (unzipProc.exitCode !== 0) {
        fail(`Failed to unzip ${zipPath}: ${unzipProc.stderr.toString().trim()}`);
      }

      const discovered = collectZipImages(extractDir);
      if (discovered.images.length === 0) {
        fail(`No supported images (${VALID_EXTS.join(', ')}) found in ${zipPath}`);
      }
      const images =
        limit !== undefined ? discovered.images.slice(0, limit) : discovered.images;
      if (heroIndex > images.length) {
        fail(`--hero-index ${heroIndex} exceeds imported image count (${images.length}).`);
      }

      const startOrder = orderArg ?? 10;
      const planned = images.map((imgPath, idx) => {
        const num = idx + 1;
        const itemSlug = `${baseSlug}-${String(num).padStart(2, '0')}`;
        const entryPath = join(photosDir, `${itemSlug}.md`);
        const sidecar = readSidecar(imgPath);
        const itemTitle = images.length === 1 ? title : `${title} (${num}/${images.length})`;
        const itemCaption =
          sidecar.description ?? captionArg ?? `${title} — photo ${num} of ${images.length}.`;
        const itemDate =
          dateArg ?? sidecar.year ?? yearFromFilename(basename(imgPath)) ?? String(new Date().getFullYear());
        const ext = optimize ? '.webp' : extname(imgPath).toLowerCase();
        const imageRef = `../../assets/photos/${itemSlug}${ext}`;
        return {
          num,
          imgPath,
          itemSlug,
          entryPath,
          itemTitle,
          itemCaption,
          itemDate,
          imageRef,
          order: startOrder + idx,
        };
      });

      // Check duplicates before writing anything
      if (!update && !replaceProjectPhotos) {
        for (const item of planned) {
          if (existsSync(item.entryPath)) {
            fail(
              `Photo already exists at ${item.entryPath}. Pass --update or --replace-project-photos.`,
            );
          }
        }
      }

      // Remove existing photos linked to this project if requested
      const oldRemovedEntries = new Set<string>();
      const oldImageRefs: string[] = [];
      if (replaceProjectPhotos && projectSlug && existsSync(photosDir)) {
        for (const name of readdirSync(photosDir)) {
          if (!name.endsWith('.md')) continue;
          const full = join(photosDir, name);
          const md = readFileSync(full, 'utf8');
          if (extractField(md, 'projectSlug') === projectSlug) {
            oldRemovedEntries.add(resolve(full));
            const oldRef = extractField(md, 'image');
            if (oldRef) oldImageRefs.push(oldRef);
            if (dryRun) {
              console.log(`[dry-run] Would remove old project photo ${full}`);
            } else {
              unlinkSync(full);
              console.log(`Removed old project photo ${full}`);
            }
          }
        }
      }

      if (discovered.skippedNonImages > 0) {
        console.log(`Skipped ${discovered.skippedNonImages} non-image file(s) from zip.`);
      }

      // Process and write imported photos
      const newImageRefs = new Set<string>();
      for (const item of planned) {
        newImageRefs.add(item.imageRef);
        const md = formatEntry({
          title: item.itemTitle,
          caption: item.itemCaption,
          imageRef: item.imageRef,
          date: item.itemDate,
          category,
          projectSlug,
          albumUrl,
          order: item.order,
        });

        if (dryRun) {
          console.log(
            `[dry-run] Would ${optimize ? 'optimize -> WebP' : 'copy'} ${basename(item.imgPath)} -> ${join(assetsDir, basename(item.imageRef))}`,
          );
          console.log(`[dry-run] Would write ${item.entryPath}`);
        } else {
          const processed = await processImage(item.imgPath, assetsDir, item.itemSlug, optConfig);
          mkdirSync(photosDir, { recursive: true });
          writeFileSync(item.entryPath, md, 'utf8');
          console.log(`Imported ${processed.destPath} + ${item.entryPath}`);
        }

        if (setHero && projectPath && item.num === heroIndex) {
          setProjectHeroImage(projectPath, item.imageRef, dryRun);
        }
      }

      // Clean up old project assets no longer referenced anywhere (and not overwritten by new imports)
      if (oldImageRefs.length > 0) {
        const toCheck = oldImageRefs.filter((ref) => !newImageRefs.has(ref));
        cleanupUnreferencedAssets(
          toCheck,
          photosDir,
          assetsDir,
          projectsDir,
          oldRemovedEntries,
          dryRun,
        );
      }
      console.log(`Imported ${planned.length} photo(s) from ${zipPath}.`);
      return;
    } finally {
      rmSync(extractDir, { recursive: true, force: true });
    }
  }

  // Single photo mode
  const rawSlug = (values.slug as string | undefined) ?? title;
  const slug = slugify(rawSlug);
  if (!slug) fail(`Could not derive valid slug from "${rawSlug}".`);
  const entryPath = join(photosDir, `${slug}.md`);

  if (!captionArg) fail('--caption is required when adding or updating a single photo.');
  if (existsSync(entryPath) && !update) {
    fail(`Photo already exists at ${entryPath}. Pass --update to overwrite.`);
  }

  let imageRef: string;
  if (srcPath) {
    if (!existsSync(srcPath)) fail(`Source image not found: ${srcPath}`);
    const ext = extname(srcPath).toLowerCase();
    if (!VALID_EXTS.includes(ext as (typeof VALID_EXTS)[number])) {
      fail(`Unsupported image extension "${ext}". Supported: ${VALID_EXTS.join(', ')}`);
    }
    const outExt = optimize ? '.webp' : ext;
    imageRef = `../../assets/photos/${slug}${outExt}`;
  } else if (update && existsSync(entryPath)) {
    const existingImage = extractField(readFileSync(entryPath, 'utf8'), 'image');
    if (!existingImage) {
      fail(`Existing entry ${entryPath} has no image field; pass --src.`);
    }
    imageRef = existingImage;
  } else {
    fail('--src or --zip is required when adding a new photo.');
  }

  const order = orderArg ?? 99;
  const date = dateArg ?? String(new Date().getFullYear());
  const content = formatEntry({
    title,
    caption: captionArg,
    imageRef,
    date,
    category,
    projectSlug,
    albumUrl,
    order,
  });

  if (dryRun) {
    if (srcPath) {
      console.log(
        `[dry-run] Would ${optimize ? 'optimize -> WebP' : 'copy'} ${srcPath} -> ${join(assetsDir, basename(imageRef))}`,
      );
    }
    console.log(`[dry-run] Would write ${entryPath}:\n\n${content}`);
    if (setHero && projectPath) {
      setProjectHeroImage(projectPath, imageRef, true);
    }
    return;
  }

  if (srcPath) {
    const processed = await processImage(srcPath, assetsDir, slug, optConfig);
    console.log(
      `${optimize ? 'Optimized' : 'Copied'} ${srcPath} -> ${processed.destPath}`,
    );
  }

  mkdirSync(photosDir, { recursive: true });
  writeFileSync(entryPath, content, 'utf8');
  console.log(`${update ? 'Updated' : 'Created'} ${entryPath}`);

  if (setHero && projectPath) {
    setProjectHeroImage(projectPath, imageRef, false);
  }
}

await main();
