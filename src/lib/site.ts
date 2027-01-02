import skillsData from '../data/skills.json';

export const SITE = {
  title: 'nicholaswilde.io',
  author: 'Nicholas Wilde',
  nickname: 'Nick',
  url: 'https://nicholaswilde.io',
  description:
    'Mechanical engineer, open-source creator, traditional woodworker, and sourdough baker. Workshop & digital garden of Nicholas Wilde.',
  tagline:
    "I'm Nick, mechanical engineer and open-source creator. Welcome to my workshop & digital garden.",
  email: 'hello@nicholaswilde.io',
  emailHref: 'mailto:hello@nicholaswilde.io',
  avatar: '/images/avatar.jpg',
  resumeUrl: 'https://nicholaswilde.io/resume.pdf',
  teamMachinesUrl: 'https://www.youtube.com/watch?v=sQtfPHXm0DA',
  githubUrl: 'https://github.com/nicholaswilde',
  webFlasherUrl: 'https://nicholaswilde.io/esp32-web-flasher/',
  sourceUrl: 'https://github.com/nicholaswilde/nicholaswilde.github.io',
  notesExternalUrl: 'https://nicholaswilde.io/notes/',
  cheatsheetsUrl: 'https://nicholaswilde.io/cheatsheets/',
  copyright: '© 2021-2027 Nicholas Wilde',
};

export const NAV_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Shelves', href: '/#shelves' },
  { label: 'Projects', href: '/projects' },
  { label: 'Photos', href: '/photos' },
  { label: 'Notes', href: '/notes' },
  { label: 'Uses', href: '/uses' },
  { label: 'About', href: '/about' },
];

export const SIDEBAR_LINKS = [
  { label: 'GitHub', href: SITE.githubUrl, external: true },
  { label: 'Web Flasher', href: SITE.webFlasherUrl, external: true },
  { label: 'Resume', href: SITE.resumeUrl, external: true },
  { label: 'Email', href: SITE.emailHref, external: false },
  { label: 'Source', href: SITE.sourceUrl, external: true },
];

