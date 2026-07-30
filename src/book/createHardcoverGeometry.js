import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atlasUv } from './atlas.js';

const BASE_THICKNESS = 3.4;
const COVER_HEIGHT = 23.6;
const COVER_WIDTH = 15.8;
const PAGE_HEIGHT = 22.8;
const PAGE_WIDTH = 15.1;
const PAGE_THICKNESS = 2.8;
const clamp01 = (value) => Math.min(1, Math.max(0, value));

function spineGeometry(height = COVER_HEIGHT - 0.15, segmentsX = 32, segmentsY = 5) {
  const halfX = BASE_THICKNESS / 2;
  const halfY = height / 2;
  const positions = [];
  const indices = [];
  const uvs = [];

  for (let yIndex = 0; yIndex <= segmentsY; yIndex += 1) {
    const v = yIndex / segmentsY;
    const y = -halfY + v * height;
    const endBulge = Math.abs(v - 0.5) ** 8 * 0.085 * 256;
    for (let xIndex = 0; xIndex <= segmentsX; xIndex += 1) {
      const u = xIndex / segmentsX;
      const x = -halfX + u * BASE_THICKNESS;
      const normalized = x / halfX;
      const crown = (1 - normalized * normalized) * 0.24;
      positions.push(x, y, -COVER_WIDTH / 2 - crown - endBulge);
      // The public jacket sheets run the spine from head to tail, opposite
      // the geometry's local Y direction. Flip V so shelf copy is readable.
      uvs.push(...atlasUv('spine', u, 1 - v));
    }
  }
  for (let yIndex = 0; yIndex < segmentsY; yIndex += 1) {
    for (let xIndex = 0; xIndex < segmentsX; xIndex += 1) {
      const a = yIndex * (segmentsX + 1) + xIndex;
      const b = a + 1;
      const c = a + segmentsX + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function remapUv(geometry, options) {
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uvs = new Float32Array(positions.count * 2);
  const center = options.center ?? new Vector3();
  const dimensions = options.dimensions ?? new Vector3(BASE_THICKNESS, COVER_HEIGHT, COVER_WIDTH);

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const ny = normals.getY(index);
    const nz = normals.getZ(index);
    const localX = clamp01((x - center.x) / dimensions.x + 0.5);
    const localY = clamp01((y - center.y) / dimensions.y + 0.5);
    const localZ = clamp01((z - center.z) / dimensions.z + 0.5);
    let region = 'hidden';
    let mappedX = localZ;
    let mappedY = localY;

    if (options.kind === 'board') {
      if (options.artwork) {
        region = options.boardSide === options.frontBoardSide ? 'front' : 'back';
        mappedX = options.boardSide === 1 ? 1 - localZ : localZ;
      } else {
        region = 'boardEdge';
        mappedX = Math.abs(ny) > 0.72 ? localZ : localY;
        mappedY = Math.abs(ny) > 0.72 ? localX : localZ;
      }
    } else if (options.kind === 'page') {
      if (nz > 0.7) {
        region = 'foreEdge';
        mappedX = localX;
      } else if (Math.abs(ny) > 0.7) {
        region = 'headTail';
        mappedX = localZ;
        mappedY = localX;
      }
    } else if (options.kind === 'joint') {
      region = 'joint';
    } else if (options.kind === 'headcap') {
      region = 'spine';
      mappedX = localX;
      mappedY = localZ;
    }
    const uv = atlasUv(region, mappedX, mappedY);
    uvs[index * 2] = uv[0];
    uvs[index * 2 + 1] = uv[1];
  }
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
}

function annotate(geometry, options) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const { center, dimensions } = options;
  if (center && dimensions && ['board', 'page', 'joint'].includes(options.kind)) {
    const positions = nonIndexed.getAttribute('position');
    const normals = nonIndexed.getAttribute('normal');
    const half = dimensions.clone().multiplyScalar(0.5);
    const epsilon = 0.0005;
    for (let triangle = 0; triangle < positions.count; triangle += 3) {
      const coordinates = [triangle, triangle + 1, triangle + 2].map((index) => [
        positions.getX(index), positions.getY(index), positions.getZ(index),
      ]);
      const axes = [
        { component: 0, value: center.x, half: half.x, normal: new Vector3(1, 0, 0) },
        { component: 1, value: center.y, half: half.y, normal: new Vector3(0, 1, 0) },
        { component: 2, value: center.z, half: half.z, normal: new Vector3(0, 0, 1) },
      ];
      for (const axis of axes) {
        const values = coordinates.map((coordinate) => coordinate[axis.component]);
        const faceValue = values[0];
        if (Math.max(...values) - Math.min(...values) < epsilon && Math.abs(Math.abs(faceValue - axis.value) - axis.half) < epsilon) {
          const direction = Math.sign(faceValue - axis.value);
          for (let vertex = triangle; vertex < triangle + 3; vertex += 1) {
            normals.setXYZ(vertex, axis.normal.x * direction, axis.normal.y * direction, axis.normal.z * direction);
          }
          break;
        }
      }
    }
    normals.needsUpdate = true;
  }
  if (options.kind !== 'spine') remapUv(nonIndexed, options);
  const positions = nonIndexed.getAttribute('position');
  const side = new Float32Array(positions.count);
  const surface = new Float32Array(positions.count);
  const surfaceId = { board: 0, page: 1, spine: 0, joint: 2, headcap: 3 };

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    if (options.kind === 'board' || options.kind === 'joint') side[index] = options.boardSide ?? Math.sign(x);
    else if (options.kind === 'page' || options.kind === 'headcap') side[index] = Math.sign(x);
    else {
      const influence = clamp01((Math.abs(x) / (BASE_THICKNESS / 2) - 0.42) / 0.58);
      side[index] = Math.sign(x) * influence * influence * (3 - 2 * influence);
    }
    surface[index] = surfaceId[options.kind];
  }
  nonIndexed.setAttribute('aThicknessSide', new BufferAttribute(side, 1));
  nonIndexed.setAttribute('aSurface', new BufferAttribute(surface, 1));
  return nonIndexed;
}

