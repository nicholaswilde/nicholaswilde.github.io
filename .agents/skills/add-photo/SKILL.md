---
name: add-photo
description: Add, update, remove, or batch-import Google Photos .zip albums into src/assets/photos/ and src/content/photos/. Trigger: /add-photo, "add photo", "update photo", "add woodworking photo", "add gallery photo", "import google photos", "google photos zip", "import photo zip".
---

## 1.0 SYSTEM DIRECTIVE
Manage photos in Nicholas Wilde's Astro + Bun portfolio (`src/assets/photos/` + `src/content/photos/<slug>.md`).

`scripts/add-photo.ts` automatically uses `sharp` to rotate (EXIF orientation), resize (max `1600px` inside), convert to **WebP** (`quality: 82`), and **strip EXIF/GPS metadata** before files even hit Git.

## 2.0 CONTENT SCHEMA (`src/content/photos/<slug>.md`)
Validated by `src/content.config.ts` using Astro's `image()` helper:

- `title` (string, required): Display title.
- `caption` (string, required): Short caption shown on `/photos` and project build galleries.
- `image` (asset path, required): Relative path to `src/assets/photos/<file>` (e.g. `"../../assets/photos/shaker-end-table-01.webp"`).
- `date` (string, required): Year or date label (e.g. `"2020"`).
- `category` (enum, required): `woodworking` | `hardware`.
- `projectSlug` (string, optional): Links photo to `/projects/<slug>`. Multiple photos with the same `projectSlug` automatically render an inline **Build Photos** gallery on that project page, while the home `PhotoStrip` shows one lead thumbnail per project.
- `albumUrl` (string, optional): External Google Photos / Instagram album URL.
- `order` (number, default `99`, zip default `10`): Sort order on `/photos` and home `PhotoStrip`.

## 3.0 GOOGLE PHOTOS `.ZIP` BATCH IMPORT (RECOMMENDED FOR ALBUMS)

Download an album `.zip` from Google Photos (or Takeout) and import all images for a project in one command:

```bash
task add-photo -- --zip=~/Downloads/ShakerEndTable.zip --title="Shaker End Table" --category=woodworking --project=shaker-end-table --album-url="https://photos.app.goo.gl/LJHS58xKZ7is7tcV8" --replace-project-photos --set-hero --hero-index=1
```

Behavior:
- Extracts into a temp directory (`unzip`) and always cleans it up.
- Recursively imports `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif` (natural sort); ignores `__MACOSX`, dotfiles, `.json`, and video files.
- Reads Google Takeout sidecar JSON (`<img.json>` or `<img.supplemental-metadata.json>`) for `description` (caption) and `photoTakenTime.timestamp` (year), falling back to `--caption`, `--date`, filename `YYYYMMDD` year, or current year.
- Converts each image to `<baseSlug>-01.webp`, `<baseSlug>-02.webp`, … and strips EXIF/GPS metadata.
- `--replace-project-photos` deletes old placeholder entries for `--project` and removes their asset files only if unreferenced elsewhere (preserving shared assets like `plane.jpg` used by other builds).
- `--set-hero --hero-index=N` sets the linked project's `image:` frontmatter to the Nth imported image (1-based).
- When no Takeout sidecar `description` exists, inspect each imported `.webp` image with `read_file` and update its `title` and `caption` in `src/content/photos/<slug>.md` to describe what is actually shown.

Preview first with `--dry-run`:
```bash
task add-photo -- --zip=~/Downloads/Workbench.zip --title="English Workbench" --category=woodworking --project=workbench --replace-project-photos --set-hero --dry-run
```

## 4.0 SINGLE PHOTO ADD / UPDATE / REMOVE

```bash
task add-photo -- --src=~/Downloads/table.jpg --title="Shaker End Table" --caption="Cherry Shaker end table with tapered legs." --category=woodworking --date=2020 --project=shaker-end-table --order=1 --set-hero --update
bun run add-photo -- --slug=shaker-end-table-01 --remove
bun run add-photo -- --help
```

### Supported flags
- `--src <path>`: Single source image (mutually exclusive with `--zip`).
- `--zip <path>`: Google Photos `.zip` album containing multiple images.
- `--title <str>`: Photo or album title (required for add/update/zip).
- `--caption <str>`: Caption (required for `--src`; fallback for `--zip` when no Takeout sidecar `description` exists).
- `--category <str>`: `woodworking` or `hardware`.
- `--date <str>`: Year or date override.
- `--project <slug>`: Linked project slug (must exist in `src/content/projects/`).
- `--album-url <url>`: External album link.
- `--order <int>`: Sort order (default `99`, zip start `10`).
- `--set-hero`: Update linked project's `image:` frontmatter.
- `--hero-index <int>`: 1-based image from `--zip` to use as hero (default `1`).
- `--replace-project-photos`: Remove old entries for `--project` before importing zip (preserves shared assets).
- `--max-width <int>`: Max resize dimension px (default `1600`).
- `--quality <int>`: WebP quality `1..100` (default `82`).
- `--limit <int>`: Cap number of images imported from `--zip`.
- `--no-optimize`: Copy original image files without resize/WebP conversion.
- `--slug <str>`: Override filename/base slug.
- `--update`: Overwrite existing entries/assets.
- `--remove`: Delete photo entry (and asset if unreferenced elsewhere).
- `--dry-run`: Preview actions without writing or deleting files.

## 5.0 VERIFICATION
Run the full local CI gate after any photo change:
```bash
task ci
```
(`bun run test`, `bun run check`, `bun run build`, `bun run verify`.)

## 6.0 COMMIT CONVENTIONS
```bash
rtk git commit -m "feat(photos): add <photo-or-project-title>"
```
