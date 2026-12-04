import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCatalog } from '../scripts/catalog.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pwsb-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'audio'));
  await mkdir(path.join(root, 'images'));
  return root;
}
test('an empty audio folder stays empty without demo sounds', async t => {
  const root = await fixture(t);
  assert.deepEqual(await createCatalog(root), []);
});
test('MP3 drops derive names and automatically pair images', async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'audio/vine-boom.mp3'), 'test audio');
  await writeFile(path.join(root, 'images/vine-boom.jpg'), 'test image');
  await writeFile(path.join(root, 'audio/README.md'), 'not audio');
  const catalog = await createCatalog(root);
  assert.deepEqual(catalog, [{ id: 'audio:vine-boom.mp3', name: 'Vine Boom', src: 'audio/vine-boom.mp3', image: 'images/vine-boom.jpg' }]);
});
test('spaces, unicode, #, and nested MP3 paths remain deployable below /PWSB/', async t => {
  const root = await fixture(t);
  await mkdir(path.join(root, 'audio/friends'));
  await writeFile(path.join(root, 'audio/friends/oh #no é.MP3'), 'test audio');
  const [sound] = await createCatalog(root);
  assert.equal(sound.src, 'audio/friends/oh%20%23no%20%C3%A9.MP3');
  assert.equal(new URL(sound.src, 'https://example.github.io/PWSB/').pathname, '/PWSB/audio/friends/oh%20%23no%20%C3%A9.MP3');
  assert.equal(sound.image, 'images/default.svg');
});
test('custom metadata overrides names and images without changing audio IDs', async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'audio/a.mp3'), 'test audio');
  await writeFile(path.join(root, 'images/custom.png'), 'test image');
  await writeFile(path.join(root, 'sounds.config.json'), JSON.stringify({ sounds: [{ file: 'a.mp3', name: 'The Inside Joke', image: 'images/custom.png', category: 'The group', gain: 1.4 }] }));
  const [sound] = await createCatalog(root);
  assert.equal(sound.id, 'audio:a.mp3');
  assert.equal(sound.name, 'The Inside Joke');
  assert.equal(sound.image, 'images/custom.png');
  assert.equal(sound.category, 'The group');
  assert.equal(sound.gain, 1.4);
});
test('invalid metadata fails the build with an actionable error', async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'sounds.config.json'), '{');
  await assert.rejects(createCatalog(root), /Invalid sounds.config.json/);
});
test('image overrides cannot escape the shipped image folder', async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'audio/a.mp3'), 'test audio');
  await writeFile(path.join(root, 'sounds.config.json'), JSON.stringify({ sounds: [{ file: 'a.mp3', image: 'images/../../private.png' }] }));
  await assert.rejects(createCatalog(root), /inside images/);
});
