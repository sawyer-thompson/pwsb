import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCatalog } from './catalog.mjs';
export const root = fileURLToPath(new URL('../', import.meta.url));
export async function prepare() {
  const catalog = await createCatalog(root);
  await writeFile(path.join(root, 'sounds.json'), JSON.stringify(catalog, null, 2) + '\n');
  return catalog;
}
export async function build() {
  const catalog = await prepare();
  const output = path.join(root, 'dist');
  // The deletion target is the fixed build-output directory under this project.
  if (path.dirname(output) !== path.resolve(root)) throw new Error('Unsafe output path');
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  for (const name of ['index.html', 'styles.css', 'app.js', 'sounds.json', '.nojekyll', 'images', 'fonts', 'audio']) {
    await cp(path.join(root, name), path.join(output, name), { recursive: true });
  }
  console.log(`Built PWSB with ${catalog.length} sounds → dist/`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
