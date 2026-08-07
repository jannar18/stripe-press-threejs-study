# Stripe Press Three.js Study

**Live site:** [stripe-press-threejs-study.netlify.app](https://stripe-press-threejs-study.netlify.app)

An interactive Three.js study of the Stripe Press catalog: a scrollable shelf of tactile hardcover models, magnetic title navigation, and individual detail views with full drag-to-rotate interaction.

> Independent design and engineering study. Not affiliated with or endorsed by Stripe. Book artwork, titles, and related catalog materials belong to their respective owners.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/`.

## Production build

```bash
npm run build
npm run preview
```

## Interaction

- Scroll, drag, or use the arrow keys to move through the stacked catalog.
- Hover books for a restrained spatial lift.
- Select a book to enter its cover-derived detail view.
- Drag the detail model through a full 360° rotation, or use the arrow keys.
- Double-click the book or press `R` to reset its orientation.
- Use the magnetic title rail or return arrow to navigate.
- Open **Material lab** at the top right, or press `G`, to tune the live shader.

## Material lab

The built-in material lab exposes the renderer and custom book shader without changing the catalog source data. Adjustments are temporary and can be reset per book or globally.

When a book looks too dark, work in this order: renderer **Exposure**, orientation-independent **Ambient light**, **Light floor**, then the selective **Black lift**. Use **Roughness** and **Base shine** for the cloth substrate; use **Foil shine**, **Gloss mask**, and **Texture in foil** for metallic and varnished details. The diagnostic render views isolate the diffuse artwork, foil, gloss, and combined height maps. **Copy JSON** exports the current values for transferring a successful recipe into the catalog configuration.

## Implementation

- Three.js procedural hardcover geometry with separate boards, joints, spine, page block, headcaps, and thickness profiles.
- Data-driven catalog and per-title diffuse, relief, foil, gloss, and glitter maps.
- Custom shader that separates matte substrate response from metallic and varnished details.
- Spring-based shelf, hover, selection, and direct-manipulation motion.
- Keyboard, reduced-motion, reduced-transparency, and responsive layout support.

## Deployment

Netlify builds the Vite app with `npm run build` and publishes `dist/`. Configuration lives in `netlify.toml`.
