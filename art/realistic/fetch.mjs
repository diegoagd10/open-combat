import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const here = import.meta.dirname;
const out = path.join(here, 'source');
const wanted = JSON.parse(await readFile(path.join(here, 'assets.json'), 'utf8'));
const headers = { 'User-Agent': 'asset-fetch/1.0' };

async function save({ url, md5 }, file) {
  const matches = (data) => createHash('md5').update(data).digest('hex') === md5;
  const old = await readFile(file).catch(() => null);
  if (old && matches(old)) return;
  if (new URL(url).hostname !== 'dl.polyhaven.org') throw new Error(`Unexpected host: ${url}`);
  const data = Buffer.from(await (await fetch(url, { headers })).arrayBuffer());
  if (!matches(data)) throw new Error(`Checksum mismatch: ${url}`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}

async function fetchAsset(kind, name, size) {
  const response = await fetch(`https://api.polyhaven.com/files/${name}`, { headers });
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const files = await response.json();
  const dir = path.join(out, kind, name);
  if (kind === 'hdri') return save(files.hdri[size].hdr, path.join(dir, `${name}.hdr`));
  if (kind === 'textures') {
    const maps = { diff: files.Diffuse ?? files.diffuse, nor: files.nor_gl, arm: files.arm, disp: files.Displacement };
    return Promise.all(Object.entries(maps).map(([map, sizes]) => sizes && save(sizes[size].jpg, path.join(dir, `${map}.jpg`))));
  }
  const { gltf } = files.gltf[size];
  return Promise.all([
    save(gltf, path.join(dir, `${name}.gltf`)),
    ...Object.entries(gltf.include).map(([file, source]) => {
      const target = path.join(dir, file);
      if (!target.startsWith(dir + path.sep)) throw new Error(`Unexpected path: ${file}`);
      return save(source, target);
    }),
  ]);
}

const jobs = Object.entries(wanted).flatMap(([kind, list]) => Object.entries(list).map(([name, size]) => [kind, name, size]));
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    await fetchAsset(...job).catch((error) => { process.exitCode = 1; console.error(job.join(' '), error.message); });
  }
}));
