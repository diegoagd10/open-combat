import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const root = fileURLToPath(new URL('..', import.meta.url));
const output = root + 'docs/planos/';
const s = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
const { buildZocalo } = await s.ssrLoadModule('/src/zocalo.ts');
const n = (v) => +v.toFixed(2);
const all = buildZocalo().map((b) => {
  const c = Math.cos(b.yaw),
    k = Math.sin(b.yaw),
    w = b.width / 2,
    d = b.depth / 2;
  const pts = [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([x, z]) => [b.x + x * c + z * k, b.z - x * k + z * c]);
  const xs = pts.map((p) => p[0]),
    zs = pts.map((p) => p[1]);
  return {
    ...b,
    pts,
    y0: b.y - b.height / 2,
    y1: b.y + b.height / 2,
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  };
});
await s.close();
const B = all.filter((b) => !(b.x0 < -0.5 || b.z0 < -0.5 || b.x1 > 200.5 || b.z1 > 170.5));
const near = (a, b) => Math.abs(a - b) < 0.02;
const isBridge = (b) =>
  !b.roof &&
  near(b.y0, 3.85) &&
  near(b.y1, 4.15) &&
  b.shade > 0.9 &&
  Math.min(b.width, b.depth) > 1.9 &&
  Math.max(b.width, b.depth) < 45;
// Los vehículos y la ofrenda se dibujan en blanco. Lo negro son muros cortados.
const object = (b) => b.part === 'vehiculos' || b.part === 'ofrenda';
const poly = (b, a) => `<path d="M${b.pts.map((p) => n(p[0]) + ' ' + n(p[1])).join('L')}Z" ${a}/>`;
const F = 'font-family="Hanken Grotesk,Helvetica Neue,Helvetica,Arial,sans-serif"';
const txt = (x, z, t, z0 = 2.6, o = '') =>
  `<text x="${x}" y="${z}" font-size="${z0}" text-anchor="middle" ${o}>${t}</text>`;
const tag = (x, z, lines, sz = 2.6) =>
  lines
    .map(
      (l, i) =>
        `<text x="${x}" y="${n(z + i * sz * 1.15)}" font-size="${i ? n(sz * 0.8) : sz}" font-weight="${i ? 400 : 600}" text-anchor="middle" stroke="#fff" stroke-width=".9" stroke-linejoin="round" paint-order="stroke">${l}</text>`,
    )
    .join('');
const GX = [
    ['A', 0],
    ['B', 36],
    ['C', 52],
    ['D', 134],
    ['E', 150],
    ['F', 200],
  ],
  GZ = [
    ['1', 0],
    ['2', 38],
    ['3', 46],
    ['4', 84],
    ['5', 92],
    ['6', 130],
    ['7', 138],
    ['8', 170],
  ];
