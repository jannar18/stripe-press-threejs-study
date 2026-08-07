import * as THREE from 'three';
import './style.css';
import { BOOKS } from './book/catalog.js';
import { createHardcoverGeometry } from './book/createHardcoverGeometry.js';
import { createHardcoverMaterial } from './book/HardcoverMaterial.js';
import { createShaderLab } from './book/ShaderLab.js';
import { loadBookTextures } from './book/textures.js';

const MODEL_SCALE = 0.235;
const hashId = decodeURIComponent(location.hash.slice(1));
const hashIndex = BOOKS.findIndex((item) => item.id === hashId);
let activeIndex = hashIndex >= 0 ? hashIndex : 0;
let activeBook = BOOKS[activeIndex];

const app = document.querySelector('#app');
app.innerHTML = `
  <div class="site-shell" data-view="shelf">
    <header class="masthead">
      <button class="brand" type="button" aria-label="Return to the shelf">
        <span class="brand-mark" aria-hidden="true"><span class="brand-glyph">F</span></span>
        <span class="brand-copy"><strong>Field Notes</strong><em>Editions for building</em></span>
      </button>
    </header>

    <nav class="book-rail" aria-label="Book navigation">
      <button class="rail-back" type="button" aria-label="Return to shelf"><span aria-hidden="true">←</span></button>
      <div class="rail-marks" role="listbox" aria-label="Stripe Press titles"></div>
      <span class="rail-label" id="rail-preview" aria-live="polite">${activeBook.railTitle}</span>
    </nav>

    <main class="book-layout">
      <section class="book-stage" id="book-stage" aria-label="Interactive 3D book">
        <div class="webgl-mount"></div>
        <button class="book-hit-target" type="button" aria-label="Open ${activeBook.title}">
          <span class="visually-hidden">Open ${activeBook.title}</span>
        </button>
      </section>

      <article class="book-details" aria-labelledby="book-title" inert>
        <p class="eyebrow">Stripe Press · <span class="book-number">01</span></p>
        <h1 id="book-title">${activeBook.title}</h1>
        <p class="byline">${activeBook.author}</p>
        <div class="detail-rule" aria-hidden="true"></div>
        <p class="description">${activeBook.description}</p>
        <div class="purchase-list" aria-label="Purchase options">
          <a class="purchase-row primary-purchase" href="${activeBook.purchaseUrl}" target="_blank" rel="noreferrer">
            <span>Purchase on Bookshop</span><span>${activeBook.price}</span><span aria-hidden="true">↗</span>
          </a>
          <a class="purchase-row" href="https://bookshop.org/pages/store-locator" target="_blank" rel="noreferrer">
            <span>Find a local bookseller</span><span>Nearby</span><span aria-hidden="true">↗</span>
          </a>
        </div>
      </article>
    </main>
  </div>
`;

const shell = document.querySelector('.site-shell');
const mount = document.querySelector('.webgl-mount');
const stage = document.querySelector('.book-stage');
const hitTarget = document.querySelector('.book-hit-target');
const details = document.querySelector('.book-details');
const rail = document.querySelector('.book-rail');
const railMarks = document.querySelector('.rail-marks');
const brand = document.querySelector('.brand');
const back = document.querySelector('.rail-back');
const railLabel = document.querySelector('.rail-label');
const titleNode = document.querySelector('#book-title');
const bylineNode = document.querySelector('.byline');
const descriptionNode = document.querySelector('.description');
const numberNode = document.querySelector('.book-number');
const purchaseNode = document.querySelector('.primary-purchase');
const purchasePriceNode = purchaseNode.children[1];
const themeColor = document.querySelector('meta[name="theme-color"]');

const MARK_COUNT = BOOKS.length;
const marks = BOOKS.map((item, index) => {
  const mark = document.createElement('button');
  mark.className = `rail-mark${index === activeIndex ? ' is-current' : ''}`;
  mark.id = `rail-title-${index}`;
  mark.type = 'button';
  mark.dataset.index = String(index);
  mark.dataset.bookId = item.id;
  mark.dataset.title = item.railTitle;
  mark.setAttribute('role', 'option');
  mark.setAttribute('aria-label', item.railTitle);
  mark.setAttribute('aria-selected', String(index === activeIndex));
  mark.tabIndex = index === activeIndex ? 0 : -1;
  mark.addEventListener('click', () => {
    if (state.view === 'shelf') scrollShelfTo(index);
    else selectBook(index, true);
  });
  railMarks.append(mark);
  return mark;
});
railMarks.setAttribute('aria-activedescendant', marks[activeIndex].id);

