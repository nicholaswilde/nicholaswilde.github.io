---
name: add-project
description: Add, update, or remove a project in src/content/projects/ for the Astro portfolio. Trigger: /add-project, "add project", "update project", "add portfolio project", "new project".
---

## 1.0 SYSTEM DIRECTIVE
Manage projects in Nicholas Wilde's Astro + Bun portfolio (`src/content/projects/<slug>.md`). Always prefer the Bun CLI script or Taskfile task so frontmatter, shelves, categories, and image paths stay valid.

## 2.0 CONTENT SCHEMA (`src/content/projects/<slug>.md`)
Validated by `src/content.config.ts`:

- `title` (string, required): Display name.
- `summary` (string, required): 1-2 sentence summary.
- `year` (string, required): Year string (e.g. `"2026"`).
- `category` (enum, required): `rust-cli`, `esp32-cyd`, `mcp`, `homelab`, `data-science`, `woodworking`, `notes-docs`.
- `shelves` (string[]): Shelf IDs (`rust-cli`, `esp32-cyd`, `homelab-mcp`, `woodworking-kitchen`). Auto-inferred from `category` when omitted.
- `tags` (string[]): Free-form tags.
- `role` (string, default `"Owner"`).
- `repo` (string, optional): GitHub repository URL.
- `url` (string, optional): Live demo or docs URL.
- `flashUrl` (string, optional): ESP32 Web Flasher URL.
- `albumUrl` (string, optional): External photo album URL (e.g. woodworking builds).
- `image` (asset path, optional): Relative asset path under `src/assets/` (e.g. `../../assets/photos/example.jpg` or `../../assets/images/logo.png`).
- `stars` (number, optional): Fallback GitHub star count when offline/rate-limited.
- `featured` (boolean, default `false`): Show on home page featured grid.
- `featuredOrder` (number, optional): Sort order on home page featured grid.

## 3.0 AUTOMATED ADD / UPDATE / REMOVE

### Taskfile (recommended)
```bash
task add-project -- --title="Project Name" --summary="Brief summary." --category=rust-cli --tags="rust,cli" --repo="https://github.com/nicholaswilde/project-name"
```

### Bun direct
```bash
bun run add-project -- --help
bun run add-project -- --title="Project Name" --summary="Updated summary." --category=mcp --update
bun run add-project -- --slug=project-name --remove
```

### Supported flags
- `--title`, `--name`: Display title (alias `--name`).
- `--summary`: Short description (required for add/update).
- `--category`: Required for add/update (`rust-cli`, `esp32-cyd`, `mcp`, `homelab`, `data-science`, `woodworking`, `notes-docs`).
- `--year`: Year string (defaults to current year).
- `--shelves`: Comma-separated shelf IDs (auto-inferred if omitted).
- `--tags`: Comma-separated tags.
- `--repo`, `--url`, `--flash-url`, `--album-url`: Links.
- `--image`: Path starting with `../../assets/` — script verifies file exists under `src/assets/`.
- `--role`: Default `"Owner"`.
- `--stars`, `--featured`, `--featured-order`: Star fallback and home page spotlight flags.
- `--slug`: Override generated filename slug.
- `--body`: Custom Markdown body text.
- `--update`: Allow overwriting an existing project file.
- `--remove`: Delete `src/content/projects/<slug>.md`.
- `--dry-run`: Preview generated file without writing or deleting.

## 4.0 VERIFICATION
Run the full local CI gate after any project change:
```bash
task ci
```
(`bun run test`, `bun run check`, `bun run build`, `bun run verify`.)

## 5.0 COMMIT CONVENTIONS
When closing a linked GitHub issue:
```bash
rtk git commit -m "feat(projects): add <project-name>

Fixes #<number>"
```
