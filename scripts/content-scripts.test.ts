import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const PROJECT_SCRIPT = join(import.meta.dir, 'add-project.ts');
const SKILL_SCRIPT = join(import.meta.dir, 'add-skill.ts');
const PHOTO_SCRIPT = join(import.meta.dir, 'add-photo.ts');

function runScript(script: string, args: string[]) {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    exitCode: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

describe('add-project.ts', () => {
  let tmp: string;
  let projectsDir: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'nw-proj-'));
    projectsDir = join(tmp, 'src/content/projects');
    const assetsImagesDir = join(tmp, 'src/assets/images');
    mkdirSync(projectsDir, { recursive: true });
    mkdirSync(assetsImagesDir, { recursive: true });
    writeFileSync(join(assetsImagesDir, 'demo.png'), 'png');
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test('creates project markdown with inferred shelf and validates duplicate/update/remove', () => {
    const add = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--title',
      'Demo Tool',
      '--summary',
      'A fast CLI tool.',
      '--category',
      'rust-cli',
      '--tags',
      'rust,cli',
      '--repo',
      'https://github.com/nicholaswilde/demo-tool',
      '--image',
      '../../assets/images/demo.png',
      '--stars',
      '12',
      '--featured',
      '--featured-order',
      '7',
    ]);
    expect(add.exitCode).toBe(0);

    const filePath = join(projectsDir, 'demo-tool.md');
    expect(existsSync(filePath)).toBe(true);
    const content = readFileSync(filePath, 'utf8');
    expect(content).toContain('title: "Demo Tool"');
    expect(content).toContain('shelves: ["rust-cli"]');
    expect(content).toContain('tags: ["rust","cli"]');
    expect(content).toContain('image: "../../assets/images/demo.png"');
    expect(content).toContain('stars: 12');
    expect(content).toContain('featured: true');
    expect(content).toContain('featuredOrder: 7');

    // Reject duplicate without --update
    const dup = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--title',
      'Demo Tool',
      '--summary',
      'Updated summary.',
      '--category',
      'rust-cli',
    ]);
    expect(dup.exitCode).toBe(1);
    expect(dup.stderr).toContain('--update');

    // Overwrite with --update
    const upd = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--title',
      'Demo Tool',
      '--summary',
      'Updated summary.',
      '--category',
      'mcp',
      '--update',
    ]);
    expect(upd.exitCode).toBe(0);
    const updated = readFileSync(filePath, 'utf8');
    expect(updated).toContain('summary: "Updated summary."');
    expect(updated).toContain('shelves: ["homelab-mcp"]');

    // Remove by slug
    const rem = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--slug',
      'demo-tool',
      '--remove',
    ]);
    expect(rem.exitCode).toBe(0);
    expect(existsSync(filePath)).toBe(false);
  });

  test('rejects invalid category and missing image', () => {
    const badCat = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--title',
      'Bad Cat',
      '--summary',
      'Invalid category.',
      '--category',
      'invalid-cat',
    ]);
    expect(badCat.exitCode).toBe(1);
    expect(badCat.stderr).toContain('must be one of');

    const badImg = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--title',
      'Bad Img',
      '--summary',
      'Missing image.',
      '--category',
      'rust-cli',
      '--image',
      '../../assets/images/missing.png',
    ]);
    expect(badImg.exitCode).toBe(1);
    expect(badImg.stderr).toContain('Asset image file not found');
  });
});

