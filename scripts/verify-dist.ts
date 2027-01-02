import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const distDir = join(process.cwd(), 'dist');
const errors: string[] = [];

const requiredFiles = [
  'CNAME',
  'keybase.txt',
  'favicon.svg',
  'rss.xml',
  'index.html',
  'projects/index.html',
  'notes/index.html',
  'photos/index.html',
  'uses/index.html',
  'about/index.html',
];

for (const rel of requiredFiles) {
  const full = join(distDir, rel);
  if (!existsSync(full) || !statSync(full).isFile()) {
    errors.push(`Missing required file: dist/${rel}`);
  }
}

const cnamePath = join(distDir, 'CNAME');
if (existsSync(cnamePath)) {
  const cname = readFileSync(cnamePath, 'utf8').trim();
  if (cname !== 'nicholaswilde.io') {
    errors.push(`Unexpected dist/CNAME value: "${cname}" (expected "nicholaswilde.io")`);
  }
}

const skillsPath = join(process.cwd(), 'src/data/skills.json');
if (!existsSync(skillsPath)) {
  errors.push('Missing src/data/skills.json');
} else {
  try {
    const skills = JSON.parse(readFileSync(skillsPath, 'utf8'));
    if (!Array.isArray(skills) || skills.length === 0) {
      errors.push('src/data/skills.json must be a non-empty array of skill groups');
    } else {
      for (const group of skills) {
        if (!group?.name || !Array.isArray(group.items) || group.items.length === 0) {
          errors.push(`Invalid or empty skill group in src/data/skills.json: ${JSON.stringify(group?.name)}`);
          continue;
        }
        for (const item of group.items) {
          if (!item?.name || !item?.summary) {
            errors.push(`Skill missing name or summary in group "${group.name}"`);
          }
        }
      }
    }
  } catch (err) {
    errors.push(`Invalid JSON in src/data/skills.json: ${err instanceof Error ? err.message : String(err)}`);
  }
}

if (!existsSync(join(process.cwd(), 'bun.lock'))) {
  errors.push('Missing bun.lock');
}

for (const lockfile of ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']) {
  if (existsSync(join(process.cwd(), lockfile))) {
    errors.push(`Forbidden lockfile present: ${lockfile}`);
  }
}

function collectHtml(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectHtml(full));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const htmlFiles = existsSync(distDir) ? collectHtml(distDir) : [];
const attrRe = /(?:href|src)="(\/[^"#?]*)/g;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(attrRe)) {
    const urlPath = match[1];
    if (urlPath.startsWith('//')) continue;
    const stripped = urlPath.replace(/^\/+/, '');
    const asFile = join(distDir, stripped);
    const asIndex = join(distDir, stripped, 'index.html');
    const ok =
      (existsSync(asFile) && statSync(asFile).isFile()) ||
      (existsSync(asIndex) && statSync(asIndex).isFile());
    if (!ok) {
      errors.push(`Broken internal reference in dist/${relative(distDir, file)}: ${urlPath}`);
    }
  }
}

const astroAssetsDir = join(distDir, '_astro');
if (existsSync(astroAssetsDir)) {
  for (const entry of readdirSync(astroAssetsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.css')) continue;
    const css = readFileSync(join(astroAssetsDir, entry.name), 'utf8');
    if (css.includes('.text-base{color:')) {
      errors.push(
        `Tailwind token collision in dist/_astro/${entry.name}: .text-base sets color (rename --color-base to --color-canvas).`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`verify-dist failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `verify-dist passed: ${htmlFiles.length} HTML files, ${requiredFiles.length} required files, bun.lock OK, 0 broken internal links/assets.`,
);
