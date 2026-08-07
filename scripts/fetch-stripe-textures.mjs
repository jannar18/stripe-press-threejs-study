import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outputDirectory = resolve(here, '../public/textures/stripe');
const canvasBundle = 'https://b.stripecdn.com/mkt-statics-srv/assets/v1-chunk-SKNY42N2.js';
const textureWidth = '1920';

const required = new Set([
  'PCA_diffuse', 'PCA_bump', 'PCA_foil', 'MOE_diffuse', 'MOE_bump', 'MOE_foil',
  'OOE_diffuse', 'OOE_bump', 'OOE_foil', 'SCALING_diffuse', 'SCALING_bump', 'SCALING_foil',
  'BOOM_diffuse', 'BOOM_bump', 'BOOM_foil', 'SP_diffuse', 'SP_bump', 'SP_foil', 'SP_gloss',
  'POTA_diffuse', 'POTA_bump', 'POTA_foil', 'POTA_gloss', 'WIMFC_diffuse', 'WIMFC_bump', 'WIMFC_foil',
  'TBS_diffuse', 'TBS_bump', 'TBS_foil', 'SF_diffuse', 'SF_bump', 'SF_foil',
  'WIP_diffuse', 'WIP_bump', 'TADSE_diffuse', 'TADSE_bump', 'TADSE_foil',
  'POP_diffuse', 'POP_bump', 'GT_diffuse', 'GT_bump', 'GT_foil',
  'AEP_diffuse', 'AEP_bump', 'AEP_foil', 'ROTP_diffuse', 'ROTP_bump', 'ROTP_foil',
  'SA_diffuse', 'SA_bump', 'SA_foil', 'TDM_diffuse', 'TDM_bump', 'TDM_foil',
  'HGH_diffuse', 'HGH_bump', 'shared_bump_none', 'shared_bump_paper',
  'shared_bump_buckram', 'shared_diffuse_overlay', 'shared_glitter',
]);

async function fetchOrThrow(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return response;
}

await mkdir(outputDirectory, { recursive: true });
const bundle = await (await fetchOrThrow(canvasBundle)).text();
const entries = new Map();
for (const match of bundle.matchAll(/\{name:"([^"]+)",path:`([^`]+)`/g)) {
  const [, name, template] = match;
  if (!required.has(name)) continue;
  const source = template
    .replaceAll('${u}', 'webp')
    .replaceAll('${d}', '92')
    .replaceAll('${r}', textureWidth);
  const url = new URL(source.replace('?&', '?'));
  url.search = '';
  url.searchParams.set('fm', 'webp');
  url.searchParams.set('q', name.includes('diffuse') ? '92' : '100');
  url.searchParams.set('w', textureWidth);
  entries.set(name, url.href);
}

const missing = [...required].filter((name) => !entries.has(name));
if (missing.length) throw new Error(`Texture URLs not found: ${missing.join(', ')}`);

let completed = 0;
await Promise.all([...entries].map(async ([name, url]) => {
  const response = await fetchOrThrow(url);
  const bytes = new Uint8Array(await response.arrayBuffer());
  await writeFile(resolve(outputDirectory, `${name}.webp`), bytes);
  completed += 1;
  process.stdout.write(`\rDownloaded ${completed}/${entries.size} official texture maps`);
}));
process.stdout.write('\n');

await writeFile(
  resolve(outputDirectory, 'sources.json'),
  `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`,
);
