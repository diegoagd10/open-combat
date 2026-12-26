// Plays random player actions on the real match and checks, after every step, the rules that must always hold.
import { Match, TICK, arena, routes } from './game.mjs';

// The numbers of the rules, apart from the game's data. If a rule changes on purpose, change it in docs/juego.md too.
const AGREED = {
  health: 100, recovery: 30, protection: 2, drawn: 1.5,
  grenades: 2, fuse: 3,
  hold: 120, zoneRadius: 6,
  respawn: { combate: 30, bandera: 12, punto: 8 },
  weapons: {
    colibri: { magazine: 40, wait: 0.1, loaded: 1.7 },
    jaguar: { magazine: 6, wait: 1, loaded: 2 },
    garza: { magazine: 5, wait: 1.9, loaded: 2.4 },
  },
};
const MODES = ['combate', 'bandera', 'punto'];
const SLACK = 1.5 * TICK;
const TEAMS = ['red', 'serpiente'];

const KEYS = {
  fire: { fire: true }, aim: { aim: true }, reload: { reload: true }, swap: { swap: true }, grenade: { grenade: true },
  jump: { jump: true }, left: { dodge: -1, right: -1 }, right: { dodge: 1, right: 1 },
  crouch: { crouch: true }, forward: { forward: 1 }, back: { forward: -1 }, sprint: { sprint: true, forward: 1 },
};
// A press lasts one step, as when the game reads the keyboard. The rest stays while the key is held.
const PRESSES = ['reload', 'swap', 'jump', 'left', 'right'];

