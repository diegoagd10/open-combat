import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const here = import.meta.dirname;
const { size, cell } = JSON.parse(await readFile(path.join(here, 'area.json'), 'utf8'));
const [x, y, z] = size.map((side) => side / cell);
const raw = { width: x * y, height: 12 * z, channels: 3 };
await sharp(await readFile(path.join(here, 'source/sheet.rgb')), { raw })
  .webp({ quality: 88, smartSubsample: true, effort: 6 }).toFile(path.join(here, 'portales.webp'));

const scan = path.join(here, 'source/textures/grey_plaster_02');
const side = 1024;
const load = (name) => sharp(path.join(scan, `${name}.jpg`)).resize(side, side);
const [normal, paint] = await Promise.all([
  load('nor').removeAlpha().raw().toBuffer(),
  load('diff').greyscale().normalise({ lower: 1, upper: 99 }).raw().toBuffer(),
]);
const detail = Buffer.alloc(side * side * 3);
for (let i = 0; i < side * side; i++) {
  detail[3 * i] = normal[3 * i];
  detail[3 * i + 1] = normal[3 * i + 1];
  detail[3 * i + 2] = paint[i];
}
await sharp(detail, { raw: { width: side, height: side, channels: 3 } })
  .webp({ quality: 82, smartSubsample: true, effort: 6 }).toFile(path.join(here, 'detail.webp'));
