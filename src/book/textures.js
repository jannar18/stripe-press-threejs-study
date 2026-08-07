import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RGBAFormat,
  SRGBColorSpace,
  TextureLoader,
  UnsignedByteType,
} from 'three';

function dataTexture(rgba, color = false) {
  const texture = new DataTexture(new Uint8Array(rgba), 1, 1, RGBAFormat, UnsignedByteType);
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

async function loadTexture(loader, url, fallback, color, renderer) {
  if (!url) return fallback;
  const texture = await loader.loadAsync(url);
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  // Preserve jacket typography and cloth grain when a book is viewed at the
  // shallow shelf and drag angles used throughout the experience.
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

export async function loadBookTextures(maps, renderer) {
  const loader = new TextureLoader();
  const neutralColor = dataTexture([160, 160, 160, 255], true);
  const neutralHeight = dataTexture([128, 128, 128, 255]);
  const emptyMask = dataTexture([0, 0, 0, 255]);
  const owned = new Set();
  const track = (texture, fallback) => {
    if (texture !== fallback) owned.add(texture);
    return texture;
  };
  const [diffuse, diffuseOverlay, substrateHeight, customHeight, foil, gloss, glitter] = await Promise.all([
    loadTexture(loader, maps.diffuse, neutralColor, true, renderer).then((texture) => track(texture, neutralColor)),
    loadTexture(loader, maps.diffuseOverlay, neutralColor, true, renderer).then((texture) => track(texture, neutralColor)),
    loadTexture(loader, maps.substrateHeight, neutralHeight, false, renderer).then((texture) => track(texture, neutralHeight)),
    loadTexture(loader, maps.customHeight, neutralHeight, false, renderer).then((texture) => track(texture, neutralHeight)),
    loadTexture(loader, maps.foil, emptyMask, false, renderer).then((texture) => track(texture, emptyMask)),
    loadTexture(loader, maps.gloss, emptyMask, false, renderer).then((texture) => track(texture, emptyMask)),
    loadTexture(loader, maps.glitter, emptyMask, false, renderer).then((texture) => track(texture, emptyMask)),
  ]);
  return {
    diffuse, diffuseOverlay, substrateHeight, customHeight, foil, gloss, glitter,
    dispose() {
      owned.forEach((texture) => texture.dispose());
      neutralColor.dispose();
      neutralHeight.dispose();
      emptyMask.dispose();
    },
  };
}
