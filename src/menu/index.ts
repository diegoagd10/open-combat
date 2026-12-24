import './style.css';
import { readSettings, saveSettings } from './settings';
import move from '../../art/audio/zocalo/menu-mover.wav';
import accept from '../../art/audio/zocalo/menu-aceptar.wav';
import back from '../../art/audio/zocalo/menu-volver.wav';
import intro from '../../art/audio/zocalo/intro.mp3';

const settings = readSettings();
const music = new Audio(intro);
const sounds = [music, new Audio(move), new Audio(accept), new Audio(back)];
const [, tick, confirm, cancel] = sounds;

function play(sound: HTMLAudioElement) {
  sound.currentTime = 0;
  void sound.play().catch(() => {});
}

function updateVolume() {
  for (const sound of sounds) sound.volume = settings.volume / 100;
}

updateVolume();
for (const key of ['volume', 'speed', 'quality', 'layout'] as const) {
  const field = document.querySelector<HTMLInputElement | HTMLSelectElement>('#' + key)!;
  field.value = String(settings[key]);
  const output = document.querySelector('output[for=' + key + ']');
  if (output) output.textContent = field.value + '%';
  field.oninput = () => {
    if (key === 'volume' || key === 'speed') {
      settings[key] = Number(field.value);
      output!.textContent = field.value + '%';
    } else settings[key] = field.value;
    updateVolume();
    saveSettings(settings);
  };
  field.onchange = () => play(tick);
}

let current = document.querySelector('section')!;
const items = () => [...current.querySelectorAll<HTMLElement>('button,a,input,select')];
function show(id: string) {
  const previous = current.id;
  current.hidden = true;
  current = document.getElementById(id)!;
  current.hidden = false;
  const returning = previous !== 'inicio' && (id === 'principal' || id === 'inicio');
  const target = returning && id === 'principal'
    ? current.querySelector<HTMLElement>('[data-to=' + previous + ']')! : items()[0];
  target.focus();
  play(returning ? cancel : confirm);
  if (previous === 'inicio' && music.paused && !music.ended) play(music);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('button')) {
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
