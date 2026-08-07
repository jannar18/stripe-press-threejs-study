import { BufferAttribute } from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import hardcoverSource from './assets/stripe-hardcover.obj?raw';

export const HARDCOVER_MODEL_THICKNESS = 3.374;

function prepareGeometry() {
  const root = new OBJLoader().parse(hardcoverSource);
  const mesh = root.getObjectByName('book');
  if (!mesh?.isMesh) throw new Error('The hardcover reference mesh is missing its book surface');

  const geometry = mesh.geometry.toNonIndexed();
  const positions = geometry.getAttribute('position');
  const uvs = geometry.getAttribute('uv');
  const thicknessSide = new Float32Array(positions.count);
  const surface = new Float32Array(positions.count);

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    thicknessSide[index] = x > 1 ? 1 : x < -1 ? -1 : 0;
    // Stripe's jacket sheet keeps the cover wrap in its lower 80% and the
    // page block in the upper strip. The production UVs never mix the two
    // regions within a face, which makes this a stable material boundary.
    surface[index] = uvs.getY(index) > 0.8 ? 1 : 0;
  }

  geometry.setAttribute('aThicknessSide', new BufferAttribute(thicknessSide, 1));
  geometry.setAttribute('aSurface', new BufferAttribute(surface, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.name = 'StripePressHardcoverGeometry';
  return geometry;
}

const referenceGeometry = prepareGeometry();

export function createHardcoverGeometry() {
  return referenceGeometry.clone();
}
