# ImageHD FPGA Technical Report — DESIGN.md (Academic Editorial Light)

## 1. Visual World & Mode
- **Surface Mode:** `Read` (long-form technical specification, FPGA hardware RTL architecture, signal/resource tables, mathematical derivations, bilingual scientific paper review).
- **Selected Direction:** **Sample A — Academic Editorial Light** (inspired by Anthropic Research, Distill.pub, and IEEE technical papers).
- **Anti-Slop Contract:** Zero neon cyan/purple glow halos, zero gradient headline text, zero decorative rounded pill stacks above headings, zero emoji UI chrome.

## 2. Palette Tokens
| Token | Value | Role |
| :--- | :--- | :--- |
| Ground Canvas | `#FAF9F6` | Warm archival paper ground reducing glare during long reading sessions |
| Elevated Sheet | `#FFFFFF` | Document cards, tables, telemetry strip, figure frames |
| Subtle Surface | `#F5F4EF` / `#F9F8F4` | Table headers, code tint, secondary chips |
| Primary Ink | `#111827` | Headings, key metric values, table headers (`> 14:1` contrast) |
| Body Ink | `#374151` | Prose, explanations (`> 9:1` contrast) |
| Muted Ink | `#6B7280` | Captions, metadata, timestamps (`> 4.8:1` contrast) |
| Hairline Rule | `#E6E4DD` | Structural borders & card dividers |
| Editorial Rule | `#D6D3CD` | Section dividers & telemetry rules |
| Primary Accent | `#0F766E` | Deep scholarly teal (active links, active nav, inline code, accent buttons) |
| Primary Soft | `#F0FDF9` | Active sidebar item & note callout tint |
| Verified Pass | `#047857` | Simulation PASS counters & positive delta highlights |
| Warning / Caution | `#B45309` | Caution notes & local path tags |
| Destructive | `#B91C1C` | Critical error / failure metrics |
| Reference Cobalt | `#1D4ED8` | Cross-references & interactive figure links |

## 3. Typography System
- **Display & Headings:** `Newsreader` (optical serif) with `Georgia, serif` fallback; balanced wrapping, tight `-0.02em` tracking on `h1`.
- **Body UI & Prose:** `Source Sans 3` (`16px` base, `1.72` line-height, comfortable `68–74ch` measure).
- **Code, RTL Ports & Telemetry:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` for aligned registers, ALMs, M10K counts, and Fmax timing.

## 4. Layout & Interactive Controls
- **Masthead + Section Tabs:** Crisp white masthead (`1px solid #E6E4DD`) with single underline active state (`2px solid #0F766E`).
- **Telemetry Strip:** 4-column hairline-divided specification bar (`border-top/bottom: 1px solid #D6D3CD`), replacing rounded dark boxes.
- **2-Column Reading Grid:** Left sticky chapter rail (`280px`) + right structured technical document stream (`>= 1120px`), collapsing cleanly on tablet/mobile. Fullscreen Paper Reader automatically hides side rail to occupy full width.
- **Figures & Schematics:** Light-canvas SVG schematics (`kmeans_core_schematic.svg`, horizontal specs) sit natively on `#FFFFFF` frames; dark-canvas RTL schematics (`distance_engine`, `kmeans_fsm`, etc.) sit cleanly inside `#0F172A` instrument frames bounded by `#FFFFFF` editorial figure cards.