describe('add-skill.ts', () => {
  let tmp: string;
  let skillsFile: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'nw-skill-'));
    skillsFile = join(tmp, 'skills.json');
    writeFileSync(
      skillsFile,
      JSON.stringify(
        [
          {
            name: 'Code & DevOps',
            items: [{ name: 'Git', summary: 'Version control.', url: 'https://git-scm.com/' }],
          },
          {
            name: 'Shop & Kitchen',
            items: [{ name: 'Baking', summary: 'Sourdough.' }],
          },
        ],
        null,
        2,
      ),
      'utf8',
    );
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test('adds, rejects duplicate, updates (including moving groups), and removes skill', () => {
    const add = runScript(SKILL_SCRIPT, [
      '--file',
      skillsFile,
      '--name',
      'Rust',
      '--group',
      'code & devops',
      '--summary',
      'Single-binary CLIs and MCP servers.',
      '--url',
      'https://www.rust-lang.org/',
    ]);
    expect(add.exitCode).toBe(0);

    const dup = runScript(SKILL_SCRIPT, [
      '--file',
      skillsFile,
      '--name',
      'rust',
      '--group',
      'Code & DevOps',
      '--summary',
      'Duplicate.',
    ]);
    expect(dup.exitCode).toBe(1);
    expect(dup.stderr).toContain('--update');

    const upd = runScript(SKILL_SCRIPT, [
      '--file',
      skillsFile,
      '--name',
      'Rust',
      '--group',
      'Shop & Kitchen',
      '--summary',
      'Updated summary.',
      '--url',
      '',
      '--update',
    ]);
    expect(upd.exitCode).toBe(0);

    const data = JSON.parse(readFileSync(skillsFile, 'utf8'));
    expect(data[0].items.find((i: { name: string }) => i.name === 'Rust')).toBeUndefined();
    const moved = data[1].items.find((i: { name: string }) => i.name === 'Rust');
    expect(moved).toEqual({ name: 'Rust', summary: 'Updated summary.' });

    const rem = runScript(SKILL_SCRIPT, ['--file', skillsFile, '--name', 'rust', '--remove']);
    expect(rem.exitCode).toBe(0);
    const after = JSON.parse(readFileSync(skillsFile, 'utf8'));
    expect(after[1].items.find((i: { name: string }) => i.name === 'Rust')).toBeUndefined();
  });

  test('rejects unknown group without --new-group and creates it with --new-group', () => {
    const failRes = runScript(SKILL_SCRIPT, [
      '--file',
      skillsFile,
      '--name',
      'PCB Design',
      '--group',
      'Electronics',
      '--summary',
      'tscircuit boards.',
    ]);
    expect(failRes.exitCode).toBe(1);
    expect(failRes.stderr).toContain('--new-group');

    const okRes = runScript(SKILL_SCRIPT, [
      '--file',
      skillsFile,
      '--name',
      'PCB Design',
      '--group',
      'Electronics',
      '--summary',
      'tscircuit boards.',
      '--new-group',
    ]);
    expect(okRes.exitCode).toBe(0);
    const data = JSON.parse(readFileSync(skillsFile, 'utf8'));
    expect(data[2].name).toBe('Electronics');
    expect(data[2].items[0].name).toBe('PCB Design');
  });
});

