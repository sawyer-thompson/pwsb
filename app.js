const $ = (selector) => document.querySelector(selector);
const storage = {
  read(key, fallback) { try { return JSON.parse(localStorage.getItem(`pwsb:${key}`)) ?? fallback; } catch { return fallback; } },
  write(key, value) { try { localStorage.setItem(`pwsb:${key}`, JSON.stringify(value)); } catch { /* Private browsing still works. */ } }
};
let sounds = [];
let context, master, epoch = 0, toastTimer;
const buffers = new Map();
const voices = new Map();
const playSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 14 8L7 20Z"/></svg>';

function announce(message) { $('#announcement').textContent = message; }
function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 6500);
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function fitSingleLineTitle() {
  for (const title of document.querySelectorAll('.sound-name.single-line, .key-sound-title.single-line')) {
    title.style.removeProperty('font-size');
    const baseSize = parseFloat(getComputedStyle(title).fontSize);
    if (title.scrollWidth > title.clientWidth && title.clientWidth > 0) {
      title.style.fontSize = (Math.floor(baseSize * title.clientWidth / title.scrollWidth * 10) / 10 - 0.2) + 'px';
    }
  }
}
window.addEventListener('resize', fitSingleLineTitle);
document.fonts.ready.then(fitSingleLineTitle);

function render() {
  const visible = sounds;
  const fragment = document.createDocumentFragment();
  for (const sound of visible) {
    const card = element('article', 'sound-card');
    card.dataset.id = sound.id;
    const trigger = element('button', 'sound-trigger');
    if (sound === visible[0]) trigger.id = 'first-sound';
    trigger.setAttribute('aria-label', `Play ${sound.name}`);
    const cover = element('span', 'cover');
    const img = element('img');
    img.src = sound.image || 'images/default.svg';
    img.alt = '';
    img.width = 320;
    img.height = 280;
    img.loading = 'lazy';
    img.addEventListener('error', () => { if (!img.src.endsWith('/images/default.svg')) img.src = 'images/default.svg'; }, { once: true });
    const playCover = element('span', 'play-cover');
    playCover.innerHTML = playSVG;
    cover.append(img, playCover);
    const title = element('span', 'sound-name', sound.name);
    if (sound.id === 'audio:it-dont-make-u-nun.mp3') title.classList.add('single-line');
    trigger.append(cover, title);
    trigger.addEventListener('click', () => play(sound));
    card.append(trigger);
    fragment.append(card);
  }
  $('#sound-grid').replaceChildren(fragment);
  fitSingleLineTitle();
  $('#empty-state').hidden = visible.length > 0;
  $('#empty-title').textContent = 'No sounds yet.';
  $('#empty-description').textContent = 'Drop MP3 files into the audio folder.';
  updatePlayback();
}

function audioContext() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('Your browser does not support audio playback. Try a current browser.');
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 1;
    master.connect(context.destination);
  }
  return context;
}
function updatePlayback() {
  const active = [...voices.values()];
  const ids = new Set(active.map(v => v.sound.id));
  document.querySelectorAll('.sound-card').forEach(card => card.classList.toggle('playing', ids.has(card.dataset.id)));
  document.querySelectorAll('.piano-key').forEach(key => key.classList.toggle('active', ids.has(key.dataset.id)));

}
function stopAll() {
  epoch++;
  for (const voice of voices.values()) { try { voice.source.stop(); } catch { /* Already ended. */ } }
  voices.clear();
  updatePlayback();
}
async function play(sound) {
  if (!sound) return;
  const requestEpoch = epoch;
  try {
    const audio = audioContext();
    await audio.resume();
    if (!buffers.has(sound.src)) {
      const pending = fetch(sound.src, { cache: 'no-cache' }).then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.arrayBuffer();
      }).then(data => audio.decodeAudioData(data)).catch(error => { buffers.delete(sound.src); throw error; });
      buffers.set(sound.src, pending);
    }
    const buffer = await buffers.get(sound.src);
    if (requestEpoch !== epoch) return;
    if (voices.size >= 24) {
      const [oldest, voice] = voices.entries().next().value;
      voice.source.stop();
      voices.delete(oldest);
    }
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = sound.gain ?? 1;
    source.connect(gain).connect(master);
    voices.set(source, { source, gain, sound });
    source.onended = () => { voices.delete(source); source.disconnect(); gain.disconnect(); updatePlayback(); };
    source.start();
    updatePlayback();
    announce(`Playing ${sound.name}`);
  } catch {
    if (requestEpoch === epoch) toast(`Couldn’t play “${sound.name}”. Check the audio file and try again.`);
  }
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { stopAll(); $('#toast').hidden = true; }
});
window.addEventListener('pagehide', stopAll);