function showRailTitle(index) {
  const mark = marks[index];
  if (!mark) return;
  const railBounds = rail.getBoundingClientRect();
  const markBounds = mark.getBoundingClientRect();
  railLabel.textContent = BOOKS[index].railTitle;
  railLabel.style.setProperty('--rail-label-y', `${markBounds.top - railBounds.top + markBounds.height / 2}px`);
  railMarks.setAttribute('aria-activedescendant', mark.id);
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.append(renderer.domElement);
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('role', 'group');
renderer.domElement.setAttribute('aria-label', 'Scrollable 3D book shelf. Use the up and down arrow keys to browse, then press Enter to open a book.');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0, 12.5);
scene.add(new THREE.HemisphereLight(0xfff2d8, 0x28313f, 2.05));

const keyLight = new THREE.DirectionalLight(0xffe0c5, 4.35);
keyLight.position.set(-4, 6, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -12;
keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12;
keyLight.shadow.camera.bottom = -12;
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 40;
keyLight.shadow.radius = 3;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const book = new THREE.Group();
const modelOrientation = new THREE.Group();
modelOrientation.rotation.y = -Math.PI / 2;
book.add(modelOrientation);
const geometry = createHardcoverGeometry();
// The upright detail pose faces the -X board toward the camera. In the shelf
// pose the +X board faces upward, so it must receive the front-cover region.
const shelfGeometry = createHardcoverGeometry({ frontBoardSide: 1 });
const placeholderMaterial = new THREE.MeshStandardMaterial({ color: activeBook.palette.coverColor, roughness: 0.78 });
const bookMesh = new THREE.Mesh(geometry, placeholderMaterial);
bookMesh.castShadow = true;
bookMesh.receiveShadow = true;
modelOrientation.add(bookMesh);
scene.add(book);

const SHELF_SPACING = 1.58;
const SHELF_SCALE = 0.255;
const shelfGroup = new THREE.Group();
const shelfItems = BOOKS.map((item, index) => {
  const group = new THREE.Group();
  const orientation = new THREE.Group();
  orientation.rotation.y = -Math.PI / 2;
  const material = new THREE.MeshStandardMaterial({
    color: item.palette.coverColor,
    roughness: 0.76,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(shelfGeometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.bookIndex = index;
  orientation.add(mesh);
  group.add(orientation);
  group.userData.bookIndex = index;
  group.userData.placeholderMaterial = material;
  group.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  group.scale.setScalar(SHELF_SCALE);
  shelfGroup.add(group);
  return { group, mesh, material, surfacePromise: null, textures: null };
});
scene.add(shelfGroup);

let shaderLabController = null;

function getMaterialsForBook(bookId) {
  const index = BOOKS.findIndex((item) => item.id === bookId);
  if (index < 0) return [];
  const materials = [];
  const detailMaterial = bookMesh.material;
  const shelfMaterial = shelfItems[index]?.mesh.material;
  if (detailMaterial?.isShaderMaterial && detailMaterial.name === `HardcoverMaterial:${bookId}`) materials.push(detailMaterial);
  if (shelfMaterial?.isShaderMaterial) materials.push(shelfMaterial);
  return [...new Set(materials)];
}

async function ensureShelfSurface(index) {
  const item = shelfItems[index];
  if (!item || item.surfacePromise) return item?.surfacePromise;
  item.surfacePromise = loadBookTextures(BOOKS[index].maps, renderer)
    .then((textures) => {
      item.textures = textures;
      const material = createHardcoverMaterial(BOOKS[index], textures, camera.position);
      shaderLabController?.applyToMaterial(material, BOOKS[index]);
      item.mesh.material = material;
      item.material.dispose();
      item.material = material;
      return item;
    })
    .catch((error) => {
      item.surfacePromise = null;
      console.error(`Unable to load ${BOOKS[index].title} shelf texture`, error);
      return item;
    });
  return item.surfacePromise;
}

async function loadInitialShelf() {
  shell.dataset.loadingShelf = 'true';
  await Promise.all(BOOKS.slice(0, 6).map((_, index) => ensureShelfSurface(index)));
  delete shell.dataset.loadingShelf;
  shell.dataset.shelfReady = 'true';
}

let textureLoadVersion = 0;
let activeTextures = null;
async function applyBookSurface(item) {
  const version = ++textureLoadVersion;
  shell.dataset.loadingBook = 'true';
  try {
    const textures = await loadBookTextures(item.maps, renderer);
    if (version !== textureLoadVersion) {
      textures.dispose();
      return;
    }
    const material = createHardcoverMaterial(item, textures, camera.position);
    shaderLabController?.applyToMaterial(material, item);
    if (bookMesh.material !== placeholderMaterial) bookMesh.material.dispose();
    const previousTextures = activeTextures;
    bookMesh.material = material;
    activeTextures = textures;
    previousTextures?.dispose();
  } catch (error) {
    console.error(`Unable to load ${item.title} textures`, error);
  } finally {
    if (version === textureLoadVersion) delete shell.dataset.loadingBook;
  }
}

const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.12, transparent: true }),
);
shadow.position.set(0, -3.25, -0.45);
shadow.rotation.x = -Math.PI / 2;
shadow.receiveShadow = true;
scene.add(shadow);

const state = {
  view: 'shelf', hovered: false, pressed: false, dragging: false, dragMoved: false,
  ignoreClick: false, dragPointerId: null, dragStart: new THREE.Vector2(), dragLast: new THREE.Vector2(),
  dragLastTime: 0, orbit: new THREE.Vector2(), orbitVelocity: new THREE.Vector2(),
  pointer: new THREE.Vector2(), reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  shelfPosition: activeIndex, shelfTarget: activeIndex, shelfVelocity: 0,
  shelfHoverIndex: -1, shelfPressed: false, shelfDragging: false,
  shelfPointerId: null, shelfStartY: 0, shelfLastY: 0, shelfMoved: false,
};

const current = {
  position: new THREE.Vector3(0, -0.05, 0),
  rotation: new THREE.Vector3(Math.PI / 2, 0, -Math.PI / 2),
  scale: 1,
};
const velocity = { position: new THREE.Vector3(), rotation: new THREE.Vector3(), scale: 0 };

function updateBookContent() {
  const { palette } = activeBook;
  shell.style.setProperty('--surface-detail', palette.backgroundGradient ?? palette.backgroundColor);
  shell.style.setProperty('--accent', palette.color);
  shell.style.setProperty('--book-cover', palette.coverColor);
  titleNode.textContent = activeBook.title;
  bylineNode.textContent = activeBook.author;
  descriptionNode.textContent = activeBook.description;
  numberNode.textContent = String(activeIndex + 1).padStart(2, '0');
  purchaseNode.href = activeBook.purchaseUrl;
  purchasePriceNode.textContent = activeBook.price;
  hitTarget.setAttribute('aria-label', state.view === 'detail'
    ? `Rotate ${activeBook.title}. Drag to turn the book, use arrow keys to rotate, or press R to reset.`
    : `Open ${activeBook.title}`);
  themeColor.content = state.view === 'detail' ? palette.backgroundColor : '#151016';
}

function setActiveMark() {
  marks.forEach((mark, index) => {
    const selected = index === activeIndex;
    mark.classList.toggle('is-current', selected);
    mark.setAttribute('aria-selected', String(selected));
    mark.tabIndex = selected ? 0 : -1;
  });
  railMarks.setAttribute('aria-activedescendant', marks[activeIndex].id);
  showRailTitle(activeIndex);
}

function scrollShelfTo(index, instant = false) {
  if (!BOOKS[index]) return;
  state.shelfTarget = index;
  if (instant || state.reducedMotion) {
    state.shelfPosition = index;
    state.shelfVelocity = 0;
  }
  selectBook(index, false);
  shell.dataset.shelfIndex = String(index);
  ensureShelfSurface(index);
  ensureShelfSurface(index + 1);
  ensureShelfSurface(index - 1);
}

function selectBook(index, open = false) {
  if (!BOOKS[index]) return;
  const changed = index !== activeIndex;
  activeIndex = index;
  activeBook = BOOKS[index];
  setActiveMark();
  updateBookContent();
  if (changed) {
    state.orbit.set(0, 0);
    state.orbitVelocity.set(0, 0);
    applyBookSurface(activeBook);
  }
  shaderLabController?.syncBook(activeBook);
  if (open) {
    state.shelfTarget = index;
    setView('detail');
  }
}

function spring(value, velocityValue, target, stiffness, damping, delta) {
  const acceleration = (target - value) * stiffness - velocityValue * damping;
  const nextVelocity = velocityValue + acceleration * delta;
  return [value + nextVelocity * delta, nextVelocity];
}

function springVector(vector, vectorVelocity, target, stiffness, damping, delta) {
  ['x', 'y', 'z'].forEach((axis) => {
    [vector[axis], vectorVelocity[axis]] = spring(vector[axis], vectorVelocity[axis], target[axis], stiffness, damping, delta);
  });
}

function getTargets() {
  if (state.view === 'detail') {
    const hoverX = state.dragging ? 0 : state.pointer.x;
    const hoverY = state.dragging ? 0 : state.pointer.y;
    return {
      position: new THREE.Vector3(0.85, hoverY * 0.06, 0),
      rotation: new THREE.Vector3(0.035 + state.orbit.x + hoverY * 0.025, -0.24 + state.orbit.y + hoverX * 0.035, -0.045 + hoverX * 0.012),
      scale: state.pressed && !state.dragging ? 0.82 : 0.84,
    };
  }
  return {
    position: new THREE.Vector3(0, state.hovered ? 0.24 : -0.05, state.hovered ? 0.24 : 0),
    rotation: new THREE.Vector3(Math.PI / 2 + state.pointer.y * 0.055, state.pointer.x * 0.07, -Math.PI / 2 + state.pointer.y * 0.025),
    scale: state.pressed ? 0.95 : state.hovered ? 1.04 : 1,
  };
}

function setView(view, updateHistory = true) {
  state.view = view;
  state.orbit.set(0, 0);
  state.orbitVelocity.set(0, 0);
  state.dragging = false;
  state.dragMoved = false;
  state.pressed = false;
  delete shell.dataset.dragging;
  shell.dataset.view = view;
  book.visible = view === 'detail';
  shadow.visible = view === 'detail';
  shelfGroup.visible = view === 'shelf';
  details.inert = view !== 'detail';
  renderer.domElement.setAttribute('aria-label', view === 'detail'
    ? `${activeBook.title} cover view.`
    : 'Scrollable 3D book shelf. Use the up and down arrow keys to browse, then press Enter to open a book.');
  updateBookContent();
  document.title = view === 'detail' ? `${activeBook.railTitle} — Stripe Press Study` : 'Stripe Press Collection — Field Notes';
  if (updateHistory) history.replaceState({ view, book: activeBook.id }, '', view === 'detail' ? `#${activeBook.id}` : location.pathname);
  if (view === 'shelf') {
    state.shelfTarget = activeIndex;
    ensureShelfSurface(activeIndex);
    ensureShelfSurface(activeIndex + 1);
    ensureShelfSurface(activeIndex - 1);
  }
  if (state.reducedMotion) {
    const target = getTargets();
    current.position.copy(target.position);
    current.rotation.copy(target.rotation);
    current.scale = target.scale;
  }
}

function onPointerMove(event) {
  const bounds = stage.getBoundingClientRect();
  state.pointer.x = THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
  state.pointer.y = THREE.MathUtils.clamp(-(((event.clientY - bounds.top) / bounds.height) * 2 - 1), -1, 1);
}

hitTarget.addEventListener('pointerenter', () => { state.hovered = true; });
hitTarget.addEventListener('pointerleave', () => {
  state.hovered = false;
  if (!state.pressed) state.pointer.set(0, 0);
});
hitTarget.addEventListener('pointermove', (event) => {
  onPointerMove(event);
  if (state.view !== 'detail' || !state.pressed || event.pointerId !== state.dragPointerId) return;
  const deltaX = event.clientX - state.dragLast.x;
  const deltaY = event.clientY - state.dragLast.y;
  const totalDistance = Math.hypot(event.clientX - state.dragStart.x, event.clientY - state.dragStart.y);
  const deltaTime = Math.max((event.timeStamp - state.dragLastTime) / 1000, 1 / 120);
  if (totalDistance > 7) state.dragging = true;
  if (state.dragging) {
    const sensitivity = state.reducedMotion ? 0.006 : 0.0105;
    const pitchDelta = deltaY * sensitivity;
    const yawDelta = deltaX * sensitivity;
    state.dragMoved = true;
    state.orbit.x += pitchDelta;
    state.orbit.y += yawDelta;
    current.rotation.x += pitchDelta;
    current.rotation.y += yawDelta;
    state.orbitVelocity.set(THREE.MathUtils.clamp(pitchDelta / deltaTime, -10, 10), THREE.MathUtils.clamp(yawDelta / deltaTime, -10, 10));
    shell.dataset.dragging = 'true';
  }
  state.dragLast.set(event.clientX, event.clientY);
  state.dragLastTime = event.timeStamp;
});
hitTarget.addEventListener('pointerdown', (event) => {
  onPointerMove(event);
  state.pressed = true;
  if (state.view !== 'detail') return;
  state.dragPointerId = event.pointerId;
  state.dragMoved = false;
  state.dragging = false;
  state.dragStart.set(event.clientX, event.clientY);
  state.dragLast.copy(state.dragStart);
  state.dragLastTime = event.timeStamp;
  state.orbitVelocity.set(0, 0);
  hitTarget.setPointerCapture(event.pointerId);
});

function releasePointer(event) {
  if (event.pointerId === state.dragPointerId && hitTarget.hasPointerCapture(event.pointerId)) hitTarget.releasePointerCapture(event.pointerId);
  state.ignoreClick = state.dragMoved;
  state.pressed = false;
  state.dragging = false;
  state.dragPointerId = null;
  delete shell.dataset.dragging;
}
hitTarget.addEventListener('pointerup', releasePointer);
hitTarget.addEventListener('pointercancel', releasePointer);
hitTarget.addEventListener('click', (event) => {
  if (state.ignoreClick) {
    event.preventDefault();
    state.ignoreClick = false;
    return;
  }
  setView('detail');
});
hitTarget.addEventListener('dblclick', () => {
  if (state.view === 'detail') {
    state.orbit.set(0, 0);
    state.orbitVelocity.set(0, 0);
  }
});
hitTarget.addEventListener('keydown', (event) => {
  if (state.view !== 'detail') return;
  const step = Math.PI / 12;
  const movements = { ArrowLeft: [0, -step], ArrowRight: [0, step], ArrowUp: [-step, 0], ArrowDown: [step, 0] };
  if (movements[event.key]) {
    event.preventDefault();
    state.orbit.x += movements[event.key][0];
    state.orbit.y += movements[event.key][1];
    state.orbitVelocity.set(0, 0);
  } else if (event.key.toLowerCase() === 'r') {
    event.preventDefault();
    state.orbit.set(0, 0);
    state.orbitVelocity.set(0, 0);
  }
});

const shelfRaycaster = new THREE.Raycaster();
const shelfPointer = new THREE.Vector2();
let shelfSnapTimer;

function shelfBookAt(event) {
  if (state.view !== 'shelf') return -1;
  const bounds = renderer.domElement.getBoundingClientRect();
  shelfPointer.set(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  );
  shelfRaycaster.setFromCamera(shelfPointer, camera);
  const meshes = shelfItems.filter((item) => item.group.visible).map((item) => item.mesh);
  return shelfRaycaster.intersectObjects(meshes, false)[0]?.object.userData.bookIndex ?? -1;
}

function syncShelfSelection() {
  const index = THREE.MathUtils.clamp(Math.round(state.shelfTarget), 0, BOOKS.length - 1);
  if (index !== activeIndex) selectBook(index, false);
  shell.dataset.shelfIndex = String(index);
  ensureShelfSurface(index + 2);
  ensureShelfSurface(index + 1);
  ensureShelfSurface(index);
  ensureShelfSurface(index - 1);
  ensureShelfSurface(index - 2);
}

function snapShelf() {
  state.shelfTarget = THREE.MathUtils.clamp(Math.round(state.shelfTarget), 0, BOOKS.length - 1);
  syncShelfSelection();
}

renderer.domElement.addEventListener('wheel', (event) => {
  if (state.view !== 'shelf') return;
  event.preventDefault();
  state.shelfTarget = THREE.MathUtils.clamp(state.shelfTarget + event.deltaY / 280, 0, BOOKS.length - 1);
  syncShelfSelection();
  window.clearTimeout(shelfSnapTimer);
  shelfSnapTimer = window.setTimeout(snapShelf, 110);
}, { passive: false });

renderer.domElement.addEventListener('pointermove', (event) => {
  if (state.view !== 'shelf') return;
  if (state.shelfPressed && event.pointerId === state.shelfPointerId) {
    const deltaY = event.clientY - state.shelfLastY;
    if (Math.abs(event.clientY - state.shelfStartY) > 6) {
      state.shelfDragging = true;
      state.shelfMoved = true;
      shell.dataset.shelfDragging = 'true';
    }
    if (state.shelfDragging) {
      state.shelfTarget = THREE.MathUtils.clamp(state.shelfTarget - deltaY / 145, 0, BOOKS.length - 1);
      syncShelfSelection();
    }
    state.shelfLastY = event.clientY;
    return;
  }
  state.shelfHoverIndex = shelfBookAt(event);
  renderer.domElement.style.cursor = state.shelfHoverIndex >= 0 ? 'pointer' : 'grab';
});

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (state.view !== 'shelf') return;
  state.shelfPressed = true;
  state.shelfDragging = false;
  state.shelfMoved = false;
  state.shelfPointerId = event.pointerId;
  state.shelfStartY = event.clientY;
  state.shelfLastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});