export const SOCIAL_LINKS = [
  { label: 'GitHub', href: 'https://github.com/nicholaswilde' },
  { label: 'Email', href: 'mailto:hello@nicholaswilde.io' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nicholaswilde/' },
  { label: 'X / Twitter', href: 'https://x.com/nicholascwilde' },
  { label: 'Instagram', href: 'https://www.instagram.com/wildewoodworking/' },
  { label: 'Keybase', href: 'https://keybase.io/nicholaswilde' },
  { label: 'GPG Key', href: 'https://github.com/nicholaswilde.gpg' },
  { label: 'ORCID', href: 'https://orcid.org/0000-0003-1671-6022' },
  { label: 'PayPal', href: 'https://www.paypal.com/paypalme/nicholaswilde' },
];

export const TIMELINE_ITEMS = [
  {
    period: '2002–2006',
    title: 'Cal Poly SLO — BSc. Mechanical Engineering',
    detail: 'Studied mechanical engineering in San Luis Obispo — learn by doing.',
  },
  {
    period: '2007–2008',
    title: 'Panasonic Avionics — Mechanical Engineer, MTS-I',
    detail: 'Designed and tested sheet metal enclosures for in-flight entertainment systems.',
  },
  {
    period: '2009–2010',
    title: 'CRANN (Dublin, Ireland) — Technical Officer',
    detail: 'Supported research laboratories by maintaining equipment and managing inventory.',
  },
  {
    period: '2010–2024',
    title: 'Applied Medical — Design Engineer → Manager → Director',
    detail:
      'Progressed from Design Engineer (2010–2011) to Manager (2011–2017) and Director of Automation Design (2017–2024) building custom medical device manufacturing equipment.',
  },
  {
    period: '2024–present',
    title: 'Applied Medical — Senior Director, Automation Design',
    detail:
      'Overseeing advanced automation systems and fully integrated medical device manufacturing lines.',
  },
  {
    period: '2020–present',
    title: 'Homelab, Rust CLIs & ESP32 Hardware',
    detail:
      'Building self-hosted Proxmox & Home Assistant infrastructure, single-binary Rust tools, MCP servers, and Catppuccin-themed CYD firmware.',
  },
  {
    period: 'Ongoing',
    title: 'Traditional Woodworking & Sourdough',
    detail:
      'Hand-tool furniture, shop fixtures, garden beds, Cooklang recipes, and naturally leavened bread.',
  },
];

export interface ShelfMeta {
  id: string;
  title: string;
  description: string;
  examples: string[];
  accent: 'accent' | 'mauve' | 'teal';
}

export const SHELVES: ShelfMeta[] = [
  {
    id: 'rust-cli',
    title: 'Rust & CLI Tools',
    description: 'Fast, single-binary daemons and agent-friendly command-line utilities.',
    examples: ['sysmqttd', 'pvectl', 'relwatch', 'tfa', 'mdfm', 'hbctl', 'enstow'],
    accent: 'accent',
  },
  {
    id: 'esp32-cyd',
    title: 'ESP32 & CYD Firmware',
    description: 'Catppuccin-themed LVGL displays, Web Serial flashers, and edge devices.',
    examples: ['CYD Weather Station', 'CYD Digital Clock', 'esp32-web-flasher', 'sourdough-assistant'],
    accent: 'mauve',
  },
  {
    id: 'homelab-mcp',
    title: 'Homelab & MCP Servers',
    description: 'Self-hosted infrastructure, Home Assistant configs, and Rust MCP servers.',
    examples: ['homelab', 'home-assistant', 'qbittorrent-mcp-rs', 'proxmox-mcp-rs', 'gh-stats'],
    accent: 'teal',
  },
  {
    id: 'woodworking-kitchen',
    title: 'Woodworking & Kitchen',
    description: 'Hand-tool furniture builds, garden projects, and Cooklang recipes.',
    examples: ['Shaker End Table', 'Workbench', 'Herb Planter Box', 'Recipes'],
    accent: 'accent',
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  'rust-cli': 'Rust / CLI',
  'esp32-cyd': 'ESP32 / CYD',
  mcp: 'MCP',
  homelab: 'Homelab',
  'data-science': 'Data Science',
  woodworking: 'Woodworking',
  'notes-docs': 'Notes / Docs',
};

export const ARCHIVE_CATEGORIES = [
  'all',
  'rust-cli',
  'esp32-cyd',
  'mcp',
  'homelab',
  'data-science',
  'woodworking',
  'notes-docs',
] as const;

export interface SkillGroup {
  name: string;
  items: {
    name: string;
    summary: string;
    url?: string;
  }[];
}

export const SKILL_GROUPS: SkillGroup[] = skillsData;

export interface UsesSection {
  title: string;
  description: string;
  items: {
    name: string;
    detail: string;
    href?: string;
  }[];
}

export const USES_SECTIONS: UsesSection[] = [
  {
    title: 'Homelab Stack',
    description: 'Self-hosted compute, automation, and monitoring kept lean and reproducible.',
    items: [
      { name: 'Proxmox VE', detail: 'Hypervisor for LXC containers and VMs, managed via pvectl and proxmox-mcp-rs.' },
      { name: 'Debian Linux', detail: 'Primary OS across homelab nodes, SBCs, and development containers.' },
      { name: 'Docker & Ansible', detail: 'Service deployment and repeatable configuration management.' },
      { name: 'Homebox & Inventory Agent', detail: 'Household/shop inventory tracked with hbctl and inventory-agent.' },
      { name: 'Turing Pi Cluster', detail: 'Raspberry Pi Compute Module cluster experiments and k3s GitOps history.' },
    ],
  },
  {
    title: 'CAD & Engineering',
    description: 'Tools used for mechanical design, custom automation machines, and PCBs.',
    items: [
      { name: 'SOLIDWORKS & PDM', detail: '3D CAD modeling, assemblies, drawings, and revision-controlled vaulting.' },
      { name: 'VBA Macros', detail: 'SOLIDWORKS API scripting and Excel-based engineering automation.' },
      { name: 'tscircuit', detail: 'Code-first, TDD-driven PCB and schematic design for electronics builds.', href: 'https://nicholaswilde.io/tscircuit-boards/' },
    ],
  },
  {
    title: 'Dev & CLI Tools',
    description: 'Fast terminal-first stack focused on single binaries and clean dotfiles.',
    items: [
      { name: 'Rust & Cargo', detail: 'Primary language for CLI utilities (pvectl, tfa, mdfm, relwatch, enstow) and MCP servers.' },
      { name: 'Bun & Astro', detail: 'Fast static site builds and package management for nicholaswilde.io.' },
      { name: 'GNU Stow + sops/age', detail: 'Dotfile and secret management via enstow.' },
      { name: 'GitHub Actions', detail: 'Automated linting, cross-compilation, releases, and GitHub Pages deployments.' },
      { name: 'Catppuccin Mocha / Latte', detail: 'Consistent theme across terminals, editors, dashboards, and CYD displays.' },
    ],
  },
  {
    title: 'Smart Home & ESP32',
    description: 'Local-first sensors, MQTT telemetry, and desktop micro-displays.',
    items: [
      { name: 'Home Assistant', detail: 'Central hub for automations, dashboards, and MQTT autodiscovery.' },
      { name: 'ESP32 / ESP32-S3 & CYD', detail: 'Weather stations, digital clocks, WiFi/BLE scanners, and on-device sourdough assistant.' },
      { name: 'PlatformIO & LVGL v8', detail: 'Firmware builds paired with catppuccin-rgb565 color palettes.' },
      { name: 'ESP32 Web Flasher', detail: 'Browser-based Web Serial flashing without local toolchain setup.', href: 'https://nicholaswilde.io/esp32-web-flasher/' },
      { name: 'sysmqttd', detail: 'Lightweight Rust daemon exposing SBC metrics and GPIO controls over MQTT.' },
    ],
  },
  {
    title: 'Woodworking Shop & Kitchen',
    description: 'Quiet hand tools, shop-built furniture, and analog-first baking.',
    items: [
      { name: 'English Style Workbench', detail: 'Shop-built heavy workbench anchoring hand-tool joinery work.' },
      { name: 'Hand Planes, Chisels & Back Saws', detail: 'Traditional layout, cutting joinery, and smoothing hardwood surfaces.' },
      { name: 'Sourdough Setup', detail: 'Naturally leavened loaves scaled by baker percentage and documented in Cooklang.' },
      { name: 'Cooklang + cook-docs', detail: 'Plain-text recipes published to static docs and exposed via recipes-mcp-rs.', href: 'https://nicholaswilde.io/recipes' },
    ],
  },
];
