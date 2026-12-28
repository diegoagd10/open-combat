import type { Fighter } from './combatiente';
import type { ModeName } from './datos';
import type { Mark, MarkFact, Objective, Standing, Task } from './modos';

// What the screen says about the facts of the match.
export const nameOf = ({ human, name }: Fighter) => (human ? 'You' : name);

const MARKS: Record<MarkFact, string> = {
  bring: 'Bring it here',
  return: 'Take it home',
  defend: 'Defend',
  escort: 'Escort',
  stop: 'Stop',
  recover: 'Recover',
  take: 'Take',
  retake: 'Retake',
  pickUp: 'Pick up',
  hold: 'Hold',
  locked: 'Locked: recover yours first',
  contested: 'Contested',
  next: 'Next',
};
export const markText = ({ fact, zone }: Mark) => (zone ? `${MARKS[fact]} · ${zone}` : MARKS[fact]);

export function standingText({ fact, who = null, left = 0 }: Standing): string {
  switch (fact) {
    case 'mustRecover': return 'Must recover its flag';
    case 'noFlag': return 'No flag yet';
    case 'carried': return `${who && nameOf(who)} ${who?.human ? 'have' : 'has'} the flag`;
    case 'takenBack': return `${who && nameOf(who)} took it back`;
    case 'dropped': return `Flag on the ground · ${Math.ceil(left)} s`;
    case 'held': return 'Holding the flag';
    case 'scoring': return 'Scoring';
    case 'contested': return 'Contested';
    case 'out': return 'Out of the zone';
  }
}

export const taskText = ({ fact }: Task) => ({ flagAway: 'You cannot take it: your flag is away', contested: 'Contested: nobody scores' })[fact];

export const moveText = ({ moves }: Objective) => (moves === null ? '' : `Moves in ${Math.ceil(moves)} s`);

export const TALLY: Record<ModeName, string> = { combate: 'Lives', bandera: 'Flags', punto: 'In zone' };