function releaseShelfPointer(event) {
  if (state.view !== 'shelf' || event.pointerId !== state.shelfPointerId) return;
  const clickedIndex = shelfBookAt(event);
  if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
  if (!state.shelfMoved && clickedIndex >= 0) {
    scrollShelfTo(clickedIndex);
    selectBook(clickedIndex, true);
  } else snapShelf();
  state.shelfPressed = false;
  state.shelfDragging = false;
  state.shelfPointerId = null;
  delete shell.dataset.shelfDragging;
};

renderer.domElement.addEventListener('pointerup', releaseShelfPointer);
renderer.domElement.addEventListener('pointercancel', releaseShelfPointer);
renderer.domElement.addEventListener('pointerleave', () => {
  if (!state.shelfPressed) {
    state.shelfHoverIndex = -1;
    renderer.domElement.style.cursor = 'grab';
  }
});

renderer.domElement.addEventListener('keydown', (event) => {
  if (state.view !== 'shelf') return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    scrollShelfTo(THREE.MathUtils.clamp(activeIndex + (event.key === 'ArrowDown' ? 1 : -1), 0, BOOKS.length - 1));
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    scrollShelfTo(event.key === 'Home' ? 0 : BOOKS.length - 1);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectBook(activeIndex, true);
  }
});

