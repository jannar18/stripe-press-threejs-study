export const ATLAS = {
  // Stripe Press's public sheets reserve the lower 80% for the complete
  // jacket wrap: back, spine, then front. The upper strip contains unrelated
  // production swatches, so cover joints and wrapped board edges sample a
  // narrow, quiet strip of the jacket itself instead of that white stock.
  front: [0.535, 0.0, 0.465, 0.798],
  back: [0.0, 0.0, 0.465, 0.798],
  spine: [0.465, 0.0, 0.07, 0.798],
  foreEdge: [0.0, 0.802, 0.145, 0.195],
  headTail: [0.15, 0.802, 0.37, 0.195],
  boardEdge: [0.452, 0.05, 0.006, 0.70],
  joint: [0.452, 0.05, 0.006, 0.70],
  hidden: [0.15, 0.802, 0.37, 0.195],
};

export function atlasUv(region, x, y) {
  const [u, v, width, height] = ATLAS[region];
  return [
    u + Math.min(1, Math.max(0, x)) * width,
    v + Math.min(1, Math.max(0, y)) * height,
  ];
}