const tick = (x, z) => `<path d="M${x - 0.8} ${z + 0.8}l1.6 -1.6" stroke="#111" stroke-width=".35"/>`;
function frame() {
  let o = '';
  for (const [l, x] of GX)
    o += `<path d="M${x} -23V176" stroke="#111" stroke-width=".1" stroke-dasharray="4 1 .6 1"/><circle cx="${x}" cy="-26" r="3" fill="#fff" stroke="#111" stroke-width=".25"/>${txt(x, -24.9, l, 3.2)}`;
  for (const [l, z] of GZ)
    o += `<path d="M-23 ${z}H206" stroke="#111" stroke-width=".1" stroke-dasharray="4 1 .6 1"/><circle cx="-26" cy="${z}" r="3" fill="#fff" stroke="#111" stroke-width=".25"/>${txt(-26, z + 1.1, l, 3.2)}`;
  const hx = (a, b, z) =>
    `<path d="M${a} ${z}H${b}" stroke="#111" stroke-width=".18"/>${tick(a, z)}${tick(b, z)}${txt((a + b) / 2, z - 1, (b - a).toFixed(2), 2.4)}`;
  const hz = (a, b, x) =>
    `<path d="M${x} ${a}V${b}" stroke="#111" stroke-width=".18"/>${tick(x, a)}${tick(x, b)}<text transform="translate(${x - 1} ${(a + b) / 2})rotate(-90)" font-size="2.4" text-anchor="middle">${(b - a).toFixed(2)}</text>`;
  for (let i = 1; i < GX.length; i++) o += hx(GX[i - 1][1], GX[i][1], -8);
  o += hx(0, 200, -15);
  for (let i = 1; i < GZ.length; i++) o += hz(GZ[i - 1][1], GZ[i][1], -8);
  o += hz(0, 170, -15);
  o += `<path d="M0 184h50v1.5h-50z" fill="#fff" stroke="#111" stroke-width=".25"/><path d="M0 184h10v1.5h-10zM20 184h10v1.5h-10zM40 184h10v1.5h-10z"/>`;
  for (const m of [0, 10, 20, 30, 40, 50]) o += txt(m, 189, m + (m == 50 ? ' m' : ''), 2.4);
  o += `<g transform="translate(192 186)"><circle r="6" fill="none" stroke="#111" stroke-width=".25"/><path d="M0 -6L2.4 4L0 2.2z"/><path d="M0 -6L-2.4 4L0 2.2z" fill="#fff" stroke="#111" stroke-width=".25"/>${txt(0, -7.4, 'N', 3.4, 'font-weight="600"')}</g>`;
  return o;
}
const stairs = [
  ['x', 12, 6, 2.3],
  ['z', 68, 62, 2.3],
  ['z', 114, 108, 2.3],
  ['x', 13, 7, 167.6],
  ['x', 72, 66, 167.7],
  ['x', 121, 115, 167.7],
  ['x', 79, 73, 2.5],
  ['x', 99, 105, 2.5],
  ['z', 36, 30, 116.3],
  ['x', 184, 178, 43.2],
  ['x', 184, 178, 80.6],
  ['x', 184, 178, 156.8],
];
const arrows = (up) =>
  stairs
    .map(([a, p, q, c]) => {
      if (up == 'D') [p, q] = [q, p];
      const d = Math.sign(q - p),
        e = q - d * 0.4;
      return a == 'x'
        ? `<path d="M${p} ${c}H${e}m${-d * 0.9} -.6l${d * 0.9} .6l${-d * 0.9} .6" fill="none" stroke="#111" stroke-width=".22"/>${tag(p - d * 1.6, c + 0.7, [up], 1.9)}`
        : `<path d="M${c} ${p}V${e}m-.6 ${-d * 0.9}l.6 ${d * 0.9}l.6 ${-d * 0.9}" fill="none" stroke="#111" stroke-width=".22"/>${tag(c, p - d * 1.4 + 0.7, [up], 1.9)}`;
    })
    .join('');
