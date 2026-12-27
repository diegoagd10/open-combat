// Spreads the roll of the right arm over the shoulder, the elbow and the wrist in the weapon switches.
// The forearm used to spin almost a full turn on itself and the hand undid it, which wrung the sleeves.
// The elbow, the hand and the weapon stay where they were. Run it once, on a new export: node art/modelos/fuentes/personajes/giros.mjs <name>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MathUtils, Quaternion, Vector3 } from 'three';

const STEP = 10;
const SMOOTHNESS = 6;
const wrap = (angle) => MathUtils.euclideanModulo(angle + 180, 360) - 180;
const roll = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, degrees * MathUtils.DEG2RAD);
// How much the skin collapses. It has no limit at half a turn.
const collapse = (angle) => Math.min(1e4, Math.tan((Math.abs(wrap(angle)) * MathUtils.DEG2RAD) / 2) ** 2);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const path = `art/modelos/${process.argv[2]}.glb`;
const document = await io.read(path);
const root = document.getRoot();
const node = (name) => root.listNodes().find((item) => item.getName().replace(/^mixamorig:?/, '') === name);
const bones = ['RightArm', 'RightForeArm', 'RightHand'].map(node);
const rests = bones.map((bone) => new Quaternion().fromArray(bone.getRotation()));
const upper = new Vector3(...bones[1].getTranslation()).normalize();
const fore = new Vector3(...bones[2].getTranslation()).normalize();
// The line of the forearm as the hand sees it.
const axes = [upper, fore, fore.clone().applyQuaternion(rests[2].clone().invert())];

function twist(turn, i) {
  const { x, y, z, w } = rests[i].clone().invert().multiply(turn);
  return wrap(2 * Math.atan2(new Vector3(x, y, z).dot(axes[i]), w) * MathUtils.RAD2DEG);
}

const options = [];
for (let shoulder = -90; shoulder <= 90; shoulder += STEP) {
  for (let elbow = -180; elbow < 180; elbow += STEP) options.push([shoulder, elbow]);
}
const apply = ([a, b], [shoulder, elbow]) => [a[0] + shoulder, a[1] - shoulder + elbow, a[2] - elbow].map(wrap).concat(b);

for (const clip of root.listAnimations().filter((item) => item.getName().startsWith('Cambiar'))) {
  const outputs = bones.map((bone) => clip.listChannels().find((channel) => channel.getTargetNode() === bone && channel.getTargetPath() === 'rotation').getSampler().getOutput());
  const count = outputs[0].getCount();
  if (outputs.some((output) => output.getCount() !== count)) throw new Error(`${clip.getName()} has bones with different frames`);
  const turns = Array.from({ length: count }, (_, frame) => outputs.map((output) => new Quaternion().fromArray(output.getElement(frame, []))));
  const now = turns.map((three) => three.map(twist));

  // The cheapest way through all the frames. The first and the last one do not change, because other animations join there.
  const still = options.findIndex(([shoulder, elbow]) => !shoulder && !elbow);
  let costs = options.map((_, i) => (i === still ? 0 : Infinity));
  let before = options.map((option) => apply([now[0], []], option));
  const from = [];
  for (let frame = 1; frame < count; frame++) {
    const after = options.map((option) => apply([now[frame], []], option));
    const next = [];
    from.push(after.map((angles, i) => {
      let best = [Infinity, 0];
      const own = angles.reduce((sum, angle) => sum + collapse(angle), 0);
      costs.forEach((cost, k) => {
        if (cost + own >= best[0]) return;
        let all = cost + own;
        for (let j = 0; j < 3; j++) all += SMOOTHNESS * (wrap(angles[j] - before[k][j]) / 90) ** 2;
        if (all < best[0]) best = [all, k];
      });
      next.push(best[0]);
      return best[1];
    }));
    costs = next;
    before = after;
  }
  const chosen = [still];
  for (let frame = count - 2; frame >= 0; frame--) chosen.unshift(from[frame][chosen[0]]);

  // Without the jumps of a full turn, and softened because the options go in steps.
  const paths = [0, 1].map((k) => {
    const list = chosen.map((i) => options[i][k]);
    for (let i = 1; i < count; i++) list[i] = list[i - 1] + wrap(list[i] - list[i - 1]);
    for (let pass = 0; pass < 2; pass++) {
      const old = [...list];
      for (let i = 1; i < count - 1; i++) list[i] = (old[i - 1] + 2 * old[i] + old[i + 1]) / 4;
    }
    return list;
  });
  const report = [now, []];
  turns.forEach(([arm, forearm, hand], frame) => {
    const [shoulder, elbow] = [paths[0][frame], paths[1][frame]];
    arm.multiply(roll(upper, shoulder));
    forearm.premultiply(roll(upper, -shoulder)).multiply(roll(fore, elbow));
    hand.premultiply(roll(fore, -elbow));
    const three = [arm, forearm, hand];
    report[1].push(three.map(twist));
    three.forEach((turn, i) => {
      // Neighboring frames on the same side, so the game takes the short way between them.
      if (frame && turn.dot(turns[frame - 1][i]) < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      outputs[i].setElement(frame, turn.toArray());
    });
  });
  const most = (list) => [0, 1, 2].map((i) => Math.max(...list.map((angles) => Math.abs(angles[i]))).toFixed(0)).join(', ');
  console.log(`${clip.getName()}: shoulder, elbow and wrist turn up to ${most(report[0])} degrees, now ${most(report[1])}`);
}
await io.write(path, document);
