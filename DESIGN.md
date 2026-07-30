---
version: "0.2.0"
name: "Stripe Press Three.js Study"
description: "A tactile Three.js catalog with a midnight stacked shelf, cover-derived detail palettes, magnetic navigation, and physically differentiated hardcover finishes."
colors:
  background-shelf: "#151016"
  paper: "#eee5ce"
  quiet: "rgba(238, 229, 206, 0.42)"
  accent-dynamic: "Per-book catalog palette"
  detail-surface-dynamic: "Per-book catalog palette"
typography:
  font-editorial:
    fontFamily: "Newsreader, Georgia, serif"
  font-interface:
    fontFamily: "DM Mono, ui-monospace, monospace"
rounded:
  sm: "0.25rem"
  md: "0.5rem"
  lg: "1rem"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "6": "1.5rem"
  "8": "2rem"
  "12": "3rem"
  "16": "4rem"
  "20": "5rem"
components:
  book-stage:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.font-editorial}"
  rail-navigation:
    backgroundColor: "transparent"
    textColor: "currentColor"
    typography: "{typography.font-interface}"
  purchase-row:
    backgroundColor: "transparent"
    textColor: "currentColor"
    border: "currentColor"
    padding: "1rem"
    typography: "{typography.font-editorial}"
---

# Stripe Press Three.js Study — Design System

## Direction

The experience translates an editorial catalog into a spatial shelf. The home view is quiet and nearly black so book spines carry the composition. Selecting a title allows its cover palette to take over the detail view while the physical book remains the primary object.

This is an independent interaction study using catalog materials for demonstration. It is not an official Stripe Press property.

## Materials

Hardcovers use a shared procedural construction with title-specific texture maps. Matte cloth and paper substrates keep broad reflection subdued. Foil, gloss, and glitter masks receive narrower, angle-dependent highlights so printed and metallic details remain legible without making the entire cover appear lacquered.

## Motion

Shelf scrolling and selection use critically damped springs. Hover adds a small lift and tilt. Detail view uses pointer capture for direct rotation and hands release velocity into a decaying inertial turn. Every transition is interruptible; reduced-motion users receive direct, low-amplitude state changes.

## Layout contract

The shell owns the viewport. The shelf uses a full-stage Three.js canvas with a fixed magnetic title rail. Detail pages use a stage/content split, collapsing into a source-ordered vertical stack on narrow screens. The WebGL canvas remains paired with semantic controls and keyboard interaction.

## Type

Newsreader carries the editorial voice with optical sizing and tight display leading. DM Mono is reserved for interface furniture, catalog numbering, and compact labels.
