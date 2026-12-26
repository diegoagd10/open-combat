import './style.css';
import { CHARACTERS, LIVES, MODES, SIZES, SKILLS, TEAMS, WEAPONS, type CharacterName, type Difficulty, type ModeName, type Size, type TeamName, type WeaponName } from '../partida/datos';
import { LEAVE } from '../frame';
import { leaveFullscreen } from '../fullscreen';
import { readChoice, readSettings, saveChoice, saveSettings } from './settings';
import move from '../../art/audio/zocalo/menu-mover.wav';
import accept from '../../art/audio/zocalo/menu-aceptar.wav';
import back from '../../art/audio/zocalo/menu-volver.wav';

const settings = readSettings();
const music = document.querySelector<HTMLAudioElement>('#theme')!;
const scene = document.querySelector<HTMLVideoElement>('#scene')!;
const entrance = document.querySelector<HTMLVideoElement>('#entrance')!;
const motion = document.querySelector<HTMLButtonElement>('#motion')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const gate = document.querySelector<HTMLButtonElement>('#gate')!;
const skip = document.querySelector<HTMLElement>('#skip')!;
const menu = [...document.querySelectorAll<HTMLElement>('header,main,footer')];
let moving = !reduced.matches;
let game: HTMLIFrameElement | null = null;
let stage: 'gate' | 'entrance' | 'menu' = location.hash === '#principal' ? 'menu' : 'gate';

function setMotion(enabled: boolean) {
  moving = enabled;
  motion.textContent = enabled ? 'Pause background' : 'Play background';
  if (stage !== 'menu' || game) return;
  if (enabled) void scene.play().catch(() => { if (scene.paused) setMotion(false); });
  else scene.pause();
}

// The browser allows audio to start after the first interaction.
function startMusic() {
  if (music.paused) void music.play().catch(() => {});
}

function openMenu() {
  if (stage === 'menu') return;
  stage = 'menu';
  gate.hidden = skip.hidden = true;
  document.body.classList.remove('entering');
  for (const part of menu) part.inert = false;
  entrance.pause();
  if (moving) scene.addEventListener('playing', () => { entrance.hidden = true; }, { once: true });
  else entrance.hidden = true;
  setMotion(moving);
  items()[0].focus();
}

// The first key starts the intro with its music. The second one skips it.
function advance() {
  startMusic();
  if (stage === 'entrance') openMenu();
  if (stage !== 'gate') return;
  if (!moving) {
    openMenu();
    return;
  }
  stage = 'entrance';
  gate.hidden = true;
  skip.hidden = false;
  scene.preload = 'auto';
  void entrance.play().catch(openMenu);
  // If the video does not load, do not keep waiting.
  setTimeout(() => { if (stage === 'entrance' && !entrance.currentTime) openMenu(); }, 8000);
}

