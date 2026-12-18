// Mapa a partir de um modelo 3D (.glb): abre o modelo no navegador, tira uma "foto" dele visto de cima
// (vira a imagem do mapa 2D e da mesa) e calcula o tamanho da grade. No 3D explorável o próprio modelo vira o mundo.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.min.js';

export function parseGlb(buf) {
  return new Promise((ok, fail) => {
    new GLTFLoader().parse(buf, '', (g) => ok(g.scene), (e) => {
      console.warn(e);
      const msg = String(e?.message || e);
      fail(new Error(/draco|meshopt|ktx|basis/i.test(msg) ? 'Esse modelo está comprimido (Draco/Meshopt/KTX). Exporte de novo sem compressão.' : 'Não consegui abrir esse modelo 3D. Exporte como .glb (glTF binário).'));
    });
  });
}

export async function fetchGlb(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Não consegui baixar o modelo 3D do mapa');
  return parseGlb(await res.arrayBuffer());
}

// caixa do modelo só com o que aparece (ignora luzes e câmeras)
export function modelBox(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  return box;
}

// Encaixa o modelo no retângulo do mapa 3D: x de 0 a W, z de 0 a D, o ponto mais baixo em y = 0
export function fitModel(obj, W) {
  const box = modelBox(obj), size = box.getSize(new THREE.Vector3());
  const k = W / Math.max(1e-6, size.x);
  const holder = new THREE.Group();
  obj.position.sub(box.min);
  const inner = new THREE.Group(); inner.add(obj);
  inner.scale.setScalar(k);
  holder.add(inner);
  holder.updateMatrixWorld(true);
  return { holder, k, size };
}

// "Foto" de cima, sem perspectiva: a imagem do mapa 2D
export function topView(obj, maxPx = 2048) {
  const box = modelBox(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const wide = size.x >= size.z;
  const w = wide ? maxPx : Math.max(64, Math.round(maxPx * size.x / size.z));
  const h = wide ? Math.max(64, Math.round(maxPx * size.z / size.x)) : maxPx;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2a241e');
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a4a, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(0.4, 1, 0.25); scene.add(sun);
    const parent = obj.parent;
    scene.add(obj);
    const cam = new THREE.OrthographicCamera(-size.x / 2, size.x / 2, size.z / 2, -size.z / 2, 0.01, size.y + 20);
    cam.position.set(c.x, box.max.y + 10, c.z);
    cam.up.set(0, 0, -1);
    cam.lookAt(c.x, box.min.y, c.z);
    renderer.render(scene, cam);
    scene.remove(obj); if (parent) parent.add(obj);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return { canvas: out, width: w, height: h };
  } finally {
    renderer.dispose(); renderer.forceContextLoss?.();
  }
}

// Prepara tudo para virar mapa. askCells(metrosDeLargura, sugestão) -> quantos quadrados de largura (ou null = cancelar)
export async function prepareModelMap(file, askCells) {
  const buf = await file.arrayBuffer();
  const head = new TextDecoder().decode(new Uint8Array(buf, 0, Math.min(4, buf.byteLength)));
  if (head !== 'glTF') throw new Error('Envie um modelo 3D no formato .glb (glTF binário). Quase todo programa 3D exporta assim.');
  if (buf.byteLength > 40 * 1024 * 1024) throw new Error('Modelo grande demais (máx. 40 MB)');
  const obj = await parseGlb(buf);
  const size = modelBox(obj).getSize(new THREE.Vector3());
  if (!(size.x > 0 && size.z > 0)) throw new Error('Esse modelo está vazio');
  // quase todo programa usa metros; números enormes costumam ser centímetros
  const meters = Math.max(size.x, size.z) > 400 ? size.x / 100 : size.x;
  const guess = Math.max(4, Math.min(200, Math.round(meters / 1.5)));
  const cells = await askCells(meters, guess);
  if (!cells) return null;
  const shot = topView(obj);
  const image = await new Promise(r => shot.canvas.toBlob(r, 'image/jpeg', 0.9));
  let tris = 0;
  obj.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return {
    glb: new Blob([buf], { type: 'model/gltf-binary' }), image, width: shot.width, height: shot.height,
    gridSize: Math.max(8, Math.min(600, Math.round(shot.width / cells))),
    name: (file.name || 'Mapa 3D').replace(/\.[^.]+$/, '').slice(0, 60) || 'Mapa 3D', tris: Math.round(tris),
  };
}