describe('add-photo.ts', () => {
  let tmp: string;
  let photosDir: string;
  let assetsDir: string;
  let projectsDir: string;
  let srcImg: string;
  let srcImg2: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'nw-photo-'));
    photosDir = join(tmp, 'src/content/photos');
    assetsDir = join(tmp, 'src/assets/photos');
    projectsDir = join(tmp, 'src/content/projects');
    mkdirSync(photosDir, { recursive: true });
    mkdirSync(assetsDir, { recursive: true });
    mkdirSync(projectsDir, { recursive: true });
    srcImg = join(tmp, 'table.jpg');
    srcImg2 = join(tmp, 'joinery.webp');
    writeFileSync(srcImg, 'fake-jpg');
    writeFileSync(srcImg2, 'fake-webp');
    writeFileSync(
      join(projectsDir, 'shaker-end-table.md'),
      '---\ntitle: "Shaker End Table"\nsummary: "Cherry table."\nyear: "2020"\ncategory: "woodworking"\n---\n\nBuild notes.\n',
      'utf8',
    );
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test('copies/optimizes asset to WebP, sets hero image, rejects duplicate, updates, and cleans up unreferenced asset', async () => {
    const jpgBuf = await sharp({
      create: { width: 160, height: 120, channels: 3, background: { r: 137, g: 180, b: 250 } },
    })
      .jpeg()
      .toBuffer();
    const webpBuf = await sharp({
      create: { width: 160, height: 120, channels: 3, background: { r: 203, g: 166, b: 247 } },
    })
      .webp()
      .toBuffer();
    writeFileSync(srcImg, jpgBuf);
    writeFileSync(srcImg2, webpBuf);

    const add = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--src',
      srcImg,
      '--title',
      'Shaker End Table',
      '--caption',
      'Finished table.',
      '--category',
      'woodworking',
      '--date',
      '2020',
      '--project',
      'shaker-end-table',
      '--order',
      '1',
      '--set-hero',
    ]);
    expect(add.exitCode).toBe(0);
    const createdAsset = join(assetsDir, 'shaker-end-table.webp');
    expect(existsSync(createdAsset)).toBe(true);
    const meta = await sharp(createdAsset).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.exif).toBeUndefined();
    const projectMd = readFileSync(join(projectsDir, 'shaker-end-table.md'), 'utf8');
    expect(projectMd).toContain('image: "../../assets/photos/shaker-end-table.webp"');

    // Duplicate without --update fails
    const dup = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--src',
      srcImg,
      '--title',
      'Shaker End Table',
      '--caption',
      'Dup.',
      '--category',
      'woodworking',
    ]);
    expect(dup.exitCode).toBe(1);
    expect(dup.stderr).toContain('--update');

    // Update metadata without --src preserves existing image
    const upd = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--title',
      'Shaker End Table',
      '--caption',
      'Updated caption.',
      '--category',
      'woodworking',
      '--project',
      'shaker-end-table',
      '--update',
    ]);
    expect(upd.exitCode).toBe(0);
    const entry = readFileSync(join(photosDir, 'shaker-end-table.md'), 'utf8');
    expect(entry).toContain('caption: "Updated caption."');
    expect(entry).toContain('image: "../../assets/photos/shaker-end-table.webp"');

    // Removing photo while project still references hero keeps asset file
    const remShared = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--slug',
      'shaker-end-table',
      '--remove',
    ]);
    expect(remShared.exitCode).toBe(0);
    expect(existsSync(join(photosDir, 'shaker-end-table.md'))).toBe(false);
    expect(existsSync(createdAsset)).toBe(true);

    // Add unshared gallery shot then remove it -> asset deleted too
    const addExtra = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--src',
      srcImg2,
      '--title',
      'Table Joinery',
      '--caption',
      'Apron tenon.',
      '--category',
      'woodworking',
      '--project',
      'shaker-end-table',
    ]);
    expect(addExtra.exitCode).toBe(0);
    expect(existsSync(join(assetsDir, 'table-joinery.webp'))).toBe(true);

    const remExtra = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--slug',
      'table-joinery',
      '--remove',
    ]);
    expect(remExtra.exitCode).toBe(0);
    expect(existsSync(join(assetsDir, 'table-joinery.webp'))).toBe(false);
  });

  test('imports Google Photos zip, resizes, strips EXIF, reads sidecar, and replaces project photos safely', async () => {
    const albumRoot = join(tmp, 'album-src');
    const nested = join(albumRoot, 'Shaker End Table');
    const macosx = join(albumRoot, '__MACOSX');
    mkdirSync(nested, { recursive: true });
    mkdirSync(macosx, { recursive: true });

    const wideJpg = await sharp({
      create: { width: 240, height: 120, channels: 3, background: { r: 137, g: 180, b: 250 } },
    })
      .jpeg()
      .toBuffer();
    const img2 = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 148, g: 226, b: 213 } },
    })
      .jpeg()
      .toBuffer();
    const img3 = await sharp({
      create: { width: 90, height: 90, channels: 3, background: { r: 203, g: 166, b: 247 } },
    })
      .jpeg()
      .toBuffer();

    writeFileSync(join(nested, 'PXL_20200615_01.jpg'), wideJpg);
    writeFileSync(
      join(nested, 'PXL_20200615_01.jpg.json'),
      JSON.stringify({
        description: 'Dry-fit cherry apron joinery.',
        photoTakenTime: { timestamp: '1592222400' }, // 2020-06-15 UTC
      }),
    );
    writeFileSync(join(nested, 'PXL_20210110_02.jpg'), img2);
    writeFileSync(join(nested, 'PXL_20210110_03.jpg'), img3);
    writeFileSync(join(nested, 'clip.mp4'), 'not-an-image');
    writeFileSync(join(macosx, '._junk.jpg'), 'junk');

    const zipPath = join(tmp, 'shaker.zip');
    const zipProc = Bun.spawnSync(['zip', '-qr', zipPath, '.'], { cwd: albumRoot });
    expect(zipProc.exitCode).toBe(0);

    // Seed shared asset (referenced by another project) + unshared asset
    writeFileSync(join(assetsDir, 'plane.jpg'), 'shared-plane');
    writeFileSync(join(assetsDir, 'old-shot.webp'), 'old-unshared');
    writeFileSync(
      join(projectsDir, 'workbench.md'),
      '---\ntitle: "Workbench"\nsummary: "Bench."\nyear: "2019"\ncategory: "woodworking"\nimage: "../../assets/photos/plane.jpg"\n---\n',
      'utf8',
    );
    writeFileSync(
      join(photosDir, 'shaker-old-1.md'),
      '---\ntitle: "Old 1"\ncaption: "Placeholder."\nimage: "../../assets/photos/plane.jpg"\ndate: "2020"\ncategory: "woodworking"\nprojectSlug: "shaker-end-table"\norder: 1\n---\n',
      'utf8',
    );
    writeFileSync(
      join(photosDir, 'shaker-old-2.md'),
      '---\ntitle: "Old 2"\ncaption: "Remove me."\nimage: "../../assets/photos/old-shot.webp"\ndate: "2020"\ncategory: "woodworking"\nprojectSlug: "shaker-end-table"\norder: 2\n---\n',
      'utf8',
    );

    const res = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--zip',
      zipPath,
      '--title',
      'Shaker End Table',
      '--category',
      'woodworking',
      '--project',
      'shaker-end-table',
      '--replace-project-photos',
      '--set-hero',
      '--hero-index',
      '2',
      '--max-width',
      '120',
    ]);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('Skipped 2 non-image file(s)');

    // 3 new entries & optimized WebP assets created
    for (const n of ['01', '02', '03']) {
      expect(existsSync(join(photosDir, `shaker-end-table-${n}.md`))).toBe(true);
      expect(existsSync(join(assetsDir, `shaker-end-table-${n}.webp`))).toBe(true);
    }

    // Resized width === 120 & EXIF stripped
    const meta1 = await sharp(join(assetsDir, 'shaker-end-table-01.webp')).metadata();
    expect(meta1.format).toBe('webp');
    expect(meta1.width).toBe(120);
    expect(meta1.exif).toBeUndefined();

    // Sidecar caption & timestamp year applied to photo 1; filename year on photo 2
    const md1 = readFileSync(join(photosDir, 'shaker-end-table-01.md'), 'utf8');
    expect(md1).toContain('caption: "Dry-fit cherry apron joinery."');
    expect(md1).toContain('date: "2020"');
    const md2 = readFileSync(join(photosDir, 'shaker-end-table-02.md'), 'utf8');
    expect(md2).toContain('date: "2021"');

    // Hero set to #2
    const projMd = readFileSync(join(projectsDir, 'shaker-end-table.md'), 'utf8');
    expect(projMd).toContain('image: "../../assets/photos/shaker-end-table-02.webp"');

    // Old entries removed; shared plane.jpg kept; unshared old-shot.webp deleted
    expect(existsSync(join(photosDir, 'shaker-old-1.md'))).toBe(false);
    expect(existsSync(join(photosDir, 'shaker-old-2.md'))).toBe(false);
    expect(existsSync(join(assetsDir, 'plane.jpg'))).toBe(true);
    expect(existsSync(join(assetsDir, 'old-shot.webp'))).toBe(false);
  });

  test('rejects invalid category and missing source image', () => {
    const badCat = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--src',
      srcImg,
      '--title',
      'Bad',
      '--caption',
      'Bad.',
      '--category',
      'pets',
    ]);
    expect(badCat.exitCode).toBe(1);
    expect(badCat.stderr).toContain('must be one of');

    const missingSrc = runScript(PHOTO_SCRIPT, [
      '--photos-dir',
      photosDir,
      '--assets-dir',
      assetsDir,
      '--projects-dir',
      projectsDir,
      '--src',
      join(tmp, 'nope.jpg'),
      '--title',
      'Missing',
      '--caption',
      'Missing.',
      '--category',
      'woodworking',
    ]);
    expect(missingSrc.exitCode).toBe(1);
    expect(missingSrc.stderr).toContain('Source image not found');
  });
});