function box(width, height, depth, position, options, radius = 0.05) {
  const beveledPrism = () => {
    const bevelSize = Math.min(radius * 0.34, height * 0.18, depth * 0.18);
    const bevelThickness = Math.min(radius * 0.34, width * 0.18);
    const shapeWidth = Math.max(0.001, depth - bevelSize * 2);
    const shapeHeight = Math.max(0.001, height - bevelSize * 2);
    const corner = Math.min(Math.max(0.001, radius - bevelSize), shapeWidth * 0.24, shapeHeight * 0.24);
    const halfWidth = shapeWidth / 2;
    const halfHeight = shapeHeight / 2;
    const shape = new Shape();
    shape.moveTo(-halfWidth + corner, -halfHeight);
    shape.lineTo(halfWidth - corner, -halfHeight);
    shape.quadraticCurveTo(halfWidth, -halfHeight, halfWidth, -halfHeight + corner);
    shape.lineTo(halfWidth, halfHeight - corner);
    shape.quadraticCurveTo(halfWidth, halfHeight, halfWidth - corner, halfHeight);
    shape.lineTo(-halfWidth + corner, halfHeight);
    shape.quadraticCurveTo(-halfWidth, halfHeight, -halfWidth, halfHeight - corner);
    shape.lineTo(-halfWidth, -halfHeight + corner);
    shape.quadraticCurveTo(-halfWidth, -halfHeight, -halfWidth + corner, -halfHeight);
    const prism = new ExtrudeGeometry(shape, {
      depth: Math.max(0.001, width - bevelThickness * 2), steps: 1, curveSegments: 3,
      bevelEnabled: true, bevelSegments: 2, bevelSize, bevelThickness,
    });
    prism.center();
    prism.rotateY(Math.PI / 2);
    return prism;
  };
  const geometry = radius > 0 ? beveledPrism() : new BoxGeometry(width, height, depth);
  geometry.translate(position.x, position.y, position.z);
  return annotate(geometry, { ...options, center: position, dimensions: new Vector3(width, height, depth) });
}

export function createHardcoverGeometry({ frontBoardSide = -1 } = {}) {
  const boardCenterX = PAGE_THICKNESS / 2 + 0.1 + 0.125;
  const parts = [
    box(PAGE_THICKNESS, PAGE_HEIGHT, PAGE_WIDTH, new Vector3(0, 0, 0.16), { kind: 'page' }, 0.075),
  ];
  for (const boardSide of [-1, 1]) {
    const x = boardSide * boardCenterX;
    parts.push(
      box(0.25, COVER_HEIGHT, 0.62, new Vector3(x, 0, -7.59), { kind: 'board', boardSide }, 0.09),
      box(0.16, COVER_HEIGHT - 0.12, 0.46, new Vector3(x - boardSide * 0.045, 0, -7.04), { kind: 'board', boardSide }, 0.055),
      box(0.25, COVER_HEIGHT, 14.72, new Vector3(x, 0, 0.54), {
        kind: 'board', boardSide, artwork: true, frontBoardSide,
      }, 0.095),
      box(0.055, PAGE_HEIGHT + 0.08, PAGE_WIDTH + 0.08, new Vector3(boardSide * 1.455, 0, 0.16), { kind: 'joint', boardSide }, 0.018),
    );
  }
  parts.push(annotate(spineGeometry(), { kind: 'spine' }));
  for (const y of [-11.72, 11.72]) {
    parts.push(
      box(BASE_THICKNESS - 0.16, 0.19, 0.28, new Vector3(0, y, -7.96), { kind: 'headcap' }, 0.075),
      box(BASE_THICKNESS - 0.22, 0.085, 0.68, new Vector3(0, y, -7.62), { kind: 'headcap' }, 0.038),
    );
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('Unable to merge hardcover geometry');
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  merged.name = 'ReusableHardcoverGeometry';
  parts.forEach((part) => part.dispose());
  return merged;
}