// MIDI uses the full catalog order.
let midiAccess, selectedInput = '', learning = false;
let baseNote = Math.min(116, Math.max(0, Number(storage.read('midiBase', 60)) || 0));
let bank = 0;
const desktopMedia = matchMedia('(min-width: 1024px) and (any-pointer: fine) and (any-hover: hover)');
const mobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function isDesktop() { return desktopMedia.matches && !mobileDevice; }
function setMIDIView(open) {
  const enabled = Boolean(open && isDesktop());
  $('#midi-panel').hidden = !enabled;
  $('#midi-toggle').setAttribute('aria-expanded', String(enabled));
  $('.board').hidden = enabled;
  $('.skip-link').href = enabled ? '#piano' : '#sound-grid';
  if (!enabled) fitSingleLineTitle();
}
function updateDesktop() {
  document.body.classList.toggle('desktop-midi', isDesktop());
  if (!isDesktop()) setMIDIView(false);
  else if (location.hash === '#midi') setMIDIView(true);
}
desktopMedia.addEventListener('change', updateDesktop);
updateDesktop();
function noteName(note) { return `${['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][note % 12]}${Math.floor(note / 12) - 1}`; }
function updateBaseSelect() {
  const select = $('#midi-base');
  select.querySelectorAll('[data-custom]').forEach(option => option.remove());
  if (![...select.options].some(option => Number(option.value) === baseNote)) {
    const option = new Option(noteName(baseNote), String(baseNote));
    option.dataset.custom = 'true';
    select.add(option);
  }
  select.value = String(baseNote);
}
function renderPiano() {
  updateBaseSelect();
  const fragment = document.createDocumentFragment();
  const blackPitchClasses = [1, 3, 6, 8, 10];
  const whiteCount = Array.from({ length: 12 }, (_, i) => baseNote + i).filter(note => !blackPitchClasses.includes(note % 12)).length;
  let whites = 0;
  for (let index = 0; index < 12; index++) {
    const note = baseNote + index;
    const black = blackPitchClasses.includes(note % 12);
    const sound = sounds[bank * 12 + index];
    const key = element('button', `piano-key ${black ? 'black' : 'white'}`);
    if (black) {
      key.style.left = `${Math.max(0, (whites - .3) / whiteCount * 100)}%`;
      key.style.width = `${.6 / whiteCount * 100}%`;
    } else whites++;
    key.dataset.note = String(note);
    if (sound) key.dataset.id = sound.id;
    key.setAttribute('aria-label', `${noteName(note)}: ${sound?.name || 'No sound assigned'}`);
    key.disabled = !sound;
    const assignment = element('span', 'key-sound');
    if (sound) {
      const cover = element('span', 'key-cover');
      const image = element('img');
      image.src = sound.image || 'images/default.svg';
      image.alt = '';
      image.width = 160;
      image.height = 160;
      image.addEventListener('error', () => { image.src = 'images/default.svg'; }, { once: true });
      cover.append(image);
      const title = element('span', 'key-sound-title', sound.name);
      if (sound.id === 'audio:it-dont-make-u-nun.mp3') title.classList.add('single-line');
      assignment.append(cover, title);
    } else {
      assignment.classList.add('unassigned');
      assignment.textContent = 'Unassigned';
    }
    key.append(assignment, element('span', 'key-note', noteName(note)));
    key.addEventListener('click', () => play(sound));
    fragment.append(key);
  }
  $('#piano').replaceChildren(fragment);
  fitSingleLineTitle();
  updatePlayback();
}
function updateBanks() {
  const count = Math.max(1, Math.ceil(sounds.length / 12));
  bank = Math.min(bank, count - 1);
  $('#midi-bank').replaceChildren(...Array.from({ length: count }, (_, index) => new Option(`${index * 12 + 1}–${Math.min((index + 1) * 12, sounds.length)}`, String(index))));
  $('#midi-bank').value = String(bank);
  renderPiano();
}
$('#midi-toggle').addEventListener('click', () => {
  if (!isDesktop()) return;
  setMIDIView($('#midi-panel').hidden);
  renderPiano();
});
$('#midi-base').addEventListener('change', event => { baseNote = Number(event.target.value); storage.write('midiBase', baseNote); renderPiano(); });
$('#midi-bank').addEventListener('change', event => { bank = Number(event.target.value); renderPiano(); });
$('#midi-learn').addEventListener('click', () => {
  if (!midiAccess || !selectedInput) { toast('Connect a MIDI keyboard first, then choose Learn first note.'); return; }
  learning = !learning;
  $('#midi-learn').textContent = learning ? 'Cancel learning' : 'Learn first note';
  $('#midi-status').textContent = learning ? 'Press the key you want to use for the first sound.' : 'Ready. Play a mapped key.';
});
function onMIDIMessage(event) {
  if (!isDesktop() || $('#midi-panel').hidden) return;
  const [status, note, velocity] = event.data;
  if ((status & 0xf0) !== 0x90 || !velocity) return;
  if (learning) {
    baseNote = Math.min(116, note);
    learning = false;
    storage.write('midiBase', baseNote);
    $('#midi-learn').textContent = 'Learn first note';
    $('#midi-status').textContent = `First note set to ${noteName(baseNote)}. Ready to play.`;
    renderPiano();
    return;
  }
  const offset = note - baseNote;
  if (offset >= 0 && offset < 12) play(sounds[bank * 12 + offset]);
}
function refreshInputs() {
  const inputs = [...midiAccess.inputs.values()].filter(input => input.state === 'connected');
  if (!inputs.some(input => input.id === selectedInput)) selectedInput = inputs[0]?.id || '';
  for (const input of midiAccess.inputs.values()) input.onmidimessage = input.id === selectedInput ? onMIDIMessage : null;
  $('#midi-input').replaceChildren(...(inputs.length ? inputs.map(input => new Option(input.name || 'MIDI keyboard', input.id)) : [new Option('No keyboard connected', '')]));
  $('#midi-input').value = selectedInput;
  $('#midi-status').textContent = inputs.length ? 'Connected. Play a mapped key to make some noise.' : 'No keyboard found. Plug one in; it will appear here automatically.';
  $('#midi-connect').textContent = 'Refresh devices';
}
$('#midi-input').addEventListener('change', event => { selectedInput = event.target.value; refreshInputs(); });
$('#midi-connect').addEventListener('click', async () => {
  if (!isDesktop()) return;
  if (!navigator.requestMIDIAccess) { $('#midi-status').textContent = 'MIDI is unavailable here. Open this site in desktop Chrome or Edge over HTTPS (or localhost).'; return; }
  $('#midi-connect').disabled = true;
  try {
    await audioContext().resume();
    midiAccess ||= await navigator.requestMIDIAccess({ sysex: false });
    midiAccess.onstatechange = refreshInputs;
    refreshInputs();
  } catch (error) {
    $('#midi-status').textContent = error.name === 'NotAllowedError' ? 'MIDI permission was denied. Allow MIDI in your browser’s site settings, then reconnect.' : 'Couldn’t connect to MIDI. Check your keyboard and try again.';
  } finally { $('#midi-connect').disabled = false; }
});

try {
  const response = await fetch('sounds.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const catalog = await response.json();
  if (!Array.isArray(catalog) || catalog.some(sound => !sound.id || !sound.name || !sound.src)) throw new Error('Invalid catalog');
  sounds = catalog;
  render(); updateBanks();
} catch {
  $('#empty-state').hidden = false;
  $('#empty-title').textContent = 'The board couldn’t load.';
  $('#empty-description').textContent = 'Refresh to try again. For local development, start the server with npm start.';
  $('#retry').hidden = false;
  $('#retry').addEventListener('click', () => location.reload(), { once: true });
}
