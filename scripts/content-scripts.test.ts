import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PROJECT_SCRIPT = join(import.meta.dir, 'add-project.ts');
const SKILL_SCRIPT = join(import.meta.dir, 'add-skill.ts');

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
  let publicDir: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'nw-proj-'));
    projectsDir = join(tmp, 'projects');
    publicDir = join(tmp, 'public');
    mkdirSync(projectsDir, { recursive: true });
    mkdirSync(join(publicDir, 'images'), { recursive: true });
    writeFileSync(join(publicDir, 'images', 'demo.png'), 'png');
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test('creates project markdown with inferred shelf and validates duplicate/update/remove', () => {
    const add = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--public-dir',
      publicDir,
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
      '/images/demo.png',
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
    expect(content).toContain('image: "/images/demo.png"');
    expect(content).toContain('stars: 12');
    expect(content).toContain('featured: true');
    expect(content).toContain('featuredOrder: 7');

    // Reject duplicate without --update
    const dup = runScript(PROJECT_SCRIPT, [
      '--dir',
      projectsDir,
      '--public-dir',
      publicDir,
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
      '--public-dir',
      publicDir,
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
      '--public-dir',
      publicDir,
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
      '--public-dir',
      publicDir,
      '--title',
      'Bad Img',
      '--summary',
      'Missing image.',
      '--category',
      'rust-cli',
      '--image',
      '/images/missing.png',
    ]);
    expect(badImg.exitCode).toBe(1);
    expect(badImg.stderr).toContain('Image file not found');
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
