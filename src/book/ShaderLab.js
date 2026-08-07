import {
  ACESFilmicToneMapping,
  LinearToneMapping,
  NeutralToneMapping,
  NoToneMapping,
  ReinhardToneMapping,
} from 'three';
import { DEFAULT_SHADER_LIGHTING } from './HardcoverMaterial.js';

const TONE_MAPPINGS = {
  neutral: NeutralToneMapping,
  aces: ACESFilmicToneMapping,
  reinhard: ReinhardToneMapping,
  linear: LinearToneMapping,
  none: NoToneMapping,
};

const GLOBAL_UNIFORMS = {
  baseBrightness: 'uBaseBrightness',
  shadowLift: 'uShadowLift',
  ambientStrength: 'uAmbientStrength',
  keyDiffuse: 'uKeyDiffuse',
  fillDiffuse: 'uFillDiffuse',
  lightFloor: 'uLightFloor',
  lightCeiling: 'uLightCeiling',
  baseSpecularStrength: 'uBaseSpecularStrength',
  reflectionNormalInfluence: 'uReflectionNormalInfluence',
  foilNormalInfluence: 'uFoilNormalInfluence',
  outputCeiling: 'uOutputCeiling',
  debugMode: 'uDebugMode',
};

const SURFACE_UNIFORMS = {
  clothBump: 'uClothBump',
  customBump: 'uCustomBump',
  foilStrength: 'uFoilStrength',
  foilSpecular: 'uFoilSpecular',
  glossStrength: 'uGlossStrength',
  glitterStrength: 'uGlitterStrength',
  roughness: 'uRoughness',
};

const GLOBAL_CONTROLS = [
  { key: 'exposure', label: 'Exposure', min: 0.35, max: 1.8, step: 0.01, help: 'Final renderer brightness. Raise this first when every face is dark.' },
  { key: 'baseBrightness', label: 'Cover brightness', min: 0.55, max: 1.6, step: 0.01, help: 'Multiplies jacket color before lighting; page edges stay neutral.' },
  { key: 'ambientStrength', label: 'Ambient light', min: 0.2, max: 1.4, step: 0.01, help: 'Orientation-independent light. The safest control for dark backs and spines.' },
  { key: 'shadowLift', label: 'Black lift', min: 0, max: 0.16, step: 0.002, help: 'Lifts only near-black ink and cloth to prevent crushed detail.' },
  { key: 'lightFloor', label: 'Light floor', min: 0.2, max: 1.2, step: 0.01, help: 'Minimum diffuse multiplier. Low values can make turned faces disappear.' },
  { key: 'lightCeiling', label: 'Light ceiling', min: 0.55, max: 1.8, step: 0.01, help: 'Maximum diffuse multiplier before highlights are added.' },
  { key: 'outputCeiling', label: 'Output ceiling', min: 0.6, max: 2.2, step: 0.01, help: 'Pre-tone-map energy cap. Too low can flatten foil and bright artwork.' },
];

const LIGHT_CONTROLS = [
  { key: 'keyDiffuse', label: 'Key intensity', min: 0, max: 1.4, step: 0.01, help: 'Primary warm light contribution.' },
  { key: 'fillDiffuse', label: 'Fill intensity', min: 0, max: 1, step: 0.01, help: 'Cool opposing light that reveals shadow-facing planes.' },
  { key: 'keyX', label: 'Key X', min: -12, max: 12, step: 0.1 },
  { key: 'keyY', label: 'Key Y', min: -12, max: 12, step: 0.1 },
  { key: 'keyZ', label: 'Key Z', min: -5, max: 16, step: 0.1 },
  { key: 'fillX', label: 'Fill X', min: -12, max: 12, step: 0.1 },
  { key: 'fillY', label: 'Fill Y', min: -12, max: 12, step: 0.1 },
  { key: 'fillZ', label: 'Fill Z', min: -5, max: 16, step: 0.1 },
  { key: 'shadowOpacity', label: 'Ground shadow', min: 0, max: 0.4, step: 0.01, help: 'Opacity of the contact shadow beneath the detail book.' },
];

