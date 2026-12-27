// The arms do not wring while the characters switch weapons: the forearms keep their thickness and the elbows do not turn like a screw.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { createServer } from 'vite';

// Share of its own thickness that each slice of the forearm has to keep. It loses it when the skin follows the wrong bone.
const KEPT = 0.88;
// Slices from just after the elbow (0) to just before the wrist (1). In the joints themselves some folding is normal.
const SLICES = [0.4, 0.5, 0.6, 0.7, 0.8];
const FRAME = 1 / 30;

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const { CHARACTERS, SWAP } = await server.ssrLoadModule('/src/partida/datos.ts');

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const read = async (name) => (await io.read(`art/modelos/juego/${name}.glb`)).getRoot();
const clean = (name) => name.replace(/[[\].:/]/g, '');

// The skeleton of a model as Three.js objects, ready to pose.
function skeleton(root) {
  const bones = new Map();
  const copy = (node) => {
    const bone = new Object3D();
    bone.position.fromArray(node.getTranslation());
    bone.quaternion.fromArray(node.getRotation());
    bone.scale.fromArray(node.getScale());
    bones.set(clean(node.getName()), bone);
    for (const child of node.listChildren()) bone.add(copy(child));
    return bone;
  };
  const top = new Object3D();
  for (const node of root.listScenes()[0].listChildren()) top.add(copy(node));
  return { top, bones };
}

function turns(clip) {
  return clip.listChannels().filter((channel) => channel.getTargetPath() === 'rotation').map((channel) => {
    const times = channel.getSampler().getInput().getArray();
    const values = channel.getSampler().getOutput();
    const [from, to] = [new Quaternion(), new Quaternion()];
    return {
      bone: clean(channel.getTargetNode().getName()),
      at(time) {
        let next = times.findIndex((value) => value > time);
        if (next < 0) next = times.length;
        const last = Math.max(0, next - 1);
        next = Math.min(next, times.length - 1);
        from.fromArray(values.getElement(last, []));
        to.fromArray(values.getElement(next, []));
        return next > last ? from.slerp(to, Math.max(0, (time - times[last]) / (times[next] - times[last]))) : from;
      },
    };
  });
}

// Where the edges of the triangles cross each slice of both forearms. The far mesh is left out: it has too few triangles there.
function slices(root) {
  const list = [];
  for (const node of root.listNodes().filter((item) => item.getSkin() && item.getMesh() && item.getName() !== 'Lejos')) {
    const skin = node.getSkin();
    const names = skin.listJoints().map((joint) => clean(joint.getName()));
    const undo = names.map((_, i) => new Matrix4().fromArray(skin.getInverseBindMatrices().getElement(i, [])));
    const place = (name) => new Vector3().setFromMatrixPosition(undo[names.indexOf(name)].clone().invert());
    for (const side of ['Right', 'Left']) {
      const elbow = place(`mixamorig${side}ForeArm`);
      const arm = place(`mixamorig${side}Hand`).sub(elbow);
      const own = new RegExp(`${side}(Arm|ForeArm|Hand)`);
      const found = SLICES.map((slice) => ({ side: side.toLowerCase(), slice, cuts: [] }));
      for (const primitive of node.getMesh().listPrimitives()) {
        const [position, joints, weights] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((name) => primitive.getAttribute(name));
        const points = Array.from({ length: position.getCount() }, (_, i) => {
          const at = weights.getElement(i, []);
          const pulls = joints.getElement(i, []).map((joint, k) => ({ name: names[joint], undo: undo[joint], share: at[k] })).filter(({ share }) => share > 0);
          const rest = new Vector3(...position.getElement(i, []));
          const along = rest.clone().sub(elbow).dot(arm) / arm.lengthSq();
          return { rest, pulls, along, own: pulls.reduce((sum, { name, share }) => sum + (own.test(name) ? share : 0), 0) > 0.9 };
        });
        const corners = primitive.getIndices().getArray();
        for (let i = 0; i < corners.length; i++) {
          const from = points[corners[i]];
          const to = points[corners[i % 3 === 2 ? i - 2 : i + 1]];
          if (!from.own || !to.own) continue;
          for (const { slice, cuts } of found) {
            if (from.along < slice !== to.along < slice) cuts.push({ from, to, share: (slice - from.along) / (to.along - from.along) });
          }
        }
      }
      list.push(...found);
    }
  }
  return list;
}

