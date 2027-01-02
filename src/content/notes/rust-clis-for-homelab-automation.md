---
title: "Rust CLIs for Homelab Automation"
summary: "Replacing fragile shell scripts with fast, single-binary Rust tools like sysmqttd, pvectl, hbctl, and enstow."
date: 2026-12-05
topics: ["rust", "cli", "homelab"]
featured: true
---

Running a small homelab is much calmer when every operational tool compiles down to a single static binary with predictable flags and crisp error messages.

Recent tools in the toolbox:

- **[sysmqttd](/projects/sysmqttd):** Ultra-lightweight system metrics and GPIO actuation daemon with zero-config Home Assistant MQTT autodiscovery.
- **[pvectl](/projects/pvectl):** Agent-friendly Proxmox VE CLI for LXC/VM management, Wake-on-LAN, and parallel `pct exec` / SSH fan-out.
- **[relwatch](/projects/relwatch):** Concurrent version watcher comparing installed binaries against upstream releases.
- **[hbctl](/projects/hbctl), [mdfm](/projects/mdfm), [tfa](/projects/tfa), and [enstow](/projects/enstow):** Small focused utilities for Homebox, Markdown frontmatter, TOTP codes, and `sops` + `age` dotfiles.