const FINISH_CONTROLS = [
  { key: 'roughness', label: 'Roughness', min: 0.05, max: 1, step: 0.01, help: 'Higher is matte; lower makes the base cover more reflective.' },
  { key: 'baseSpecularStrength', label: 'Base shine', min: 0, max: 2.5, step: 0.01, global: true, help: 'Strength of non-foil reflections across the cover.' },
  { key: 'foilStrength', label: 'Foil mask', min: 0, max: 2, step: 0.01, help: 'How strongly the foil map replaces the printed base color.' },
  { key: 'foilSpecular', label: 'Foil shine', min: 0, max: 3, step: 0.01, help: 'Brightness and focus of metallic highlights.' },
  { key: 'glossStrength', label: 'Gloss mask', min: 0, max: 2, step: 0.01, help: 'Strength of spot varnish or glossy printed regions.' },
  { key: 'glitterStrength', label: 'Glitter', min: 0, max: 2, step: 0.01, help: 'Sparkle intensity where a glitter texture exists.' },
  { key: 'reflectionNormalInfluence', label: 'Texture in shine', min: 0, max: 1, step: 0.01, global: true, help: 'How much bump detail breaks up reflections. High values can create dark micro-facets.' },
  { key: 'foilNormalInfluence', label: 'Texture in foil', min: 0, max: 1, step: 0.01, global: true, help: 'Lower values make foil highlights smoother and more continuous.' },
];

const BUMP_CONTROLS = [
  { key: 'clothBump', label: 'Cloth / paper grain', min: 0, max: 0.2, step: 0.002, help: 'Fine shared substrate relief.' },
  { key: 'customBump', label: 'Emboss depth', min: 0, max: 0.35, step: 0.002, help: 'Book-specific raised or debossed artwork.' },
];

const PRESETS = {
  balanced: {
    label: 'Balanced',
    values: { exposure: 1, ...DEFAULT_SHADER_LIGHTING },
  },
  rescue: {
    label: 'Lift darks',
    values: {
      exposure: 1.08, baseBrightness: 1.06, ambientStrength: 1,
      shadowLift: 0.05, lightFloor: 0.96, lightCeiling: 1.22,
      fillDiffuse: 0.24, outputCeiling: 1.28,
    },
  },
  studio: {
    label: 'Soft studio',
    values: {
      exposure: 1, baseBrightness: 1, ambientStrength: 0.92,
      keyDiffuse: 0.34, fillDiffuse: 0.28, lightFloor: 0.9,
      lightCeiling: 1.14, reflectionNormalInfluence: 0.18,
      foilNormalInfluence: 0.08, outputCeiling: 1.24,
    },
  },
};

function copySurface(surface) {
  return Object.fromEntries(Object.keys(SURFACE_UNIFORMS).map((key) => [key, surface[key]]));
}

function formatValue(value, step) {
  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : 1;
  return Number(value).toFixed(decimals).replace(/\.?0+$/, '');
}

function setUniform(material, uniformName, value) {
  const uniform = material?.uniforms?.[uniformName];
  if (uniform) uniform.value = value;
}

