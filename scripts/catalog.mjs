import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';

export const urlPath = value => value.split('/').map(encodeURIComponent).join('/');

async function walk(directory, prefix = '') {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const results = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
    const relative = prefix + entry.name;
    if (entry.isDirectory()) results.push(...await walk(path.join(directory, entry.name), relative + '/'));
    else if (entry.isFile() && /\.mp3$/i.test(entry.name)) results.push(relative);
  }
  return results;
}
function safeImage(value) {
  return typeof value === 'string' && value.startsWith('images/') && !value.split('/').some(part => part === '..') && !value.includes('\\') && !value.includes('?') && !value.includes('#');
}
export async function createCatalog(root) {
  let config = { sounds: [] };
  try { config = JSON.parse(await readFile(path.join(root, 'sounds.config.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw new Error(`Invalid sounds.config.json: ${error.message}`); }
  if (!Array.isArray(config.sounds)) throw new Error('sounds.config.json must contain a sounds array.');
  const entries = await walk(path.join(root, 'audio'));
  entries.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const catalog = [];
  for (const file of entries) {
    const overrides = config.sounds.find(sound => sound.file === file) || {};
    if (overrides.gain !== undefined && (!Number.isFinite(overrides.gain) || overrides.gain <= 0 || overrides.gain > 4)) {
      throw new Error(`Gain for ${file} must be a number greater than 0 and at most 4.`);
    }
    const stem = file.replace(/\.mp3$/i, '');
    let image = 'images/default.svg';
    if (overrides.image) {
      if (!safeImage(overrides.image)) throw new Error(`Image for ${file} must be a relative path inside images/.`);
      await access(path.join(root, overrides.image));
      image = overrides.image;
    } else {
      for (const extension of ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'svg']) {
        try { await access(path.join(root, `images/${stem}.${extension}`)); image = `images/${stem}.${extension}`; break; } catch { /* Try next image format. */ }
      }
    }
    const inferredName = path.posix.basename(stem).replace(/[-_]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
    catalog.push({ id: `audio:${file}`, name: typeof overrides.name === 'string' && overrides.name.trim() ? overrides.name.trim() : inferredName, src: urlPath(`audio/${file}`), image: urlPath(image), ...(typeof overrides.category === 'string' ? { category: overrides.category } : {}), ...(overrides.gain !== undefined ? { gain: overrides.gain } : {}) });
  }
  return catalog;
}