export function generator(seed) {
  let state = (seed * 7919) % 2147483647 || 1;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

/** A sequence is plain data, so a failure can be printed and played again. */
export function sequence(seed, length = 60) {
  const random = generator(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const weapons = Object.keys(AGREED.weapons);
  const first = pick(weapons);
  const setup = { seed, mode: MODES[seed % MODES.length], lives: 1 + Math.floor(random() * 3), size: pick([1, 2]),
    south: random() < 0.5, weapons: [first, pick(weapons.filter((name) => name !== first))] };
  const actions = [];
  while (actions.length < length) {
    const who = Math.floor(random() * setup.size * 2);
    const kind = random();
    if (kind < 0.06) actions.push({ pause: true });
    else if (kind < 0.2) actions.push({ who, go: pick(['duel', 'duel', 'ambush', 'trap', 'away', 'own', 'rival', 'goal']) });
    else {
      const keys = [pick(Object.keys(KEYS))];
      while (random() < 0.5) keys.push(pick(Object.keys(KEYS)));
      const seconds = random() < 0.04 ? 10 + random() * 25 : random() < 0.4 ? 0.02 + random() * 0.2 : random() * 2.5;
      actions.push({ who, keys: [...new Set(keys)], look: pick(['rival', 'rival', 'rival', 'feet', 'round']), seconds: Number(seconds.toFixed(2)) });
    }
  }
  return { setup, actions };
}

const still = () => ({ forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false });

/** Plays a sequence. Returns { rule, action } at the first broken rule or crash, or null. */
export function play(given, alter = () => undefined) {
  const progress = { action: -1 };
  try {
    run(given, alter, progress);
    return null;
  } catch (error) {
    const { action } = progress;
    return error.rule ? { rule: error.rule, action } : { rule: `The game crashed: ${error?.message ?? error}`, action, stack: error?.stack };
  }
}

function run({ setup, actions }, alter, progress) {
  const { mode } = setup;
  const match = new Match(arena, routes, { ...setup, team: 'red', difficulty: 'Normal', human: true, random: generator(setup.seed + 1) });
  match.brains.clear();
  alter(match);
  const { fighters, objective } = match;
  const looks = fighters.map(() => 'rival');
  const intents = fighters.map(still);
  const need = (ok, rule) => {
    if (!ok) throw Object.assign(new Error(rule), { rule });
  };

  // The model: what each fighter must have, counted only from the events.
  const model = fighters.map(() => ({
    ammo: setup.weapons.map(() => 0), lives: mode === 'combate' ? setup.lives : Infinity, downs: 0, grenades: AGREED.grenades,
    dead: null, hurt: -Infinity, back: -Infinity, shot: {}, reload: null, swap: null,
  }));
  model.forEach((own, i) => (own.ammo = fighters[i].weapons.map((name) => AGREED.weapons[name].magazine)));
  const live = new Map();
  const score = { red: 0, serpiente: 0 };
  let now = 0;
  let over = null;

  const facts = () => ({
    phase: match.phase, winner: match.winner, time: match.time, score: objective?.held ? { ...objective.held } : null,
    fighters: fighters.map((f) => ({ slot: f.slot, ammo: [...f.ammo], health: f.health, lives: f.lives, dead: f.dead, protection: f.protection, grenades: f.grenades })),
    flags: objective?.banners ? TEAMS.map((team) => ({ state: objective.banners[team].state, held: objective.banners[team].held })) : null,
  });
  // A reload fills the magazine before it ends, and shooting or dying may cut the rest short.
  const refill = ({ id, weapons, ammo }, slot, spent = 0) => {
    const { magazine, loaded } = AGREED.weapons[weapons[slot]];
    const own = model[id];
    const due = own.reload !== null && now - own.reload > loaded - SLACK;
    if (due && ammo[slot] === magazine - spent) own.ammo[slot] = magazine;
  };
  const locate = (body, [x, y, z], reach) => Math.abs(body.y - y) < 1.6 && Math.hypot(body.x - x, body.z - z) < reach;

  function check(before, events) {
    const of = (type) => events.filter((event) => event.type === type);
    now += TICK;
    const playing = before.phase === 'playing' || (before.phase === 'countdown' && match.phase !== 'countdown');
    if (before.phase !== 'over') need(match.phase !== 'countdown' && before.phase === 'countdown' ? match.time === 0 : Math.abs(match.time - before.time - TICK) < 1e-9, 'The clock advances one step at a time');
    if (match.phase === 'countdown') need(!of('shot').length && !of('throw').length, 'Nobody attacks during the countdown');

    if (over) {
      need(match.phase === 'over' && match.winner === over.winner && match.time === over.time, 'A finished match does not change its result');
      need(!of('hurt').length && !of('down').length && !of('respawn').length && !of('shot').length && !of('over').length, 'Nothing counts after the end');
      need(JSON.stringify(facts().score) === JSON.stringify(over.score), 'Nobody scores after the end');
    }

    // Counted in the order in which the game reports them.
    for (const event of events) {
      if (event.type === 'reload') model[event.fighter.id].reload = now;
      if (event.type === 'swap') Object.assign(model[event.fighter.id], { swap: now, reload: null });
      if (event.type === 'shot') {
        const { id } = event.shooter;
        const own = model[id];
        const was = before.fighters[id];
        const slot = event.shooter.weapons.indexOf(event.weapon);
        const rules = AGREED.weapons[event.weapon];
        // Two players may shoot each other down in the same step.
        need(was.dead === null && (own.dead === null || own.dead === now), 'A dead player cannot shoot');
        need(!event.shooter.sprinting && !event.shooter.toss && !event.shooter.dodge.active, 'Nobody shoots while sprinting, hopping or throwing');
        need(own.swap === null || now - own.swap > AGREED.drawn - SLACK, 'A drawn weapon waits 1.5 s before it shoots');
        need(now - (own.shot[event.weapon] ?? -Infinity) > rules.wait - SLACK, 'No weapon shoots faster than its rate');
        refill(event.shooter, slot, 1);
        own.shot[event.weapon] = now;
        own.reload = null;
        need(--own.ammo[slot] >= 0, 'Nobody shoots without ammo');
        need(event.shooter.protection === 0, 'The first shot or throw ends the protection');
      }
      if (event.type === 'throw') {
        const { projectile } = event;
        const { id } = projectile.owner;
        need(before.fighters[id].dead === null, 'A dead player cannot throw');
        need(!live.has(projectile) && --model[id].grenades >= 0, 'Two Piñatas per life');
        need(projectile.owner.protection === 0, 'The first shot or throw ends the protection');
        model[id].reload = null;
        live.set(projectile, now);
      }
      if (event.type === 'burst') {
        need(live.has(event.projectile), 'A Piñata bursts only once');
        need(Math.abs(now - live.get(event.projectile) - AGREED.fuse) < 2 * SLACK || event.projectile.position[1] < -20, 'A Piñata bursts after 3 s');
        live.delete(event.projectile);
      }
      if (event.type === 'hurt') {
        const { victim, shooter, damage } = event;
        const own = model[victim.id];
        need(playing, 'Damage counts only during the match');
        need(own.dead === null, 'A dead player takes no damage');
        need(damage > 0 && (victim.team !== shooter.team || victim === shooter), 'Teammates do no damage');
        const attacked = of('shot').some((e) => e.shooter === victim) || of('throw').some((e) => e.projectile.owner === victim);
        need(before.fighters[victim.id].protection <= SLACK || attacked, 'Nobody is hurt while protected');
        own.hurt = now;
      }
      if (event.type === 'down') {
        const own = model[event.victim.id];
        need(own.dead === null, 'A takedown counts once');
        // The victim may shoot in this same step, and that shot is reported later.
        refill(event.victim, event.victim.slot, of('shot').some(({ shooter }) => shooter === event.victim) ? 1 : 0);
        own.dead = now;
        own.lives--;
        own.reload = own.swap = null;
        if (event.shooter !== event.victim) model[event.shooter.id].downs++;
      }
      if (event.type === 'respawn') {
        const { fighter } = event;
        const own = model[fighter.id];
        need(own.dead !== null && own.lives > 0, 'One death returns once, and only with lives left');
        need(Math.abs(now - own.dead - AGREED.respawn[mode]) < 2 * SLACK, 'The wait to respawn is the agreed one');
        need(fighter.protection > AGREED.protection - SLACK && fighter.health === AGREED.health, 'Players return whole and protected');
        Object.assign(own, { dead: null, back: now, reload: null, swap: null, grenades: AGREED.grenades });
        own.ammo = fighter.weapons.map((name) => AGREED.weapons[name].magazine);
      }
    }

    for (const [id, fighter] of fighters.entries()) {
      const own = model[id];
      const was = before.fighters[id];
      const { ammo, health, lives, grenades, body } = fighter;
      need([body.x, body.y, body.z, fighter.facing].every(Number.isFinite) && body.y > -5, 'Everybody stays on the map');
      need(health >= 0 && health <= AGREED.health && (health > 0) === (fighter.dead === null), 'Health stays between 0 and 100');
      need(lives === own.lives && lives >= 0, 'A death costs one life');
      need(fighter.downs === own.downs, 'A takedown counts once');
      need((fighter.dead === null) === (own.dead === null), 'Nobody dies or returns without notice');
      need(own.dead !== null || grenades === own.grenades, 'A throw spends one Piñata');
      refill(fighter, was.slot);
      need(ammo.every((count, slot) => count === own.ammo[slot]), 'Each round is one shot, and only a full reload returns them');
      if (fighter.reload === null && !of('reload').some((event) => event.fighter === fighter)) own.reload = null;
      if (health > was.health && own.back !== now) need(now - own.hurt > AGREED.recovery - SLACK, 'Health waits 30 s to recover');
      if (own.dead !== null && own.lives > 0 && match.phase === 'playing') need(now - own.dead < AGREED.respawn[mode] + 2 * SLACK, 'Everybody with lives returns');
    }
    need(match.projectiles.length === live.size, 'Every Piñata in the air was thrown');

    if (mode === 'combate' && !over) {
      const out = TEAMS.filter((team) => fighters.every((f) => f.team !== team || (model[f.id].dead !== null && model[f.id].lives === 0)));
      need((match.phase === 'over') === out.length > 0, 'The match ends when a team is out');
      if (out.length) need(match.winner === (out.length === 2 ? null : TEAMS.find((team) => team !== out[0])), 'The surviving team wins');
    }
    if (objective?.banners && !over) checkFlags(before);
    if (objective?.held && !over && match.phase !== 'countdown') checkZone();
    if (match.phase === 'over') {
      if (!over) need(of('over').length === 1, 'The end is reported once');
      over ??= facts();
    }
  }

  function checkFlags(before) {
    const banners = TEAMS.map((team) => objective.banners[team]);
    need(banners.filter(({ state }) => state !== 'home').length <= 1, 'Only one flag is in play');
    for (const [i, banner] of banners.entries()) {
      const { state, carrier, held, point } = banner;
      need((state === 'carried') === (carrier !== null) && ['home', 'carried', 'dropped', 'held'].includes(state), 'A flag is in one place');
      if (carrier) need(carrier.alive && Math.hypot(carrier.body.x - point[0], carrier.body.z - point[2]) < 1.7, 'The flag goes with a living carrier');
      const gain = held - before.flags[i].held;
      need(gain <= TICK + 1e-9 && (gain <= 0 || before.flags[i].state === 'held'), 'The hold counts only while the flag is planted');
      need(gain >= 0 || state === 'home', 'The hold is lost only when the flag goes home');
      need(state !== 'home' || held === 0, 'The hold starts over when the flag gets home');
      if (match.phase === 'over' && match.winner && match.time < 599) need(objective.banners[match.winner === 'red' ? 'serpiente' : 'red'].held >= AGREED.hold - 1e-6, 'Two minutes of hold win');
    }
    for (const fighter of fighters) need(fighter.laden === banners.some(({ carrier }) => carrier === fighter), 'Only the carrier carries');
  }

  function checkZone() {
    const inside = TEAMS.filter((team) => fighters.some((f) => f.team === team && f.alive && locate(f.body, objective.zone.point, AGREED.zoneRadius)));
    if (inside.length === 1) score[inside[0]] += TICK;
    for (const team of TEAMS) need(Math.abs(objective.held[team] - score[team]) < 1e-6, inside.length > 1 ? 'A contested zone scores for nobody' : 'One second alone in the zone scores one second');
  }

  function step() {
    const before = facts();
    for (const [i, fighter] of fighters.entries()) {
      fighter.intent = { ...intents[i] };
      for (const key of PRESSES) if (pressed[i].includes(key)) Object.assign(fighter.intent, KEYS[key]);
      pressed[i] = [];
      if (fighter.alive) turn(fighter, looks[i]);
    }
    match.aimFrom = { origin: match.player.eye, direction: match.player.direction };
    match.step();
    const { events } = match;
    match.events = [];
    check(before, events);
  }

  function turn(fighter, look) {
    if (look === 'round') {
      fighter.look.yaw += 0.05;
      return;
    }
    if (look === 'feet') {
      fighter.look.pitch = -1.3;
      return;
    }
    const rivals = fighters.filter((other) => other.team !== fighter.team && other.alive);
    const target = rivals.find(({ protection }) => protection > 0) ?? rivals[0];
    if (!target) return;
    const [x, y, z] = target.chest.map((value, i) => value - fighter.eye[i]);
    Object.assign(fighter.look, { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) });
  }

  function go(fighter, place) {
    if (!fighter.alive || match.phase !== 'playing') return;
    const own = fighter.team;
    const enemy = own === 'red' ? 'serpiente' : 'red';
    let rival = fighters.find((other) => other.team !== own && other.alive);
    if (place === 'ambush') {
      // Waits for a rival to return, to attack during the protection.
      const next = fighters.find((other) => other.team !== own && !other.alive && other.lives > 0);
      if (!next) return;
      while (!next.alive && fighter.alive && match.phase === 'playing') step();
      if (!next.alive || !fighter.alive) return;
      rival = next;
    }
    if (place === 'trap') {
      trap(fighter);
      return;
    }
    let spot = [60 + fighter.id * 4, 0.15, 135];
    if (['duel', 'ambush'].includes(place) || (place !== 'away' && !objective)) spot = rival ? [rival.body.x + 3, rival.body.y + 0.05, rival.body.z] : spot;
    else if (objective?.banners && place === 'own') spot = objective.banners[own].home;
    else if (objective?.banners && place !== 'away') spot = objective.banners[place === 'goal' ? own : enemy].point;
    else if (objective && place !== 'away') spot = objective.zone.point;
    // Where a bot could stand, never inside a wall.
    const node = routes.nearest(...spot);
    fighter.place(...(node < 0 ? spot : [routes.x[node], routes.y[node], routes.z[node]]), fighter.look.yaw);
    model[fighter.id].shot = {};
  }

  // Throws a Piñata so that it bursts beside a rival who has just returned and is still protected.
  function trap(fighter) {
    const next = fighters.find((other) => other.team !== fighter.team && !other.alive && other.lives > 0);
    if (!next) return;
    const waiting = () => fighter.alive && !next.alive && match.phase === 'playing';
    while (waiting() && AGREED.respawn[mode] - next.dead > AGREED.fuse - 0.5) step();
    const known = new Set(live.keys());
    const own = () => [...live.keys()].find((projectile) => projectile.owner === fighter && !known.has(projectile));
    intents[fighter.id] = { ...still(), grenade: true };
    if (waiting()) step();
    intents[fighter.id] = still();
    while (waiting()) step();
    if (!next.alive || !own()) return;
    const [x, y, z] = own().position;
    const node = routes.nearest(x, y, z);
    if (node >= 0) next.place(routes.x[node], routes.y[node], routes.z[node], next.look.yaw);
  }

  const pressed = fighters.map(() => []);
  try {
    // Close to each other, so that something happens.
    fighters.forEach((fighter, i) => fighter.place(92 + i * 3, 0.15, 128, 0));
    for (const [i, next] of actions.entries()) {
      progress.action = i;
      if (next.pause) {
        // Pausing lets go of the keys. The game stops stepping, so nothing else may change.
        const before = JSON.stringify(facts());
        match.player.lower();
        intents[0] = still();
        pressed[0] = [];
        need(before === JSON.stringify(facts()), 'A pause changes nothing');
        continue;
      }
      const { who, keys = [], look, seconds } = next;
      if (next.go) {
        go(fighters[who], next.go);
        continue;
      }
      intents[who] = still();
      for (const key of keys) if (!PRESSES.includes(key)) Object.assign(intents[who], KEYS[key]);
      pressed[who] = keys;
      looks[who] = look;
      for (let left = Math.max(1, Math.round(seconds / TICK)); left > 0; left--) step();
      if (over && now - over.at > 4) break;
      if (over) over.at ??= now;
    }
    // Lets the Piñatas in the air burst.
    intents.forEach((_, i) => (intents[i] = still()));
    for (let i = 0; i < 4 / TICK; i++) step();
  } finally {
    play.last = { seconds: now, over: over !== null };
  }
}

/** Shortest sequence found that still breaks the same rule. */
export function reduce(failing, alter, limit = 1500) {
  const { rule, action, stack } = play(failing, alter);
  let best = { ...failing, actions: failing.actions.slice(0, action + 1) };
  let tries = 0;
  const attempt = (actions, setup = best.setup) => {
    if (tries++ > limit) return false;
    const candidate = { setup, actions };
    if (play(candidate, alter)?.rule !== rule) return false;
    best = candidate;
    return true;
  };
  shorten();
  // When no part can go but it is still long, a few new actions may break the same rule sooner.
  const { size } = best.setup;
  for (let seed = 1; best.actions.length > 4 && seed <= 300; seed++) {
    const { actions } = sequence(seed, 4);
    if (actions.every(({ who = 0 }) => who < size * 2) && play({ setup: best.setup, actions }, alter)?.rule === rule) {
      best = { setup: best.setup, actions };
      tries = 0;
      shorten();
    }
  }
  return { ...best, rule, stack };

  function shorten() {
    for (let before = ''; before !== JSON.stringify(best) && tries < limit; ) {
      before = JSON.stringify(best);
      for (let size = Math.ceil(best.actions.length / 2); size >= 1; size = size > 1 ? Math.ceil(size / 2) : 0) {
        for (let at = best.actions.length - size; at >= 0; at -= size) attempt(best.actions.filter((_, i) => i < at || i >= at + size));
      }
      for (let i = 0; i < best.actions.length; i++) {
        const put = (change) => attempt(best.actions.map((item, j) => (j === i ? { ...item, ...change } : item)));
        for (const key of best.actions[i].keys ?? []) put({ keys: best.actions[i].keys.filter((name) => name !== key) });
        // Another action takes over its time, for when only the wait matters.
        for (let j = best.actions.length - 1; j >= 0; j--) {
          const { seconds } = best.actions[i] ?? {};
          if (!seconds || i === j || !best.actions[j]?.seconds) continue;
          attempt(best.actions.map((item, k) => (k === j ? { ...item, seconds: Number((seconds + item.seconds).toFixed(2)) } : item)).filter((_, k) => k !== i));
        }
        if (best.actions[i]?.look && best.actions[i].look !== 'rival') put({ look: 'rival' });
        if (best.actions[i]?.keys?.length) put({ keys: [] });
        while (best.actions[i]?.seconds > 0.02 && put({ seconds: Number((best.actions[i].seconds / 2).toFixed(2)) }));
      }
    }
  }
}