export function createShaderLab({ books, renderer, shadow, keyLight, getActiveBook, getMaterialsForBook, onBookChange }) {
  const globalState = {
    exposure: renderer.toneMappingExposure,
    toneMapping: 'neutral',
    shadowOpacity: shadow.material.opacity,
    ...DEFAULT_SHADER_LIGHTING,
    keyX: DEFAULT_SHADER_LIGHTING.keyPosition[0],
    keyY: DEFAULT_SHADER_LIGHTING.keyPosition[1],
    keyZ: DEFAULT_SHADER_LIGHTING.keyPosition[2],
    fillX: DEFAULT_SHADER_LIGHTING.fillPosition[0],
    fillY: DEFAULT_SHADER_LIGHTING.fillPosition[1],
    fillZ: DEFAULT_SHADER_LIGHTING.fillPosition[2],
  };
  const surfaceOverrides = new Map();
  const controls = new Map();

  const root = document.createElement('div');
  root.className = 'shader-lab';
  root.dataset.open = 'false';
  root.innerHTML = `
    <button class="shader-lab-toggle" type="button" aria-expanded="false" aria-controls="shader-lab-panel">
      <span aria-hidden="true">◐</span><span>Material lab</span>
    </button>
    <aside class="shader-lab-panel" id="shader-lab-panel" aria-label="Book material controls" aria-hidden="true">
      <header class="shader-lab-header">
        <div><p>Three.js shader</p><h2>Material lab</h2></div>
        <button class="shader-lab-close" type="button" aria-label="Close material lab">×</button>
      </header>
      <label class="shader-lab-book"><span>Book</span><select data-lab-book></select></label>
      <p class="shader-lab-note">Changes are temporary. Select a book, turn it, then tune the values that affect its dark and reflective angles.</p>
      <div class="shader-lab-presets" aria-label="Lighting presets"></div>
      <div class="shader-lab-sections"></div>
      <footer class="shader-lab-actions">
        <button type="button" data-lab-reset-book>Reset book</button>
        <button type="button" data-lab-reset-all>Reset all</button>
        <button type="button" data-lab-copy>Copy JSON</button>
      </footer>
      <p class="shader-lab-status" role="status" aria-live="polite"></p>
    </aside>
  `;
  document.body.append(root);

  const toggle = root.querySelector('.shader-lab-toggle');
  const panel = root.querySelector('.shader-lab-panel');
  const close = root.querySelector('.shader-lab-close');
  const bookSelect = root.querySelector('[data-lab-book]');
  const sections = root.querySelector('.shader-lab-sections');
  const presetList = root.querySelector('.shader-lab-presets');
  const status = root.querySelector('.shader-lab-status');

  books.forEach((book) => {
    const option = document.createElement('option');
    option.value = book.id;
    option.textContent = book.railTitle;
    bookSelect.append(option);
  });

  function setOpen(open) {
    root.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    if (open) bookSelect.focus({ preventScroll: true });
    else toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setOpen(root.dataset.open !== 'true'));
  close.addEventListener('click', () => setOpen(false));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.dataset.open === 'true') setOpen(false);
    if (event.key.toLowerCase() === 'g' && !/input|select|textarea/i.test(document.activeElement?.tagName)) {
      setOpen(root.dataset.open !== 'true');
    }
  });

  function allMaterials() {
    return books.flatMap((book) => getMaterialsForBook(book.id));
  }

  function applyGlobalToMaterial(material) {
    Object.entries(GLOBAL_UNIFORMS).forEach(([key, uniform]) => setUniform(material, uniform, globalState[key]));
    material.uniforms?.uKeyPosition?.value.set(globalState.keyX, globalState.keyY, globalState.keyZ);
    material.uniforms?.uFillPosition?.value.set(globalState.fillX, globalState.fillY, globalState.fillZ);
  }

  function surfaceForBook(book) {
    return surfaceOverrides.get(book.id) ?? copySurface(book.surface);
  }

  function applySurfaceToMaterial(material, book) {
    const surface = surfaceForBook(book);
    Object.entries(SURFACE_UNIFORMS).forEach(([key, uniform]) => setUniform(material, uniform, surface[key]));
  }

  function applyToMaterial(material, book) {
    if (!material?.isShaderMaterial) return;
    applyGlobalToMaterial(material);
    applySurfaceToMaterial(material, book);
  }

  function applyRenderer(recompile = false) {
    renderer.toneMappingExposure = globalState.exposure;
    renderer.toneMapping = TONE_MAPPINGS[globalState.toneMapping];
    shadow.userData.labOpacity = globalState.shadowOpacity;
    shadow.material.opacity = globalState.shadowOpacity;
    keyLight.position.set(globalState.keyX, globalState.keyY, globalState.keyZ);
    allMaterials().forEach((material) => {
      applyGlobalToMaterial(material);
      if (recompile) material.needsUpdate = true;
    });
  }

  function updateControl(key, value) {
    const control = controls.get(key);
    if (!control) return;
    control.input.value = String(value);
    control.output.value = formatValue(value, control.definition.step);
    control.output.textContent = control.output.value;
  }

  function updateGlobalControls() {
    controls.forEach((control, key) => {
      if (control.scope === 'global') updateControl(key, globalState[key]);
    });
    const tone = root.querySelector('[data-lab-tone]');
    const debug = root.querySelector('[data-lab-debug]');
    tone.value = globalState.toneMapping;
    debug.value = String(globalState.debugMode);
  }

  function updateSurfaceControls(book) {
    const surface = surfaceForBook(book);
    Object.keys(SURFACE_UNIFORMS).forEach((key) => updateControl(key, surface[key]));
  }

  function createRange(definition, scope) {
    const label = document.createElement('label');
    label.className = 'shader-lab-control';
    label.title = definition.help ?? '';
    label.innerHTML = `
      <span>${definition.label}</span>
      <output></output>
      <input type="range" min="${definition.min}" max="${definition.max}" step="${definition.step}" aria-label="${definition.label}">
      ${definition.help ? `<small>${definition.help}</small>` : ''}
    `;
    const input = label.querySelector('input');
    const output = label.querySelector('output');
    input.dataset.labSetting = definition.key;
    controls.set(definition.key, { input, output, definition, scope });
    input.addEventListener('input', () => {
      const value = Number(input.value);
      output.value = formatValue(value, definition.step);
      output.textContent = output.value;
      if (scope === 'global') {
        globalState[definition.key] = value;
        applyRenderer();
      } else {
        const activeBook = getActiveBook();
        const surface = { ...surfaceForBook(activeBook), [definition.key]: value };
        surfaceOverrides.set(activeBook.id, surface);
        getMaterialsForBook(activeBook.id).forEach((material) => applySurfaceToMaterial(material, activeBook));
      }
    });
    return label;
  }

  function createSection(title, description, definitions, open = false) {
    const section = document.createElement('details');
    section.className = 'shader-lab-section';
    section.open = open;
    section.innerHTML = `<summary><span>${title}</span><small>${description}</small></summary><div class="shader-lab-controls"></div>`;
    const list = section.querySelector('.shader-lab-controls');
    definitions.forEach((definition) => list.append(createRange(definition, definition.global ? 'global' : 'surface')));
    sections.append(section);
  }

  createSection('Exposure & darks', 'Start here when covers lose detail.', GLOBAL_CONTROLS.map((control) => ({ ...control, global: true })), true);
  createSection('Surface finish', 'Matte, foil, varnish and micro-reflections.', FINISH_CONTROLS, true);
  createSection('Bump', 'Physical cloth and book-specific relief.', BUMP_CONTROLS);
  createSection('Light placement', 'Direction, balance and contact shadow.', LIGHT_CONTROLS.map((control) => ({ ...control, global: true })));

  const diagnostics = document.createElement('details');
  diagnostics.className = 'shader-lab-section';
  diagnostics.innerHTML = `
    <summary><span>Diagnostics</span><small>Inspect maps without lighting.</small></summary>
    <div class="shader-lab-selects">
      <label><span>Tone mapping</span><select data-lab-tone>
        <option value="neutral">Neutral</option><option value="aces">ACES filmic</option>
        <option value="reinhard">Reinhard</option><option value="linear">Linear</option><option value="none">None</option>
      </select></label>
      <label><span>Render view</span><select data-lab-debug>
        <option value="0">Final material</option><option value="1">Diffuse artwork</option>
        <option value="2">Foil mask</option><option value="3">Gloss mask</option><option value="4">Combined height</option>
      </select></label>
    </div>
  `;
  sections.append(diagnostics);

  root.querySelector('[data-lab-tone]').addEventListener('change', (event) => {
    globalState.toneMapping = event.target.value;
    applyRenderer(true);
  });
  root.querySelector('[data-lab-debug]').addEventListener('change', (event) => {
    globalState.debugMode = Number(event.target.value);
    applyRenderer();
  });

  Object.entries(PRESETS).forEach(([key, preset]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.labPreset = key;
    button.textContent = preset.label;
    button.addEventListener('click', () => {
      Object.assign(globalState, preset.values);
      if (preset.values.keyPosition) {
        [globalState.keyX, globalState.keyY, globalState.keyZ] = preset.values.keyPosition;
      }
      if (preset.values.fillPosition) {
        [globalState.fillX, globalState.fillY, globalState.fillZ] = preset.values.fillPosition;
      }
      globalState.toneMapping = 'neutral';
      globalState.debugMode = 0;
      applyRenderer(true);
      updateGlobalControls();
      status.textContent = `${preset.label} lighting applied.`;
    });
    presetList.append(button);
  });

  bookSelect.addEventListener('change', () => {
    const index = books.findIndex((book) => book.id === bookSelect.value);
    if (index >= 0) onBookChange(index);
  });

  root.querySelector('[data-lab-reset-book]').addEventListener('click', () => {
    const activeBook = getActiveBook();
    surfaceOverrides.delete(activeBook.id);
    getMaterialsForBook(activeBook.id).forEach((material) => applySurfaceToMaterial(material, activeBook));
    updateSurfaceControls(activeBook);
    status.textContent = `${activeBook.railTitle} finish reset.`;
  });

  root.querySelector('[data-lab-reset-all]').addEventListener('click', () => {
    Object.assign(globalState, {
      exposure: 1,
      toneMapping: 'neutral',
      shadowOpacity: 0.12,
      ...DEFAULT_SHADER_LIGHTING,
      keyX: DEFAULT_SHADER_LIGHTING.keyPosition[0],
      keyY: DEFAULT_SHADER_LIGHTING.keyPosition[1],
      keyZ: DEFAULT_SHADER_LIGHTING.keyPosition[2],
      fillX: DEFAULT_SHADER_LIGHTING.fillPosition[0],
      fillY: DEFAULT_SHADER_LIGHTING.fillPosition[1],
      fillZ: DEFAULT_SHADER_LIGHTING.fillPosition[2],
    });
    surfaceOverrides.clear();
    books.forEach((book) => getMaterialsForBook(book.id).forEach((material) => applyToMaterial(material, book)));
    applyRenderer(true);
    updateGlobalControls();
    updateSurfaceControls(getActiveBook());
    status.textContent = 'Renderer, lighting and all book finishes reset.';
  });

  root.querySelector('[data-lab-copy]').addEventListener('click', async () => {
    const activeBook = getActiveBook();
    const payload = JSON.stringify({
      book: activeBook.id,
      renderer: { exposure: globalState.exposure, toneMapping: globalState.toneMapping },
      lighting: Object.fromEntries(Object.keys(GLOBAL_UNIFORMS).map((key) => [key, globalState[key]])),
      lightPositions: {
        key: [globalState.keyX, globalState.keyY, globalState.keyZ],
        fill: [globalState.fillX, globalState.fillY, globalState.fillZ],
      },
      surface: surfaceForBook(activeBook),
    }, null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      status.textContent = 'Current settings copied as JSON.';
    } catch {
      status.textContent = 'Clipboard unavailable; settings logged to the console.';
      console.info(payload);
    }
  });

  function syncBook(book) {
    bookSelect.value = book.id;
    updateSurfaceControls(book);
    status.textContent = `Editing ${book.railTitle}.`;
  }

  function snapshot() {
    const activeBook = getActiveBook();
    return {
      open: root.dataset.open === 'true',
      book: activeBook.id,
      global: {
        ...globalState,
        keyPosition: [globalState.keyX, globalState.keyY, globalState.keyZ],
        fillPosition: [globalState.fillX, globalState.fillY, globalState.fillZ],
      },
      surface: { ...surfaceForBook(activeBook) },
      materials: getMaterialsForBook(activeBook.id).map((material) => ({
        name: material.name,
        ambientStrength: material.uniforms.uAmbientStrength?.value,
        foilSpecular: material.uniforms.uFoilSpecular?.value,
        debugMode: material.uniforms.uDebugMode?.value,
        keyPosition: material.uniforms.uKeyPosition?.value.toArray(),
      })),
    };
  }

  updateGlobalControls();
  syncBook(getActiveBook());
  applyRenderer();

  return { applyToMaterial, syncBook, setOpen, snapshot };
}
