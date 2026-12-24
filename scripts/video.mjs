import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
const root = fileURLToPath(new URL('..', import.meta.url)),
  output = root + 'docs/planos/',
  N = 960;
const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'zocalo-'));
const code = `import * as THREE from 'three';import {buildZocalo} from '/src/zocalo.ts';import {buildGraybox} from '/src/graybox.ts';
const near=(a,b)=>Math.abs(a-b)<.02;
const boxes=buildZocalo().filter(b=>!(b.x-b.width/2<-.5||b.z-b.depth/2<-.5||b.x+b.width/2>200.5||b.z+b.depth/2>170.5));
const isBridge=b=>!b.roof&&near(b.y,4)&&near(b.height,.3)&&b.shade>.9&&Math.min(b.width,b.depth)>1.9&&Math.max(b.width,b.depth)<45;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xd8d8d4);
const low=boxes.filter(b=>!b.roof),st=buildGraybox(low),roof=buildGraybox(boxes.filter(b=>b.roof));
const yellow=new THREE.Color(0xffe600);low.forEach((b,i)=>isBridge(b)&&st.children[0].setColorAt(i,yellow));
scene.add(st,roof);
const base=new THREE.Mesh(new THREE.BoxGeometry(206,5,176),new THREE.MeshLambertMaterial({color:0xf4f4f1}));base.position.set(100,-6.6,85);base.receiveShadow=true;scene.add(base);
const sun=new THREE.DirectionalLight(0xffffff,2.0);sun.position.set(10,150,150);sun.target.position.set(100,0,85);sun.castShadow=true;sun.shadow.mapSize.set(8192,8192);sun.shadow.normalBias=.08;Object.assign(sun.shadow.camera,{left:-140,right:140,top:130,bottom:-130,near:1,far:380});
scene.add(sun,sun.target,new THREE.HemisphereLight(0xffffff,0x8a8a8a,1.7));
const cam=new THREE.PerspectiveCamera(24,16/9,10,2000),r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.shadowMap.enabled=true;r.setPixelRatio(2);r.setSize(1280,720);document.body.style.margin=0;document.body.append(r.domElement);
scene.traverse(o=>o.frustumCulled=false);const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),40);r.localClippingEnabled=true;roof.children.forEach(c=>{c.material.clippingPlanes=[plane];c.material.clipShadows=true;c.material.side=THREE.DoubleSide});[st,roof].forEach(g=>{const m=g.children[1].material;m.transparent=false;m.color.set(0x5c5c5a)});
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
window.draw=f=>{const t=f/${N},a=t*4*Math.PI+Math.PI/2+.45;const lift=ease((t-.40)/.12)-ease((t-.88)/.12);
 plane.constant=30-lift*26.3;
 const d=440,e=.6;cam.position.set(100+Math.cos(a)*Math.cos(e)*d,Math.sin(e)*d,85+Math.sin(a)*Math.cos(e)*d);cam.lookAt(100,-15,85);r.render(scene,cam);r.getContext().finish()};
window.ready=true;`;
const s = await createServer({
  root,
  server: { port: 5201, strictPort: true },
  logLevel: 'error',
  plugins: [
    {
      name: 't',
      resolveId: (i) => (i === '/turn.js' ? i : null),
      load: (i) => (i === '/turn.js' ? code : null),
      configureServer(v) {
        v.middlewares.use((q, r, n) => {
          if (q.url !== '/turn') return n();
          r.setHeader('content-type', 'text/html');
          r.end('<!doctype html><body><script type=module src=/turn.js></script>');
        });
      },
    },
  ],
});
await s.listen();
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5201/turn');
await p.waitForFunction('window.ready');
for (let f = 0; f < N; f++) {
  const image = await p.evaluate((f) => {
    draw(f);
    return document.querySelector('canvas').toDataURL('image/jpeg', 0.96);
  }, f);
  fs.writeFileSync(
    path.join(frames, String(f).padStart(4, '0') + '.jpg'),
    Buffer.from(image.split(',')[1], 'base64'),
  );
}
await b.close();
await s.close();
const ffmpeg = (...args) =>
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
ffmpeg(
  '-framerate',
  '30',
  '-i',
  path.join(frames, '%04d.jpg'),
  '-vf',
  'scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-color_range',
  'tv',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-c:v',
  'libx264',
  '-crf',
  '25',
  '-preset',
  'slow',
  '-movflags',
  '+faststart',
  output + 'giro.mp4',
);
ffmpeg('-i', path.join(frames, '0000.jpg'), '-vf', 'scale=1600:-2', '-q:v', '3', output + 'poster.jpg');
fs.rmSync(frames, { recursive: true });