function plan(cut, tall, upper) {
  let o = '';
  const leaf = (b) =>
    !b.roof && ((near(b.y0, 2.35) && near(b.width, 2.2)) || (near(b.y0, 4.15) && near(b.width, 1.4)));
  const step = (b) => (near(b.y0, 0.1) || near(b.y0, -1.4)) && Math.min(b.width, b.depth) < 0.5;
  const seen = B.filter((b) => b.solid && b.y0 < cut && !leaf(b)).sort(
    (a, b) => a.y1 - b.y1 || a.roof - b.roof,
  );
  for (const b of seen) {
    if (b.y1 <= cut || step(b)) {
      const ground = !b.outlined;
      let fill = '#fff',
        st = `stroke="#444" stroke-width=".12"`;
      if (ground) {
        fill = b.y1 < 0.1 ? '#dededa' : '#f4f4f1';
        st = `stroke="${fill}" stroke-width=".05"`;
      }
      if (upper && !ground && (b.y1 < 4.1 || (b.y1 < 5 && !near(b.y1, 4.15)))) {
        st = 'stroke="#b9b9b5" stroke-width=".1"';
        fill = '#efefec';
      }
      if (upper && ground) {
        fill = b.y1 < 0.1 ? '#e9e9e6' : '#f1f1ee';
        st = `stroke="${fill}" stroke-width=".05"`;
      }
      if (upper && near(b.y1, 4.15) && !isBridge(b)) st = 'stroke="#fff" stroke-width=".05"';
      if (upper && isBridge(b)) fill = '#ffe600';
      o += poly(b, `fill="${fill}" ${st}`);
    } else {
      const big = Math.min(b.width, b.depth) > 4;
      o +=
        !object(b) &&
        (b.y1 >= tall ||
          (upper && b.y1 > 5.6 && b.y0 < 3.5 && b.width > 4) ||
          (!upper && b.y1 >= 3 && b.y0 < 0.05))
          ? poly(
              b,
              big
                ? 'fill="url(#h)" stroke="#111" stroke-width=".4"'
                : 'fill="#111" stroke="#111" stroke-width=".06"',
            )
          : poly(b, 'fill="#fff" stroke="#111" stroke-width=".22"');
    }
  }
  if (!upper) {
    for (const b of B.filter((b) => near(b.y0, 2.35) && near(b.width, 2.2)))
      o += `<circle cx="${n(b.x)}" cy="${n(b.z)}" r="1.5" fill="none" stroke="#444" stroke-width=".16"/><path d="M${n(b.x - 1.5)} ${n(b.z)}h3M${n(b.x)} ${n(b.z - 1.5)}v3" stroke="#444" stroke-width=".1"/>`;
    for (const b of B.filter(isBridge))
      o += poly(
        b,
        'fill="#ffe600" fill-opacity=".35" stroke="#111" stroke-width=".3" stroke-dasharray="1.2 .7"',
      );
    for (const b of B.filter((b) => near(b.y1, -0.4) && near(b.y0, -3.75) && b.width * b.depth < 60))
      o += poly(b, 'fill="none" stroke="#111" stroke-width=".18" stroke-dasharray=".8 .8"');
  }
  return o;
}
const wrap = (vb, body, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${label}" ${F} fill="#111"><defs><pattern id="h" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" fill="#fff"/><path d="M0 0V1.6" stroke="#111" stroke-width=".3"/></pattern></defs><rect x="-60" y="-60" width="400" height="400" fill="#fff"/>${body}</svg>`;
const secMark = `<path d="M-4 100H2M198 100H205" stroke="#111" stroke-width=".7"/><path d="M-4 100l-1.4 0l1.4 -3zM205 100l1.4 0l-1.4 -3z"/>${txt(-4.6, 104, 'A', 3.2, 'font-weight="600"')}${txt(205.6, 104, "A'", 3.2, 'font-weight="600"')}`;
const low = [
  [18, 20, ['Monte de Piedad', 'FFL +0.15']],
  [20, 63, ['Portales norte', 'Shops']],
  [20, 121, ['Portales sur', 'Shops']],
  [13, 148, ['Hotel']],
  [70, 150.4, ['Ayuntamiento']],
  [118, 152, ['Edificio gemelo']],
  [89, 19, ['Catedral']],
  [122, 30.5, ['Sagrario']],
  [181.6, 27.6, ['Ruinas', 'del Templo'], 2.2],
  [163.6, 30.8, ['-1.35'], 2],
  [176, 76, ['Palacio Nacional']],
  [176, 57.5, ['Patio Mariano']],
  [177, 106, ['Patio central']],
  [176, 131.5, ['Patio de Honor']],
  [67, 88, ['Street Market']],
  [121.5, 67, ['Stage']],
  [64.5, 119.6, ['Tent']],
  [121, 117.8, ['Altar']],
  [93, 96.4, ['Flagpole', '+1.95']],
  [96, 103.6, ['Plaza']],
  [57, 133.6, ['Metro']],
  [125, 57, ['Metro']],
  [93, 43.5, ['Forecourt']],
  [44, 72, ['West', 'Street']],
  [140, 80, ['East', 'Street']],
  [96, 166, ['South Avenue']],
  [96, 54.2, ['North Street']],
  [96, 137.5, ['South Street']],
  [178, 38.4, ['Moneda Street']],
];
const up = [
  [18, 19, ['Monte de Piedad']],
  [20, 54, ['Portales norte']],
  [20, 102, ['Portales sur']],
  [13, 146, ['Hotel']],
  [70, 151.4, ['Ayuntamiento']],
  [118, 152, ['Edificio gemelo']],
  [89, 31, ['Catedral choir']],
  [122, 23, ['Sagrario']],
  [181.6, 27.6, ['Ruinas', 'del Templo'], 2.2],
  [176, 76.6, ['Palacio Nacional']],
  [176, 63, ['Open to', 'courtyard']],
  [177, 100, ['Open to', 'courtyard']],
  [176, 137, ['Open to', 'courtyard']],
  [18.5, 17 + 2.4, []],
  [70, 158.5, ['Open below']],
  [118, 158.8, ['Open below']],
  [146.4, 96, ['Balcony']],
  [70.5, 41.8, ['Tower +6.15']],
].filter((l) => l[2].length);
const bridges = [
  [23.5, 42],
  [17.5, 88],
  [25.5, 134],
  [42, 157.5],
  [94, 153.5],
  [144, 148.6],
  [172.5, 30],
  [152, 16],
  [113, 21.5],
  [48, 21.5],
];
const bt = bridges
  .map(
    ([x, z], i) =>
      `<circle cx="${x}" cy="${z}" r="1.9" fill="#111"/><text x="${x}" y="${z + 0.85}" font-size="2.3" font-weight="600" text-anchor="middle" fill="#fff">${i + 1}</text>`,
  )
  .join('');
const VB = '-32 -32 244 230';
fs.writeFileSync(
  output + 'planta-baja.svg',
  wrap(
    VB,
    plan(1.35, 3.5, false) + frame() + secMark + arrows('U') + low.map((l) => tag(...l)).join('') + bt,
    'Ground floor',
  ),
);
fs.writeFileSync(
  output + 'planta-alta.svg',
  wrap(
    VB,
    plan(5.35, 6.7, true) + frame() + secMark + arrows('D') + up.map((l) => tag(...l)).join('') + bt,
    'Upper floor',
  ),
);
const Y = (v) => n(-v);
const r = (a, b, y0, y1, at) => `<path d="M${n(a)} ${Y(y0)}H${n(b)}V${Y(y1)}H${n(a)}Z" ${at}/>`;
const lev = (x0, x1, list) =>
  list
    .map(
      ([y, t]) =>
        `<path d="M${x0} ${-y}H${x1}" stroke="#111" stroke-width=".1" stroke-dasharray="4 1 .6 1"/><path d="M${x1} ${-y}l-1 -1.4h2z"/><text x="${x1 + 2}" y="${n(-y + 0.2)}" font-size="1.9">${t}</text>`,
    )
    .join('');
function section(zc) {
  let o = r(0, 200, -5.2, 0, 'fill="#d8d8d4"');
  const cutX = (b) => {
    const xs = [];
    for (let i = 0; i < 4; i++) {
      const p = b.pts[i],
        q = b.pts[(i + 1) % 4];
      if ((p[1] - zc) * (q[1] - zc) < 0) xs.push(p[0] + ((zc - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : null;
  };
  const beyond = B.filter((b) => b.z1 <= zc + 0.01 && b.y1 > 0.2).sort((a, b) => a.z1 - b.z1);
  for (const b of beyond) {
    const t = Math.min(1, (zc - b.z1) / 100),
      g = Math.round(70 + t * 110);
    o += r(
      b.x0,
      b.x1,
      Math.max(b.y0, 0),
      b.y1,
      `fill="${b.solid ? '#fff' : '#c9c9c5'}" stroke="rgb(${g},${g},${g})" stroke-width=".09"`,
    );
  }
  const cuts = B.map((b) => [b, cutX(b)]).filter((c) => c[1]);
  const w = cuts
    .filter(([b]) => b.yaw && near(b.y1, -0.4) && near(b.depth, 0.4))
    .map((c) => c[1])
    .sort((a, b) => a[0] - b[0]);
  if (w.length == 2) o += r(w[0][1], w[1][0], -3.75, -0.4, 'fill="#fff"');
  for (const [b, [a, c]] of cuts) {
    if (near(b.y1, -3.75) && b.width > 50) {
      if (w.length == 2) o += r(w[0][0], w[1][1], -4.05, -3.75, 'fill="#111"');
      continue;
    }
    const loose =
      object(b) ||
      (b.y1 < 3.4 && b.y0 > -0.1 && b.height > 0.5 && c - a > 0.5 && !near(c - a, 1));
    o += r(
      a,
      c,
      b.y0,
      b.y1,
      `fill="${isBridge(b) ? '#ffe600' : loose ? '#fff' : b.height > 4 && c - a > 4 ? 'url(#h)' : '#111'}" stroke="#111" stroke-width=".08"`,
    );
  }
  return o;
}
const sec = section(100);
const secTags = [
  [18, -10.4, 'Portales'],
  [93, -33, 'Flagpole'],
  [50, -20, 'Catedral, behind'],
  [177, -19.5, 'Palacio Nacional'],
  [103, 3.2, 'Metro Tunnel'],
]
  .map(([x, y, t]) => tag(x, y, [t], 2.3))
  .join('');
fs.writeFileSync(
  output + 'corte.svg',
  wrap(
    '-6 -38 232 45',
    sec +
      lev(0, 206, [
        [0, 'EL. ±0.00'],
        [4.15, 'EL. +4.15'],
        [8.8, 'EL. +8.80'],
        [14, 'EL. +14.00'],
        [-3.75, 'EL. -3.75'],
      ]) +
      secTags,
    "Section A-A'",
  ),
);
let el = '';
const X = (z) => n(z - 40);
el += r(0, 120, 0, 8.8, 'fill="#8d8d89"');
for (const b of B.filter(
  (b) =>
    b.x0 < 151.05 &&
    b.x0 > 147.5 &&
    b.z0 > 39.9 &&
    b.z0 < 161 &&
    b.y1 > 0.2 &&
    !(b.depth > 100 && b.height < 0.5 && b.x0 > 150.5) &&
    b.x1 <= 201 &&
    !(near(b.y1, 2.65) || (b.y1 < 2.7 && b.y0 < 0.01 && b.x0 < 149)),
).sort((a, b) => b.x0 - a.x0 || a.solid - b.solid)) {
  if (b.z0 >= 160) continue;
  el += r(
    X(b.z0),
    X(b.z1),
    Math.max(0, b.y0),
    b.y1,
    `fill="${b.solid ? (b.shade < 0.3 ? '#111' : '#fff') : b.shade < 0.6 ? '#8d8d89' : '#fff'}" stroke="${near(b.y0, 8.8) && near(b.y1, 14) ? '#fff' : '#333'}" stroke-width=".07"`,
  );
}
el +=
  r(-2, 122, -0.5, 0, 'fill="#111"') +
  lev(0, 125, [
    [0, '±0.00'],
    [4.15, '+4.15'],
    [8.8, '+8.80'],
    [14, '+14.00'],
    [17.6, '+17.60'],
  ]);
el += [
  [27, 'Puerta Mariana'],
  [60, 'Puerta central'],
  [93, 'Puerta de Honor'],
  [5, 'North Tower'],
  [115, 'South Tower'],
]
  .map(([x, t]) => txt(x, 3.4, t, 1.9))
  .join('');
fs.writeFileSync(output + 'alzado.svg', wrap('-4 -25 141 30.5', el, 'Palacio Nacional, west elevation'));
