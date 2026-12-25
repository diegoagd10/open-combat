import './style.css';
import { WEAPONS, type Difficulty, type TeamName, type WeaponName } from '../partida/datos';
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

const entranceKey = 'open-combat-entrada';
let background = scene;
let moving = false;
let entranceReady = false;

function setMotion(enabled: boolean) {
  moving = enabled;
  motion.textContent = enabled ? 'Pausar fondo' : 'Animar fondo';
  if (enabled && background === entrance && !entranceReady) entrance.preload = 'auto';
  else if (enabled) void background.play().catch(() => { if (background.paused) setMotion(false); });
  else background.pause();
}

function finishEntrance() {
  if (background === scene) return;
  background = scene;
  sessionStorage.setItem(entranceKey, 'vista');
  scene.addEventListener('playing', () => { entrance.hidden = true; }, { once: true });
  setMotion(moving);
  if (!moving) entrance.hidden = true;
}

if (reduced.matches || sessionStorage.getItem(entranceKey)) entrance.hidden = true;
else {
  background = entrance;
  const startEntrance = () => {
    if (entranceReady) return;
    entranceReady = true;
    if (background === entrance) setMotion(moving);
  };
  entrance.addEventListener('canplaythrough', startEntrance, { once: true });
  setTimeout(startEntrance, 8000);
  entrance.onprogress = entrance.ontimeupdate = () => {
    const { buffered, duration } = entrance;
    if (buffered.length && buffered.end(buffered.length - 1) >= duration - 0.1) scene.preload = 'auto';
  };
  entrance.onended = finishEntrance;
  entrance.querySelector('source')!.onerror = finishEntrance;
}

motion.onclick = () => {
  entranceReady = true;
  setMotion(!moving);
};
scene.querySelector('source')!.onerror = () => { motion.hidden = true; };
reduced.onchange = () => {
  if (reduced.matches) {
    moving = false;
    finishEntrance();
  }
  setMotion(!reduced.matches);
};
setMotion(!reduced.matches);

// El navegador permite iniciar el audio tras la primera interacción.
function startMusic() {
  if (music.paused) void music.play().catch(() => {});
}
document.addEventListener('click', startMusic, { capture: true });
document.addEventListener('keydown', startMusic);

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
const difficulty = pick('difficulty');
const guns = [pick('first'), pick('second')];
for (const gun of guns) gun.append(...Object.entries(WEAPONS).map(([name, { label }]) => new Option(label, name)));
function showChoice() {
  team.value = choice.team;
  difficulty.value = choice.difficulty;
  guns.forEach((gun, i) => { gun.value = choice.weapons[i]; });
}
showChoice();
for (const field of [team, difficulty, ...guns]) {
  field.onchange = () => {
    choice.team = team.value as TeamName;
    choice.difficulty = difficulty.value as Difficulty;
    const at = guns.indexOf(field);
    if (at >= 0) {
      const weapon = field.value as WeaponName;
      // Si ya la llevas en el otro lugar, se intercambian.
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
  button.onpointerenter = () => {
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
items()[0].focus();