function goBack() {
  setView('shelf');
  hitTarget.focus({ preventScroll: true });
}
brand.addEventListener('click', goBack);
back.addEventListener('click', goBack);

rail.addEventListener('pointermove', (event) => {
  const bounds = railMarks.getBoundingClientRect();
  const relativeY = event.clientY - bounds.top;
  const firstBounds = marks[0].getBoundingClientRect();
  const lastBounds = marks.at(-1).getBoundingClientRect();
  const markSpacing = (lastBounds.top + lastBounds.height / 2 - (firstBounds.top + firstBounds.height / 2)) / (MARK_COUNT - 1);
  const magnetRadius = markSpacing * (MARK_COUNT - 3.5);
  let nearestIndex = activeIndex;
  let nearestDistance = Number.POSITIVE_INFINITY;
  marks.forEach((mark) => {
    const markBounds = mark.getBoundingClientRect();
    const markY = markBounds.top - bounds.top + markBounds.height / 2;
    const distance = Math.abs(relativeY - markY);
    const strength = Math.max(0, 1 - distance / magnetRadius);
    mark.style.setProperty('--magnet', strength.toFixed(3));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = Number(mark.dataset.index);
    }
  });
  showRailTitle(nearestIndex);
});
rail.addEventListener('pointerleave', () => {
  marks.forEach((mark) => mark.style.removeProperty('--magnet'));
  showRailTitle(activeIndex);
});
marks.forEach((mark, index) => {
  mark.addEventListener('focus', () => showRailTitle(index));
  mark.addEventListener('keydown', (event) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' '].includes(event.key)) return;
    if (event.key === 'Enter' || event.key === ' ') return;
    event.preventDefault();
    const targetIndex = event.key === 'Home' ? 0 : event.key === 'End' ? MARK_COUNT - 1
      : THREE.MathUtils.clamp(index + (event.key === 'ArrowDown' ? 1 : -1), 0, MARK_COUNT - 1);
    marks.forEach((item, itemIndex) => { item.tabIndex = itemIndex === targetIndex ? 0 : -1; });
    marks[targetIndex].focus();
  });
});

