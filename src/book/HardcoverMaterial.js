import { Color, ShaderMaterial, Vector3 } from 'three';

export const DEFAULT_SHADER_LIGHTING = Object.freeze({
  baseBrightness: 1,
  shadowLift: 0.022,
  ambientStrength: 0.93,
  keyDiffuse: 0.42,
  fillDiffuse: 0.18,
  lightFloor: 0.9,
  lightCeiling: 1.18,
  baseSpecularStrength: 1,
  reflectionNormalInfluence: 0.3,
  foilNormalInfluence: 0.14,
  outputCeiling: 1.18,
  keyPosition: [-6.8, 5.2, 7.5],
  fillPosition: [6.2, -1, 5.5],
  debugMode: 0,
});

const vertexShader = /* glsl */ `
  attribute float aThicknessSide;
  attribute float aSurface;
  uniform float uThicknessDelta;
  varying vec2 vUv;
  varying vec3 vModelPosition;
  varying vec3 vModelNormal;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  varying float vSurface;

  void main() {
    vec3 transformed = position;
    transformed.x += uThicknessDelta * aThicknessSide;
    vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
    vUv = uv;
    vModelPosition = transformed;
    vModelNormal = normal;
    vWorldPosition = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vSurface = aSurface;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uDiffuse;
  uniform sampler2D uSubstrateHeight;
  uniform sampler2D uCustomHeight;
  uniform sampler2D uFoil;
  uniform sampler2D uGloss;
  uniform sampler2D uGlitter;
  uniform vec3 uFoilColor;
  uniform vec3 uStageColor;
  uniform vec3 uCameraPosition;
  uniform float uClothBump;
  uniform float uCustomBump;
  uniform float uFoilStrength;
  uniform float uFoilSpecular;
  uniform float uGlossStrength;
  uniform float uGlitterStrength;
  uniform float uRoughness;
  uniform float uBaseBrightness;
  uniform float uShadowLift;
  uniform float uAmbientStrength;
  uniform float uKeyDiffuse;
  uniform float uFillDiffuse;
  uniform float uLightFloor;
  uniform float uLightCeiling;
  uniform float uBaseSpecularStrength;
  uniform float uReflectionNormalInfluence;
  uniform float uFoilNormalInfluence;
  uniform float uOutputCeiling;
  uniform vec3 uKeyPosition;
  uniform vec3 uFillPosition;
  uniform float uDebugMode;
  varying vec2 vUv;
  varying vec3 vModelPosition;
  varying vec3 vModelNormal;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  varying float vSurface;

  vec3 perturbNormalArb(vec3 surfacePosition, vec3 surfaceNormal, vec2 gradient) {
    vec3 sigmaX = dFdx(surfacePosition);
    vec3 sigmaY = dFdy(surfacePosition);
    vec3 r1 = cross(sigmaY, surfaceNormal);
    vec3 r2 = cross(surfaceNormal, sigmaX);
    float determinant = dot(sigmaX, r1);
    vec3 grad = sign(determinant) * (gradient.x * r1 + gradient.y * r2);
    return normalize(abs(determinant) * surfaceNormal - grad);
  }

  float clampUnit(float value) { return clamp(value, 0.0, 1.0); }

  vec3 pointDiffuse(vec3 lightPosition, vec3 lightColor, float intensity, vec3 normal) {
    vec3 lightVector = lightPosition - vWorldPosition;
    vec3 lightDirection = normalize(lightVector);
    float diffuse = max(dot(normal, lightDirection), 0.0);
    float attenuation = 1.0 / (1.0 + length(lightVector) * 0.035);
    return lightColor * intensity * attenuation * diffuse;
  }

  float pointSpecular(vec3 lightPosition, float intensity, vec3 normal,
    vec3 viewDirection, float specularPower, float specularStrength) {
    vec3 lightVector = lightPosition - vWorldPosition;
    vec3 lightDirection = normalize(lightVector);
    vec3 halfDirection = normalize(lightDirection + viewDirection);
    float specular = pow(max(dot(normal, halfDirection), 0.0), specularPower) * specularStrength;
    float attenuation = 1.0 / (1.0 + length(lightVector) * 0.035);
    return intensity * attenuation * specular;
  }

  void main() {
    vec4 atlas = texture2D(uDiffuse, vUv);
    float paperSurface = step(0.5, vSurface) * (1.0 - step(1.5, vSurface));
    float coverSurface = 1.0 - paperSurface;
    float foilMask = texture2D(uFoil, vUv).r * uFoilStrength * coverSurface;
    float glossMask = texture2D(uGloss, vUv).r * uGlossStrength * coverSurface;
    float glitterSample = texture2D(uGlitter, fract(vUv * 29.0)).r;
    float glitterMask = glitterSample * uGlitterStrength * (1.0 - step(0.5, vSurface));
    float finishMask = clampUnit(max(foilMask, max(glossMask, glitterMask)));
    float substrate = texture2D(uSubstrateHeight, vUv).r - 0.5;
    float custom = texture2D(uCustomHeight, vUv).r - 0.5;
    // Substrate maps describe very fine cloth/paper grain. Keep that relief
    // tactile without letting every thread behave like a polished ridge.
    // Book-specific embossing remains at full strength.
    float coverHeight = substrate * uClothBump * 0.68 * (1.0 - finishMask) + custom * uCustomBump;
    float sheetWave = sin(vModelPosition.x * 18.0);
    float pageHeight = sheetWave * 0.00015;
    float height = mix(coverHeight, pageHeight, paperSurface);
    // Preserve the full cloth and embossing relief for diffuse shading. A
    // separately softened normal drives reflective terms, so texture detail
    // stays crisp without bringing the former glare spikes back.
    vec3 geometricNormal = normalize(vWorldNormal);
    vec2 gradient = vec2(dFdx(height), dFdy(height)) * 42.0;
    vec3 normal = perturbNormalArb(vWorldPosition, geometricNormal, gradient);
    vec3 reflectionNormal = normalize(mix(geometricNormal, normal, uReflectionNormalInfluence));
    // Foil is smoother than the substrate it is stamped onto. A calmer normal
    // lets its highlight read as a continuous metallic vein instead of noise.
    vec3 foilNormal = normalize(mix(geometricNormal, normal, uFoilNormalInfluence));
    vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);

    float sweep = 0.5 + 0.5 * sin(dot(reflect(-viewDirection, foilNormal),
      normalize(vec3(0.31, 0.82, 0.47))) * 19.0 + vUv.y * 7.0);
    vec3 foilColor = uFoilColor * mix(0.82, 1.12, sweep) + vec3(0.012 * sweep);
    vec3 baseColor = mix(atlas.rgb, foilColor, clampUnit(foilMask));

    // Pages are defined in model space so bevel triangles and atlas seams can
    // never pull jacket artwork into the page block. Every sheet is a plane
    // of constant local X, so this direction stays correct on every edge.
    float sheetFine = 0.5 + 0.5 * sin(vModelPosition.x * 18.0);
    float sheetCoarse = 0.5 + 0.5 * sin(vModelPosition.x * 5.5 + 0.7);
    float endPaper = step(0.72, abs(vModelNormal.x));
    float fiber = 0.97 - sheetFine * 0.012 - sheetCoarse * 0.006;
    fiber = mix(fiber, 0.935, endPaper);
    vec3 paperColor = vec3(0.86, 0.845, 0.79) * fiber;
    baseColor = mix(baseColor, paperColor, paperSurface);
    baseColor *= mix(uBaseBrightness, 1.0, paperSurface);

    if (uDebugMode > 0.5) {
      vec3 debugColor = atlas.rgb;
      if (uDebugMode > 1.5 && uDebugMode < 2.5) debugColor = vec3(texture2D(uFoil, vUv).r);
      if (uDebugMode > 2.5 && uDebugMode < 3.5) debugColor = vec3(texture2D(uGloss, vUv).r);
      if (uDebugMode > 3.5) debugColor = vec3(clamp(height * 12.0 + 0.5, 0.0, 1.0));
      gl_FragColor = vec4(debugColor, 1.0);
      return;
    }

    float roughness = mix(uRoughness, 0.9, paperSurface);
    float glossPolish = clampUnit(glossMask);
    float specularPower = mix(20.0, 112.0, glossPolish);
    float specularStrength = mix(0.035 * (1.0 - roughness), 0.20, glossPolish);

    vec3 diffuseLight = vec3(uAmbientStrength);
    diffuseLight += pointDiffuse(uKeyPosition, mix(vec3(1.0), uStageColor, 0.08),
      uKeyDiffuse, normal);
    diffuseLight += pointDiffuse(uFillPosition, vec3(0.72, 0.82, 1.0),
      uFillDiffuse, normal);
    float lightLow = min(uLightFloor, uLightCeiling);
    float lightHigh = max(uLightFloor, uLightCeiling);
    diffuseLight = clamp(diffuseLight, vec3(lightLow), vec3(lightHigh));

    float keySpecular = pointSpecular(uKeyPosition, 0.52, reflectionNormal, viewDirection,
      specularPower, specularStrength);
    float fillSpecular = pointSpecular(uFillPosition, 0.24, reflectionNormal, viewDirection,
      specularPower, specularStrength);
    float baseSpecularEnergy = min((keySpecular + fillSpecular) * uBaseSpecularStrength, 0.10);

    float foilPower = mix(48.0, 92.0, clampUnit(uFoilSpecular * 0.5));
    float foilKey = pointSpecular(uKeyPosition, 0.78, foilNormal, viewDirection,
      foilPower, 0.34 * uFoilSpecular);
    float foilFill = pointSpecular(uFillPosition, 0.42, foilNormal, viewDirection,
      foilPower, 0.22 * uFoilSpecular);
    float foilSweep = pow(sweep, 5.0) * 0.075 * uFoilSpecular;
    float foilSpecularEnergy = min(foilMask * (foilKey + foilFill + foilSweep), 0.34);
    vec3 specularColor = vec3(0.97) * baseSpecularEnergy
      + mix(uFoilColor, vec3(1.0, 0.96, 0.82), 0.42) * foilSpecularEnergy;

    float clearcoat = pow(max(dot(reflect(-viewDirection, reflectionNormal), normalize(vec3(0.2, 0.75, 0.62))), 0.0), 96.0);
    vec3 varnish = vec3(min(clearcoat * glossMask * 0.20, 0.11));
    float sparkle = pow(glitterSample, 5.0) * pow(max(dot(reflectionNormal, viewDirection), 0.0), 18.0);
    vec3 glitter = vec3(1.0, 0.89, 0.63) * min(sparkle * uGlitterStrength * 0.62, 0.10);

    // Lift only the deepest printed shadows. This retains black ink and dark
    // cloth while preventing them from collapsing into the stage background.
    float baseLuminance = dot(baseColor, vec3(0.2126, 0.7152, 0.0722));
    float shadowWeight = 1.0 - smoothstep(0.025, 0.18, baseLuminance);
    baseColor += (vec3(1.0) - baseColor) * shadowWeight * uShadowLift;

    vec3 finalColor = baseColor * diffuseLight + specularColor + varnish + glitter;
    // Neutral tone mapping supplies the final display shoulder; this material
    // ceiling keeps unusually strong foil masks from feeding it blown values.
    finalColor = min(finalColor, vec3(uOutputCeiling));
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function createHardcoverMaterial(book, textures, cameraPosition) {
  return new ShaderMaterial({
    name: `HardcoverMaterial:${book.id}`,
    vertexShader,
    fragmentShader,
    transparent: false,
    uniforms: {
      uDiffuse: { value: textures.diffuse },
      uSubstrateHeight: { value: textures.substrateHeight },
      uCustomHeight: { value: textures.customHeight },
      uFoil: { value: textures.foil },
      uGloss: { value: textures.gloss },
      uGlitter: { value: textures.glitter },
      uFoilColor: { value: new Color(book.palette.foilColor ?? book.palette.color) },
      uStageColor: { value: new Color(book.palette.backgroundColor) },
      uCameraPosition: { value: cameraPosition },
      uThicknessDelta: { value: (book.thickness - 3.4) / 2 },
      uClothBump: { value: book.surface.clothBump },
      uCustomBump: { value: book.surface.customBump },
      uFoilStrength: { value: book.surface.foilStrength },
      uFoilSpecular: { value: book.surface.foilSpecular },
      uGlossStrength: { value: book.surface.glossStrength },
      uGlitterStrength: { value: book.surface.glitterStrength },
      uRoughness: { value: book.surface.roughness },
      uBaseBrightness: { value: DEFAULT_SHADER_LIGHTING.baseBrightness },
      uShadowLift: { value: DEFAULT_SHADER_LIGHTING.shadowLift },
      uAmbientStrength: { value: DEFAULT_SHADER_LIGHTING.ambientStrength },
      uKeyDiffuse: { value: DEFAULT_SHADER_LIGHTING.keyDiffuse },
      uFillDiffuse: { value: DEFAULT_SHADER_LIGHTING.fillDiffuse },
      uLightFloor: { value: DEFAULT_SHADER_LIGHTING.lightFloor },
      uLightCeiling: { value: DEFAULT_SHADER_LIGHTING.lightCeiling },
      uBaseSpecularStrength: { value: DEFAULT_SHADER_LIGHTING.baseSpecularStrength },
      uReflectionNormalInfluence: { value: DEFAULT_SHADER_LIGHTING.reflectionNormalInfluence },
      uFoilNormalInfluence: { value: DEFAULT_SHADER_LIGHTING.foilNormalInfluence },
      uOutputCeiling: { value: DEFAULT_SHADER_LIGHTING.outputCeiling },
      uKeyPosition: { value: new Vector3(...DEFAULT_SHADER_LIGHTING.keyPosition) },
      uFillPosition: { value: new Vector3(...DEFAULT_SHADER_LIGHTING.fillPosition) },
      uDebugMode: { value: DEFAULT_SHADER_LIGHTING.debugMode },
    },
  });
}
