// Shares the skin of the arms between their bones the way El Patrón's does, so the forearm does not wring when the wrist turns.
// Run it after termina.mjs: node art/modelos/fuentes/personajes/brazos.mjs <name...>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const FOLDER = 'art/modelos';
// Along the arm, in steps: -1 is the shoulder, 0 the elbow and 1 the wrist.
const [FROM, TO, STEP] = [-0.5, 1.3, 0.05];
// Their sleeves are thinner than El Patrón's jacket, which hides a soft elbow. Theirs bends in a shorter stretch.
const ELBOW = 2.5;
const COUNT = Math.round((TO - FROM) / STEP) + 1;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const smooth = (value) => THREE.MathUtils.smoothstep(value, 0, 1);

function* armPoints(document) {
  const root = document.getRoot();
  const node = root.listNodes().find((item) => item.getSkin() && item.getMesh());
  const skin = node.getSkin();
  const names = skin.listJoints().map((joint) => joint.getName().replace('mixamorig:', ''));
  const place = (name) => new THREE.Vector3().setFromMatrixPosition(
    new THREE.Matrix4().fromArray(skin.getInverseBindMatrices().getElement(names.indexOf(name), [])).invert(),
  );
  for (const side of ['Left', 'Right']) {
    const [shoulder, elbow, wrist] = ['Arm', 'ForeArm', 'Hand'].map((name) => place(side + name));
    const upper = elbow.clone().sub(shoulder);
    const fore = wrist.clone().sub(elbow);
    for (const primitive of node.getMesh().listPrimitives()) {
      const [position, joints, weights] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((name) => primitive.getAttribute(name));
      for (let i = 0; i < position.getCount(); i++) {
        const from = new THREE.Vector3(...position.getElement(i, [])).sub(elbow);
        let along = from.dot(fore) / fore.lengthSq();
        if (along < 0) along = Math.min(0, from.dot(upper) / upper.lengthSq());
        if (along < FROM || along > TO) continue;
        const shares = new Map();
        const at = weights.getElement(i, []);
        joints.getElement(i, []).forEach((joint, k) => at[k] && shares.set(names[joint], (shares.get(names[joint]) ?? 0) + at[k]));
        const parts = { arm: 0, fore: 0, hand: 0 };
        for (const [name, share] of shares) {
          if (name === `${side}Arm`) parts.arm += share;
          else if (name === `${side}ForeArm`) parts.fore += share;
          else if (name.startsWith(`${side}Hand`)) parts.hand += share;
        }
        const total = parts.arm + parts.fore + parts.hand;
        if (total > 0.5) yield { side, along, shares, parts, total, names, i, joints, weights };
      }
    }
  }
}

function measure(document) {
  const sums = Array.from({ length: COUNT }, () => ({ arm: 0, hand: 0, count: 0 }));
  for (const { along, parts, total } of armPoints(document)) {
    const sum = sums[Math.round((along - FROM) / STEP)];
    sum.arm += parts.arm / total;
    sum.hand += parts.hand / total;
    sum.count++;
  }
  return sums.map(({ arm, hand, count }) => ({ arm: arm / count, hand: hand / count }));
}

const model = measure(await io.read(`${FOLDER}/patron.glb`));
for (const name of process.argv.slice(2)) {
  const document = await io.read(`${FOLDER}/${name}.glb`);
  let changed = 0;
  for (const { side, along, shares, parts, total, names, i, joints, weights } of armPoints(document)) {
    const wanted = (part) => {
      const spot = THREE.MathUtils.clamp(((part === 'arm' ? along * ELBOW : along) - FROM) / STEP, 0, COUNT - 1);
      const low = Math.min(COUNT - 2, Math.floor(spot));
      return THREE.MathUtils.lerp(model[low][part], model[low + 1][part], spot - low);
    };
    // Enters and leaves little by little, so there is no step where the change begins.
    const blend = smooth((along - FROM) / 0.15) * smooth((TO - along) / 0.15);
    const arm = THREE.MathUtils.lerp(parts.arm, wanted('arm') * total, blend);
    const hand = THREE.MathUtils.lerp(parts.hand, wanted('hand') * total, blend);
    const next = new Map(shares);
    next.set(`${side}Arm`, arm);
    next.set(`${side}ForeArm`, total - arm - hand);
    // The fingers keep their part of the hand.
    if (parts.hand > 0) for (const [bone, share] of shares) {
      if (bone.startsWith(`${side}Hand`)) next.set(bone, (share / parts.hand) * hand);
    }
    else next.set(`${side}Hand`, hand);
    const list = [...next].filter(([, share]) => share > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = list.reduce((all, [, share]) => all + share, 0);
    while (list.length < 4) list.push([names[0], 0]);
    joints.setElement(i, list.map(([bone]) => names.indexOf(bone)));
    weights.setElement(i, list.map(([, share]) => share / sum));
    changed++;
  }
  await io.write(`${FOLDER}/${name}.glb`, document);
  console.log(`${name}: ${changed} points of the arms`);
}