function resize() {
  const { width, height } = mount.getBoundingClientRect();
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = width < 600 ? 39 : 34;
  camera.position.z = width < 600 ? 13.6 : 12.5;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(mount);

const clock = new THREE.Clock();
function animate() {
  const delta = Math.min(clock.getDelta(), 1 / 30);
  if (state.view === 'detail' && !state.pressed && !state.reducedMotion) {
    state.orbit.x += state.orbitVelocity.x * delta;
    state.orbit.y += state.orbitVelocity.y * delta;
    state.orbitVelocity.multiplyScalar(Math.exp(-4.1 * delta));
    if (state.orbitVelocity.lengthSq() < 0.00001) state.orbitVelocity.set(0, 0);
  }
  const target = getTargets();
  const stiffness = state.reducedMotion ? 1000 : state.dragging ? 340 : 105;
  const damping = state.reducedMotion ? 100 : state.dragging ? 34 : 20;
  springVector(current.position, velocity.position, target.position, stiffness, damping, delta);
  springVector(current.rotation, velocity.rotation, target.rotation, stiffness, damping, delta);
  [current.scale, velocity.scale] = spring(current.scale, velocity.scale, target.scale, stiffness, damping, delta);
  book.position.copy(current.position);
  book.rotation.set(current.rotation.x, current.rotation.y, current.rotation.z);
  book.scale.setScalar(current.scale * MODEL_SCALE);
  shadow.position.x = current.position.x;
  shadow.material.opacity = state.view === 'detail' ? (shadow.userData.labOpacity ?? 0.12) : 0.07;

  [state.shelfPosition, state.shelfVelocity] = spring(
    state.shelfPosition,
    state.shelfVelocity,
    state.shelfTarget,
    state.reducedMotion ? 1000 : state.shelfDragging ? 190 : 82,
    state.reducedMotion ? 100 : state.shelfDragging ? 25 : 17,
    delta,
  );
  shelfItems.forEach((item, index) => {
    const distance = index - state.shelfPosition;
    const visible = Math.abs(distance) < 4.75;
    item.group.visible = visible;
    if (!visible) return;
    if (Math.abs(distance) < 3.8) ensureShelfSurface(index);
    const hovered = state.shelfHoverIndex === index && !state.shelfDragging;
    const targetTilt = -Math.PI / 2 + 0.024 + Math.sin(index * 1.71) * 0.012 + (hovered ? 0.048 : 0);
    const targetYaw = Math.sin(index * 0.93) * 0.012;
    const targetDepth = -Math.abs(distance) * 0.025 + (hovered ? 0.32 : 0);
    const targetScale = SHELF_SCALE * (hovered ? 1.035 : 1);
    item.group.position.x = 0.42 + Math.sin(index * 1.37) * 0.055;
    item.group.position.y = 2.05 - distance * SHELF_SPACING + (hovered ? 0.055 : 0);
    item.group.position.z = THREE.MathUtils.damp(item.group.position.z, targetDepth, 13, delta);
    item.group.rotation.x = THREE.MathUtils.damp(item.group.rotation.x, targetTilt, 12, delta);
    item.group.rotation.y = THREE.MathUtils.damp(item.group.rotation.y, targetYaw, 12, delta);
    item.group.rotation.z = Math.PI / 2;
    const scale = THREE.MathUtils.damp(item.group.scale.x, targetScale, 14, delta);
    item.group.scale.setScalar(scale);
  });
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

window.addEventListener('hashchange', () => {
  const id = decodeURIComponent(location.hash.slice(1));
  const index = BOOKS.findIndex((item) => item.id === id);
  if (index >= 0) {
    selectBook(index, false);
    setView('detail', false);
  } else {
    setView('shelf', false);
    if (location.hash) history.replaceState({ view: 'shelf' }, '', `${location.pathname}${location.search}`);
  }
});

updateBookContent();
requestAnimationFrame(() => showRailTitle(activeIndex));
shaderLabController = createShaderLab({
  books: BOOKS,
  renderer,
  shadow,
  keyLight,
  getActiveBook: () => activeBook,
  getMaterialsForBook,
  onBookChange: (index) => {
    if (state.view === 'shelf') scrollShelfTo(index, true);
    else selectBook(index, false);
  },
});
if (import.meta.env.DEV) window.__shaderLab = shaderLabController;
applyBookSurface(activeBook);
loadInitialShelf();
if (hashIndex >= 0) setView('detail', false);
else {
  setView('shelf', false);
  if (location.hash) history.replaceState({ view: 'shelf' }, '', `${location.pathname}${location.search}`);
}
resize();
animate();