// Average distance to the center of the slice.
function thickness(cuts, place) {
  const points = cuts.map(({ from, to, share }) => place(from).clone().lerp(place(to), share));
  const center = points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length);
  return Math.sqrt(points.reduce((sum, point) => sum + point.distanceToSquared(center), 0) / points.length);
}

// Where each point is drawn in this pose.
function drawn(bones) {
  const done = new Map();
  const matrix = new Matrix4();
  return (point) => {
    if (!done.has(point)) {
      const out = new Vector3();
      for (const { name, share, undo } of point.pulls) {
        out.addScaledVector(point.rest.clone().applyMatrix4(matrix.multiplyMatrices(bones.get(name).matrixWorld, undo)), share);
      }
      done.set(point, out);
    }
    return done.get(point);
  };
}

for (const [character, { label, moves }] of Object.entries(CHARACTERS)) {
  test(`${label} keeps the thickness of the forearms when switching weapons`, async () => {
    const root = await read(character);
    const { top, bones } = skeleton(root);
    const clips = (await read(moves)).listAnimations().filter((clip) => clip.getName().startsWith('Cambiar'));
    assert.equal(clips.length, 6);
    const list = slices(root);
    assert.equal(list.length, 2 * SLICES.length, 'Both forearms');
    top.updateMatrixWorld(true);
    // In the pose of the file, before any animation.
    const still = drawn(bones);
    for (const slice of list) {
      assert(slice.cuts.length >= 6, `There is no ${slice.side} forearm at ${slice.slice}`);
      slice.own = thickness(slice.cuts, still);
    }
    let worst = { kept: Infinity };
    for (const clip of clips) {
      const tracks = turns(clip);
      for (let time = 0; time <= SWAP.duration; time += FRAME) {
        for (const { bone, at } of tracks) bones.get(bone)?.quaternion.copy(at(time));
        top.updateMatrixWorld(true);
        const place = drawn(bones);
        for (const { cuts, own, ...where } of list) {
          const kept = thickness(cuts, place) / own;
          if (kept < worst.kept) worst = { ...where, kept, time, clip: clip.getName() };
        }
      }
    }
    const { kept, side, slice, time, clip } = worst;
    assert(kept >= KEPT, `The ${side} forearm shrinks to ${(kept * 100).toFixed(0)}% at ${time.toFixed(2)} s of ${clip} (${slice} of the way to the wrist)`);
  });
}

// Seconds that the forearm may spend turned more than TWISTED degrees on itself against the upper arm. No elbow does that.
const TWISTED = 100;
const PASSING = 0.07;
// Luz's sleeve ends at the elbow, so the turn of her bare forearm does not show. Hers may not get longer.
const HIDDEN = { luz: 0.4 };

for (const moves of new Set(Object.values(CHARACTERS).map((character) => character.moves))) {
  test(`The elbows do not turn like a screw when switching weapons with the animations of ${CHARACTERS[moves].label}`, async () => {
    const root = await read(moves);
    const { bones } = skeleton(root);
    for (const clip of root.listAnimations().filter((item) => item.getName().startsWith('Cambiar'))) {
      for (const side of ['Right', 'Left']) {
        const forearm = bones.get(`mixamorig${side}ForeArm`);
        const line = bones.get(`mixamorig${side}Hand`).position.clone().normalize();
        const undo = forearm.quaternion.clone().invert();
        const { at } = turns(clip).find(({ bone }) => bone === `mixamorig${side}ForeArm`);
        let frames = 0;
        for (let time = 0; time <= SWAP.duration; time += FRAME) {
          const { x, y, z, w } = undo.clone().multiply(at(time));
          const half = Math.abs(Math.atan2(new Vector3(x, y, z).dot(line), w));
          if ((Math.min(half, Math.PI - half) * 360) / Math.PI > TWISTED) frames++;
        }
        const seconds = frames * FRAME;
        assert(seconds <= (HIDDEN[moves] ?? PASSING) + 1e-6, `The ${side.toLowerCase()} elbow is wrung for ${seconds.toFixed(2)} s of ${clip.getName()}`);
      }
    }
  });
}
