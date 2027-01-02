import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

interface SkillItem {
  name: string;
  summary: string;
  url?: string;
}

interface SkillGroup {
  name: string;
  items: SkillItem[];
}

const HELP = `Usage: bun scripts/add-skill.ts [options]

Add, update, or remove a skill in src/data/skills.json.

Options:
  --name <str>       Skill display name (required)
  --group <str>      Group name (required for add; optional for --update/--remove)
  --summary <str>    Brief experience summary (required for add; optional for --update)
  --url <url>        Official URL (pass "" with --update to clear)
  --new-group        Allow creating a new skill group if --group does not exist
  --update           Update an existing skill matched case-insensitively by --name
  --remove           Remove an existing skill matched case-insensitively by --name
  --dry-run          Print changes without writing to disk
  --file <path>      Skills JSON file (default: src/data/skills.json)
  --help             Show this help message
`;

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

let values: ReturnType<typeof parseArgs>['values'];
try {
  ({ values } = parseArgs({
    options: {
      name: { type: 'string' },
      group: { type: 'string' },
      summary: { type: 'string' },
      url: { type: 'string' },
      'new-group': { type: 'boolean', default: false },
      update: { type: 'boolean', default: false },
      remove: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      file: { type: 'string', default: 'src/data/skills.json' },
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

const name = values.name as string | undefined;
if (!name) {
  fail('--name is required.');
}

const filePath = values.file as string;
if (!existsSync(filePath)) {
  fail(`Skills file not found: ${filePath}`);
}

let groups: SkillGroup[];
try {
  const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  if (!Array.isArray(parsed)) {
    fail(`${filePath} must contain a JSON array of skill groups.`);
  }
  groups = parsed as SkillGroup[];
} catch (error) {
  fail(`Failed to parse ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
}

const findSkill = (targetName: string): { groupIdx: number; itemIdx: number } | null => {
  const needle = targetName.toLowerCase();
  for (let g = 0; g < groups.length; g++) {
    const items = groups[g].items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].name.toLowerCase() === needle) {
        return { groupIdx: g, itemIdx: i };
      }
    }
  }
  return null;
};

const findGroupIndex = (targetGroup: string): number => {
  const needle = targetGroup.toLowerCase();
  return groups.findIndex((group) => group.name.toLowerCase() === needle);
};

const groupArg = values.group as string | undefined;
const summaryArg = values.summary as string | undefined;
const urlArg = values.url as string | undefined;
const allowNewGroup = Boolean(values['new-group']);
const isUpdate = Boolean(values.update);
const isRemove = Boolean(values.remove);
const dryRun = Boolean(values['dry-run']);

const existing = findSkill(name);

const save = (message: string) => {
  const output = `${JSON.stringify(groups, null, 2)}\n`;
  if (dryRun) {
    console.log(`[dry-run] ${message}`);
    console.log(output);
    return;
  }
  writeFileSync(filePath, output, 'utf8');
  console.log(message);
};

if (isRemove) {
  if (!existing) {
    fail(`Skill "${name}" not found in ${filePath}.`);
  }
  const removedGroup = groups[existing.groupIdx].name;
  groups[existing.groupIdx].items.splice(existing.itemIdx, 1);
  save(`Removed skill "${name}" from "${removedGroup}" in ${filePath}`);
  process.exit(0);
}

const resolveTargetGroup = (groupName: string): number => {
  const idx = findGroupIndex(groupName);
  if (idx !== -1) return idx;
  if (!allowNewGroup) {
    const valid = groups.map((g) => g.name).join(', ');
    fail(`Unknown group "${groupName}". Valid groups: ${valid}. Pass --new-group to create it.`);
  }
  groups.push({ name: groupName, items: [] });
  return groups.length - 1;
};

if (isUpdate) {
  if (!existing) {
    fail(`Skill "${name}" not found in ${filePath}. Omit --update to add it.`);
  }
  const currentItem = groups[existing.groupIdx].items[existing.itemIdx];
  const updatedItem: SkillItem = {
    name,
    summary: summaryArg ?? currentItem.summary,
  };
  if (urlArg === undefined) {
    if (currentItem.url) updatedItem.url = currentItem.url;
  } else if (urlArg.trim() !== '') {
    updatedItem.url = urlArg.trim();
  }

  let targetGroupIdx = existing.groupIdx;
  if (groupArg) {
    targetGroupIdx = resolveTargetGroup(groupArg);
  }

  if (targetGroupIdx === existing.groupIdx) {
    groups[existing.groupIdx].items[existing.itemIdx] = updatedItem;
  } else {
    groups[existing.groupIdx].items.splice(existing.itemIdx, 1);
    groups[targetGroupIdx].items.push(updatedItem);
  }
  save(`Updated skill "${name}" in "${groups[targetGroupIdx].name}" (${filePath})`);
  process.exit(0);
}

if (existing) {
  fail(
    `Skill "${name}" already exists in "${groups[existing.groupIdx].name}". Pass --update to modify it.`,
  );
}

if (!groupArg) {
  const valid = groups.map((g) => g.name).join(', ');
  fail(`--group is required when adding a skill. Valid groups: ${valid}`);
}

if (!summaryArg) {
  fail('--summary is required when adding a skill.');
}

const targetGroupIdx = resolveTargetGroup(groupArg);
const newItem: SkillItem = { name, summary: summaryArg };
if (urlArg && urlArg.trim() !== '') {
  newItem.url = urlArg.trim();
}
groups[targetGroupIdx].items.push(newItem);
save(`Added skill "${name}" to "${groups[targetGroupIdx].name}" (${filePath})`);
