---
name: add-skill
description: Add, update, or remove a skill in src/data/skills.json for the Astro portfolio. Trigger: /add-skill, "add skill", "update skill", "add portfolio skill", "new skill".
---

## 1.0 SYSTEM DIRECTIVE
Manage grouped skills displayed on `/about` in Nicholas Wilde's Astro + Bun portfolio (`src/data/skills.json`). Always prefer the Bun CLI script or Taskfile task to keep JSON valid and groups consistent.

## 2.0 DATA SCHEMA (`src/data/skills.json`)
Array of skill groups:

```json
[
  {
    "name": "Code & DevOps",
    "items": [
      {
        "name": "Git",
        "url": "https://git-scm.com/",
        "summary": "Collaborative branching strategies, rebasing, and GitHub Actions CI/CD."
      }
    ]
  }
]
```

Canonical groups:
- `Engineering & CAD`
- `Code & DevOps`
- `Hardware & Homelab`
- `Shop & Kitchen`

## 3.0 AUTOMATED ADD / UPDATE / REMOVE

### Taskfile (recommended)
```bash
task add-skill -- --name="Rust" --group="Code & DevOps" --summary="Single-binary CLIs and MCP servers." --url="https://www.rust-lang.org/"
```

### Bun direct
```bash
bun run add-skill -- --help
bun run add-skill -- --name="Rust" --summary="Updated summary." --update
bun run add-skill -- --name="Rust" --group="Hardware & Homelab" --update
bun run add-skill -- --name="Rust" --remove
```

### Supported flags
- `--name`: Skill display name (required).
- `--group`: Target group name (matched case-insensitively; required for add, optional for `--update` to move groups).
- `--summary`: Short experience summary (required for add; optional for `--update`).
- `--url`: Official link (pass `--url=""` with `--update` to clear).
- `--new-group`: Explicitly allow creating a new group if `--group` does not exist.
- `--update`: Modify an existing skill matched case-insensitively by `--name`.
- `--remove`: Remove an existing skill matched case-insensitively by `--name`.
- `--dry-run`: Preview resulting JSON without writing.

## 4.0 VERIFICATION
Run the full local CI gate after any skill change:
```bash
task ci
```
(`bun run test`, `bun run check`, `bun run build`, `bun run verify`.)

## 5.0 COMMIT CONVENTIONS
When closing a linked GitHub issue:
```bash
rtk git commit -m "feat(skills): add <skill-name>

Fixes #<number>"
```
