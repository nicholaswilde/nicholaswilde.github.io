---
title: "CYD Weather Station & Browser Web Flasher"
summary: "Catppuccin-themed LVGL v8 firmware for the ESP32 Cheap Yellow Display paired with zero-install Web Serial flashing."
date: 2026-12-18
topics: ["esp32", "cyd", "catppuccin"]
spotlight: true
featured: false
---

The Cheap Yellow Display (CYD) makes an ideal low-cost desk display once you pair crisp typography with a calm palette. Building [CYD Weather Station](/projects/cyd-weather-station) led to two reusable pieces of infrastructure across all of my display projects:

- **`catppuccin-rgb565`:** All four Catppuccin flavors pre-converted to 16-bit RGB565 constants so every screen shares consistent contrast and warmth.
- **`esp32-web-flasher`:** A browser-based Web Serial flasher hosted on GitHub Pages so anyone can install firmware straight from Chrome or Edge without installing PlatformIO or `esptool`.

That same workflow now powers the [CYD Digital Clock](/projects/cyd-digital-clock), [WiFi Analyzer](/projects/cyd-wifi-analyzer), [Bluetooth Tracker](/projects/cyd-bluetooth-tracker), [Flight Radar](/projects/cyd-flight-radar), and [Photo Frame](/projects/cyd-photo-frame).