function press(event: KeyboardEvent) {
  if (stage === 'menu') {
    startMusic();
    return;
  }
  const alone = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(event.key) || /^F\d+$/.test(event.key);
  if (alone || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  advance();
}

if (stage === 'menu') {
  entrance.hidden = gate.hidden = true;
  startMusic();
} else {
  document.body.classList.add('entering');
  for (const part of menu) part.inert = true;
  if (moving) entrance.preload = 'auto';
  music.preload = 'auto';
  entrance.onended = openMenu;
  entrance.querySelector('source')!.onerror = () => { if (stage === 'entrance') openMenu(); };
}
document.addEventListener('click', () => { if (stage === 'menu') startMusic(); else advance(); }, { capture: true });
document.addEventListener('keydown', press);

motion.onclick = () => setMotion(!moving);
scene.querySelector('source')!.onerror = () => { motion.hidden = true; };
reduced.onchange = () => {
  setMotion(!reduced.matches);
  if (reduced.matches && stage === 'entrance') openMenu();
};
setMotion(moving);

const sounds = [music, new Audio(move), new Audio(accept), new Audio(back)];
const [, tick, confirm, cancel] = sounds;

function play(sound: HTMLAudioElement) {
  sound.currentTime = 0;
  void sound.play().catch(() => {});
}

function updateVolume() {
  music.volume = settings.volume / 100;
  for (const sound of [tick, confirm, cancel]) sound.volume = settings.effects / 100;
}

updateVolume();
for (const key of ['volume', 'effects', 'speed', 'quality', 'layout'] as const) {
  const field = document.querySelector<HTMLInputElement | HTMLSelectElement>('#' + key)!;
  field.value = String(settings[key]);
  const output = document.querySelector('output[for=' + key + ']');
  if (output) output.textContent = field.value + '%';
  field.oninput = () => {
    if (key === 'volume' || key === 'effects' || key === 'speed') {
      settings[key] = Number(field.value);
      output!.textContent = field.value + '%';
    } else settings[key] = field.value;
    updateVolume();
    saveSettings(settings);
  };
  field.onchange = () => play(tick);
}

const choice = readChoice();
const pick = (id: string) => document.querySelector<HTMLSelectElement>('#' + id)!;
const team = pick('team');
const character = pick('character');
const difficulty = pick('difficulty');
const mode = pick('mode');
const size = pick('size');
const lives = pick('lives');
const guns = [pick('first'), pick('second')];
team.append(...Object.entries(TEAMS).map(([name, { label }]) => new Option(label, name)));
difficulty.append(...Object.entries(SKILLS).map(([name, { label }]) => new Option(label, name)));
mode.append(...Object.entries(MODES).map(([name, { label }]) => new Option(label, name)));
size.append(...SIZES.map((count) => new Option(`${count} vs ${count}`, String(count))));
lives.append(...LIVES.map((count) => new Option(String(count))));
for (const gun of guns) gun.append(...Object.entries(WEAPONS).map(([name, { label }]) => new Option(label, name)));
function showChoice() {
  team.value = choice.team;
  character.replaceChildren(...TEAMS[choice.team].characters.map((name) => new Option(CHARACTERS[name].label, name)));
  character.value = choice.character;
  difficulty.value = choice.difficulty;
  mode.value = choice.mode;
  size.value = String(choice.size);
  lives.closest('label')!.hidden = choice.mode !== 'combate';
  document.querySelector('#brief')!.textContent = MODES[choice.mode].brief;
  lives.value = String(choice.lives);
  guns.forEach((gun, i) => { gun.value = choice.weapons[i]; });
}
showChoice();
for (const field of [mode, size, lives, team, character, difficulty, ...guns]) {
  field.onchange = () => {
    choice.team = team.value as TeamName;
    const { characters } = TEAMS[choice.team];
    const wanted = character.value as CharacterName;
    choice.character = characters.includes(wanted) ? wanted : characters[0];
    choice.difficulty = difficulty.value as Difficulty;
    choice.mode = mode.value as ModeName;
    choice.size = Number(size.value) as Size;
    choice.lives = Number(lives.value);
    const at = guns.indexOf(field);
    if (at >= 0) {
      const weapon = field.value as WeaponName;
      // If you already carry it in the other slot, they are swapped.
      if (choice.weapons[1 - at] === weapon) choice.weapons[1 - at] = choice.weapons[at];
      choice.weapons[at] = weapon;
    }
    showChoice();
    saveChoice(choice);
    play(tick);
  };
}

let current = document.querySelector('section')!;
if (location.hash === '#principal') {
  current.hidden = true;
  current = document.getElementById('principal')!;
  current.hidden = false;
  history.replaceState(null, '', location.pathname + location.search);
}

// Only the frame loads the match, so its models wait until someone plays.
function openGame(address: string) {
  if (game || stage !== 'menu') return;
  game = document.createElement('iframe');
  game.id = 'game';
  game.title = 'Game';
  game.allow = 'autoplay';
  game.src = address;
  music.pause();
  scene.pause();
  document.body.classList.add('playing');
  document.body.append(game);
  game.focus();
}

function closeGame() {
  if (!game) return;
  game.remove();
  game = null;
  leaveFullscreen();
  document.body.classList.remove('playing');
  // The match saves who starts on each side.
  Object.assign(choice, readChoice());
  if (current.id === 'principal') items()[0].focus();
  else show('principal');
  startMusic();
  setMotion(moving);
}

// The browser's back button also leaves the game.
history.replaceState(null, '');
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-game]')) {
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const address = link.getAttribute('href')!;
    history.pushState({ game: address }, '');
    openGame(address);
  };
}
window.addEventListener('popstate', ({ state }) => {
  if (state?.game) openGame(state.game);
  else closeGame();
});
window.addEventListener('message', ({ data, origin, source }) => {
  if (data !== LEAVE || origin !== location.origin || !game || source !== game.contentWindow) return;
  // Closing first ignores the second click of a double click, which would go back twice.
  closeGame();
  history.back();
});

const items = () => [...current.querySelectorAll<HTMLElement>('button,a,input,select')];
function show(id: string) {
  const previous = current.id;
  current.hidden = true;
  current = document.getElementById(id)!;
  current.hidden = false;
  const returning = previous !== 'inicio' && (id === 'principal' || id === 'inicio');
  const target = returning && id === 'principal'
    ? current.querySelector<HTMLElement>('[data-to=' + previous + ']')! : current.querySelector<HTMLElement>('[data-first]') ?? items()[0];
  target.focus();
  play(returning ? cancel : confirm);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-to]')) {
  button.onclick = () => show(button.dataset.to!);
  // When the screen changes, a still mouse ends up over another button and must not take the selection from the keyboard.
  button.onpointermove = () => {
    if (document.activeElement !== button) {
      button.focus({ preventScroll: true });
      play(tick);
    }
  };
}

document.addEventListener('keydown', event => {
  const field = document.activeElement;
  if (event.key === 'Escape' && current.id !== 'inicio') {
    show(current.id === 'principal' ? 'inicio' : 'principal');
  } else if (event.key === 'Enter' && field === document.body) {
    event.preventDefault();
    items()[0].click();
  } else if (['ArrowUp', 'ArrowDown'].includes(event.key) && !(field instanceof HTMLSelectElement)) {
    event.preventDefault();
    const list = items();
    const index = list.indexOf(field as HTMLElement);
    list[(index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
    play(tick);
  }
});
if (stage === 'menu') items()[0].focus();
else gate.focus();
