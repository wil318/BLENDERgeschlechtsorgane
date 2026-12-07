import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import * as CW from './content.js';          // weiblich
import * as CM from './content_m.js';        // männlich
import * as CV from './content_v.js';        // Vergleich
const { PHASES, FERTILE, TAGS } = CW;

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const DEG = Math.PI / 180;
const STEP_SECONDS = 14;

// Fassung: index.html = Lösung (mit Erklärungen), index.html?aufgabe = Aufgabenfassung (Beobachtungsaufträge)
const AUFGABE = new URLSearchParams(location.search).has('aufgabe');
document.body.classList.toggle('aufgabe', AUFGABE);

const TOUCH = matchMedia('(pointer: coarse)').matches;
const LOW = TOUCH || (navigator.hardwareConcurrency || 8) <= 4;

// ------------------------------------------------------------------ renderer / scene
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const pixelRatio = Math.min(window.devicePixelRatio, LOW ? 1.5 : 2);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.98;

const BG = new THREE.Color('#060c18');
const scene = new THREE.Scene();
scene.background = BG;
scene.fog = new THREE.FogExp2(BG, 0.005);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.36;

const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.2, 800);
camera.position.set(-40, 10, -40);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.zoomToCursor = true;
controls.minDistance = 5;
controls.maxDistance = 140;
controls.screenSpacePanning = true;

scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x120d10, 0.55));
const key = new THREE.DirectionalLight(0xfff0da, 2.2);
key.position.set(-30, 40, -30);
scene.add(key);
const rim = new THREE.DirectionalLight(0x6fb6ff, 1.4);
rim.position.set(30, 18, 40);
scene.add(rim);
const under = new THREE.DirectionalLight(0xffd0b0, 0.7);
under.position.set(0, -40, -20);
scene.add(under);

// Schwebende Partikel für Tiefe
(() => {
  const n = 1200, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = THREE.MathUtils.randFloat(26, 110), th = Math.random() * Math.PI * 2, ph = Math.acos(THREE.MathUtils.randFloatSpread(2));
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: 0.45, map: dotTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: 0x86b6e8, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(g, m));
})();

function dotTexture(inner, outer, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '.45)'));
  gr.addColorStop(1, outer);
  x.fillStyle = gr;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------ post-processing
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: LOW ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(pixelRatio);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (!LOW) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.4, thickness: 0.5, scale: 1.0, samples: 12 });
  gtao.blendIntensity = 0.7;
  composer.addPass(gtao);
}
const outline = new OutlinePass(new THREE.Vector2(innerWidth, innerHeight), scene, camera);
Object.assign(outline, { edgeStrength: 4, edgeGlow: 0.6, edgeThickness: 1.3, pulsePeriod: 0 });
outline.visibleEdgeColor.set('#ffb35c');
outline.hiddenEdgeColor.set('#5a2e08');
composer.addPass(outline);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.45, 0.985);
composer.addPass(bloom);
composer.addPass(new OutputPass());


// ------------------------------------------------------------------ state
const state = {
  playing: false, tourIdx: 0, tourT: 0, labels: true,
  cut: 'G', umg: true, becken: false, koerper: false, bodyAmt: 0, xray: false, xrayAmt: 0, natural: false, hidden: new Set(),
  selected: null, flight: null, zoomGoal: null, highlight: [],
  day: 10, cyclePlaying: false, cycleManual: false, scene: 'zyklus', stationT: 0,
  erect: 0, erectManual: false, erectPlaying: false, erectDir: 1,
  model: null,
};

// ------------------------------------------------------------------ Modelle (werden erst bei Bedarf geladen)
// w = weiblich, m = männlich, v = Vergleich (beide nebeneinander)
const MODELS = {
  w: { key: 'w', file: 'weiblich', meta: 'meta_weiblich', content: CW, label: 'Der Weg der Eizelle in 3D', rec: null },
  m: { key: 'm', file: 'maennlich', meta: 'meta_maennlich', content: CM, label: 'Der Weg der Spermien in 3D', rec: null },
};
const V_OFFSET = 12;                      // Abstand der Modelle im Vergleich (cm, je zur Mitte)
let ANNOTATIONS = [], GROUPS = [], TOUR = [];
let meshes = [], bodyNodes = [];          // gerade sichtbare Modelle
const recs = () => Object.values(MODELS).map((m) => m.rec).filter(Boolean);
const shownRecs = () => (state.model === 'v' ? [MODELS.w.rec, MODELS.m.rec] : [MODELS[state.model]?.rec]).filter(Boolean);
const femaleActive = () => state.model === 'w';
const maleActive = () => state.model === 'm';

const loader = new GLTFLoader();
const loadGLB = (url, onProgress) => new Promise((res, rej) => loader.load(url, res, onProgress, rej));
function loadModel(key) {
  const M = MODELS[key];
  if (M.rec) return Promise.resolve(M.rec);
  if (M.loading) return M.loading;
  const prog = { a: 0, b: 0 };
  const showProg = () => {
    const p = Math.min(99, Math.round(Math.min(1, prog.a) * 80 + Math.min(1, prog.b) * 20));
    $('loadBar').style.width = p + '%';
    $('loadPct').textContent = p + ' %';
  };
  $('loader').classList.remove('done');
  $('loadTitle').textContent = key === 'w' ? 'Lade weibliches Modell' : 'Lade männliches Modell';
  M.loading = Promise.all([
    fetch(`models/${M.meta}.json`).then((r) => r.json()),
    loadGLB(`models/${M.file}.glb`, (e) => { if (e.total) { prog.a = e.loaded / e.total; showProg(); } }),
    loadGLB(`models/${M.file}_morph.glb`, (e) => { if (e.total) { prog.b = e.loaded / e.total; showProg(); } }),
  ]).then(([meta, a, b]) => {
    const rec = { key, meta, group: new THREE.Group(), meshes: [], bodyNodes: [], folNodes: [], clNodes: [], endoNodes: [], erectNodes: [] };
    rec.group.add(a.scene, b.scene);
    scene.add(rec.group);
    processModel(rec);
    if (key === 'w') buildFx(rec);
    if (key === 'm') buildSpermFx(rec);
    M.rec = rec;
    $('loadBar').style.width = '100%';
    $('loader').classList.add('done');
    return rec;
  }).catch((err) => { $('loadPct').textContent = 'Fehler beim Laden: ' + err.message; throw err; });
  return M.loading;
}

// ------------------------------------------------------------------ Materialien
// Hüllen werden im Röntgenmodus durchsichtig (Blick auf Eizelle, Follikel, Schleimhaut, Schwellkörper, Hoden)
const SHELL = new Set(['Gebaermutter', 'Gebaermutterhals', 'Scheide', 'Eierstock', 'Eileiter', 'Blase', 'Harnroehre', 'Enddarm',
  'GrosseLippen', 'KleineLippen', 'Vorhof', 'Kitzlervorhaut', 'Hodensack', 'Penis', 'Vorhaut', 'Prostata',
  'Nebenhoden', 'Samenleiter', 'HarnSamenRoehre']);
// Schnittflächen dieser Organe treten hinter eingeschlossene Strukturen zurück (Follikel im Eierstock usw.)
const CONTAINER = new Set(['Eierstock', 'Gebaermutter', 'Gebaermutterhals', 'Scheide', 'Penis', 'Hodensack']);
const NATURAL = {
  Eierstock: '#ead8c4', Follikel: '#f6efd8', Leitfollikel: '#f4ead0', Gelbkoerper: '#e6bf4a', Eileiter: '#e3a99a', Band: '#e2cfbf',
  Gebaermutter: '#d9898f', Schleimhaut: '#a8384a', Gebaermutterhals: '#dfa3a6', Scheide: '#e5aab0', Scheidenkranz: '#efc2c6',
  Vorhof: '#e8aeb4', KleineLippen: '#c9858e', GrosseLippen: '#c9977f', Kitzlereichel: '#cf8590', Kitzlerschaft: '#b8727f',
  Kitzlervorhaut: '#cf9298', Kitzlerschenkel: '#a8656f', Schwellkoerper: '#9e5f6c', Blase: '#e6c9b6', Harnroehre: '#e0b7a5',
  Enddarm: '#c48a72', Knochen: '#ece3cf',
  Hoden: '#efe4d8', Hodenkanaelchen: '#e8d2a8', Nebenhoden: '#e3b9a0', Samenleiter: '#e9cdbd', Blaeschendruese: '#e0c9a8',
  Prostata: '#d9a58f', CowperDruese: '#e2c2a8', HarnSamenRoehre: '#e0b7a5', Penis: '#c9977f', Eichel: '#cf8590', Vorhaut: '#cf9298',
  Penisschwellkoerper: '#a8656f', Harnroehrenschwellkoerper: '#9e5f6c', Hodensack: '#b98470',
};
const CL_FADE = new THREE.Color('#efe6cf');
const ERECT_TINT = new THREE.Color('#5b2a8f');


// Gewebe-Anmutung: leichte Farbmaserung (3D-Rauschen in Weltkoordinaten) und weicher Randschimmer,
// der wie durchscheinendes Gewebe wirkt (ersetzt echte Subsurface-Streuung).
const GLSL_NOISE = `
  varying vec3 vWPos;
  float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
function tissue(m, { rim = 0.2, mottle = 0.08 } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = GLSL_NOISE + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 1.0 + ${mottle.toFixed(3)} * (vnoise(vWPos * 1.6) - 0.5) * 2.0 + ${(mottle * 0.5).toFixed(3)} * (vnoise(vWPos * 6.5) - 0.5) * 2.0;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);
        totalEmissiveRadiance += diffuseColor.rgb * rimF * ${rim.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `tissue-${rim}-${mottle}`;
}

function parseName(name) {
  const i = name.lastIndexOf('__');
  return i < 0 ? { base: name, tags: 'GFS' } : { base: name.slice(0, i), tags: name.slice(i + 2) };
}


function processModel(rec) {
  rec.group.updateMatrixWorld(true);
  rec.group.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material;
    if (src.name === 'Koerper') {         // Körperumriss: eigener, sehr leichter Glas-Shader, nicht anklickbar
      o.material = bodyMaterial(src.color);
      o.renderOrder = 50;
      o.userData = { tags: parseName(o.name).tags, rec };
      rec.bodyNodes.push(o);
      return;
    }
    const isCap = /_Schnitt$/.test(src.name);
    const matBase = src.name.replace(/_Schnitt$/, '');
    const { base, tags } = parseName(o.name);
    const bone = matBase === 'Knochen';
    const wet = !bone && !isCap && matBase !== 'GrosseLippen' && matBase !== 'Hodensack' && matBase !== 'Penis';
    const m = new THREE.MeshPhysicalMaterial({
      name: src.name, color: src.color.clone(), roughness: bone ? 0.75 : isCap ? 0.62 : 0.5, metalness: 0,
      sheen: bone ? 0 : 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffe2e6'),
      clearcoat: wet ? (matBase === 'Schleimhaut' || matBase.includes('ollikel') ? 0.6 : 0.3) : 0, clearcoatRoughness: 0.42,
      side: THREE.FrontSide,   // alle Flächen zeigen nach außen (aus dem Distanzfeld ausgerichtet)
    });
    tissue(m, { rim: bone ? 0.05 : isCap ? 0.04 : 0.2, mottle: bone ? 0.05 : isCap ? (matBase === 'Hodenkanaelchen' ? 0.16 : 0.05) : 0.09 });
    if (bone) Object.assign(m, { transparent: true, opacity: 0.3, depthWrite: false });
    if (isCap && CONTAINER.has(matBase)) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    o.material = m;
    if (bone) o.renderOrder = 4;
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundsTree();
    const nat = new THREE.Color(NATURAL[matBase] || '#' + m.color.getHexString());
    if (isCap) nat.lerp(new THREE.Color('#ffffff'), 0.22);
    o.userData = {
      rec, base, tags, matBase, cap: isCap, bone, shell: SHELL.has(matBase), umg: base.startsWith('U_') && !bone,
      baseColor: m.color.clone(), natural: nat, ann: null, scaleNode: base === 'W_Leitfollikel' || base === 'W_Gelbkoerper',
      erectile: matBase === 'Penisschwellkoerper' || matBase === 'Harnroehrenschwellkoerper',
    };
    rec.meshes.push(o);
    if (base.startsWith('W_Leitfollikel')) rec.folNodes.push(o);
    if (base.startsWith('W_Gelbkoerper')) rec.clNodes.push(o);
    if (o.morphTargetInfluences) (rec.key === 'w' ? rec.endoNodes : rec.erectNodes).push(o);
  });
}

// Präfixe werden mit dem vollen Objektnamen verglichen (z. B. 'W_Gebaermutter_' passt auf W_Gebaermutter__G,
// aber nicht auf W_Gebaermutterhals__G)
function annotationForName(name, anns) {
  const order = [...anns].sort((a, b) => (b.parent ? 1 : 0) - (a.parent ? 1 : 0));   // spezifische Teile zuerst
  for (const a of order) if (a.meshes.some((p) => name.startsWith(p))) return a;
  return null;
}
const meshesIn = (rec, prefixes) => rec.meshes.filter((o) => prefixes.some((p) => o.name.startsWith(p)));
const annById = (id) => ANNOTATIONS.find((a) => a.id === id);

// Paare für den Vergleich: Liste der Objekte beider Modelle, zwei Ankerpunkte
function buildPairs() {
  const wA = (id) => CW.ANNOTATIONS.find((a) => a.id === id);
  const mA = (id) => CM.ANNOTATIONS.find((a) => a.id === id);
  return CV.PAIRS.map((p) => {
    const ws = [wA(p.w), ...(p.w2 || []).map(wA)];
    const m = mA(p.m);
    return {
      ...p, parent: null,
      list: [...ws.flatMap((a) => meshesIn(MODELS.w.rec, a.meshes)), ...meshesIn(MODELS.m.rec, m.meshes)],
      anchors: [{ rec: MODELS.w.rec, name: ws[0].anchor, label: ws.map((a) => a.title).join(' + ') }, { rec: MODELS.m.rec, name: m.anchor, label: m.title }],
      wAnns: ws, mAnn: m,
    };
  });
}

// Sichtbarkeit je Modell, Schnitt-Modus und Schalter
function applyVisibility() {
  const shown = shownRecs();
  for (const r of recs()) r.group.visible = shown.includes(r);
  for (const o of bodyNodes) o.visible = o.userData.tags.includes(state.cut) && (state.koerper || state.bodyAmt > 0.01);
  for (const o of meshes) {
    const u = o.userData;
    let v = u.tags.includes(state.cut);
    if (u.bone && !state.becken) v = false;
    if (u.umg && !state.umg) v = false;
    const hidAnn = u.hideAnn;
    if (hidAnn && (state.hidden.has(hidAnn.id) || (hidAnn.parent && state.hidden.has(hidAnn.parent)))) v = false;
    if (u.scaleNode && o.scale.x < 0.02) v = false;
    o.visible = v;
  }
}


// Körperumriss: in der Mitte fast unsichtbar, zu den Rändern hin hell (Glas-Silhouette); oben und unten ausgeblendet
function bodyMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.15) }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vV = -mv.xyz; vW = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main() {
        vec3 n = normalize(vN);
        float f = 1.0 - abs(dot(n, normalize(vV)));
        float a = 0.02 + 0.34 * pow(f, 3.0);
        a *= smoothstep(11.0, 7.0, vW.y) * smoothstep(-30.0, -23.0, vW.y);
        gl_FragColor = vec4(uColor * (0.8 + 0.3 * f), a * uOpacity);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}


// ------------------------------------------------------------------ Kamera
let home = { az: -140, el: 14, d: 54, t: [0, -3.2, -1] };
function computeHome() {
  const aspect = innerWidth / innerHeight;
  state.distScale = aspect >= 1.2 ? 1 : aspect >= 0.8 ? 1.25 : 1.7;
}
function viewToPose(v) {
  const t = new THREE.Vector3().fromArray(v.t || [0, 0, 0]);
  const d = v.d * state.distScale;
  const az = v.az * DEG, el = v.el * DEG;
  const p = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d).add(t);
  return { pos: p, target: t };
}
function flyTo(pos, target, dur = 1.6) {
  state.flight = { fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: pos.clone(), toTarget: target.clone(), t: 0, dur };
}
function resetView() {
  const p = viewToPose(TOUR[state.tourIdx]?.view || home);
  flyTo(p.pos, p.target);
}
function focusOn(a) {
  const box = new THREE.Box3();
  for (const o of a.list) if (o.visible) box.expandByObject(o);
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() * 0.5;
  const dir = camera.position.clone().sub(controls.target).normalize();
  const dist = clamp(r / Math.sin((camera.fov * DEG) / 2) * 1.2, 8, 60);
  flyTo(c.clone().addScaledVector(dir, dist), c, 1.2);
}
canvas.addEventListener('pointerdown', () => { state.flight = null; state.zoomGoal = null; });
canvas.addEventListener('wheel', () => { state.flight = null; state.zoomGoal = null; }, { passive: true });


// ------------------------------------------------------------------ Modell wechseln
async function setModel(key, { station = null } = {}) {
  const need = key === 'v' ? ['w', 'm'] : [key];
  for (const k of need) await loadModel(k);
  state.model = key;
  document.body.dataset.model = key;
  document.querySelectorAll('#modelSeg button').forEach((b) => {
    b.classList.toggle('on', b.dataset.model === key);
    b.setAttribute('aria-pressed', String(b.dataset.model === key));
  });
  const url = new URL(location.href);
  if (key === 'w') url.searchParams.delete('m'); else url.searchParams.set('m', key);
  history.replaceState(null, '', url);
  $('subtitle').textContent = key === 'v' ? 'Gleiche Anlage – zwei Wege' : MODELS[key].label;

  // Gruppen platzieren
  // Blick von vorn: +x (rechte Körperseite) erscheint links im Bild → weiblich links, männlich rechts
  MODELS.w.rec && MODELS.w.rec.group.position.set(key === 'v' ? V_OFFSET : 0, 0, 0);
  MODELS.m.rec && MODELS.m.rec.group.position.set(key === 'v' ? -V_OFFSET : 0, 0, 0);
  for (const r of recs()) r.group.updateMatrixWorld(true);

  // Inhalte und aktive Objekte
  const shown = shownRecs();
  meshes = shown.flatMap((r) => r.meshes);
  bodyNodes = shown.flatMap((r) => r.bodyNodes);
  for (const r of shown) {
    const anns = r.key === 'w' ? CW.ANNOTATIONS : CM.ANNOTATIONS;
    for (const o of r.meshes) o.userData.hideAnn = annotationForName(o.name, anns);
  }
  if (key === 'v') {
    ANNOTATIONS = buildPairs();
    GROUPS = [['Entsprechungen (weiblich ↔ männlich)', ANNOTATIONS.map((a) => a.id)]];
    TOUR = CV.TOUR;
    for (const o of meshes) o.userData.ann = null;
    for (const p of ANNOTATIONS) for (const o of p.list) o.userData.ann = p;
  } else {
    const C = key === 'w' ? CW : CM;
    ANNOTATIONS = C.ANNOTATIONS;
    GROUPS = C.GROUPS;
    TOUR = C.TOUR;
    const rec = MODELS[key].rec;
    for (const a of ANNOTATIONS) {
      a.list = meshesIn(rec, a.meshes);
      a.anchors = [{ rec, name: a.anchor, label: a.title }];
    }
    for (const o of meshes) o.userData.ann = o.userData.hideAnn;
  }
  $('cycle').hidden = key !== 'w';
  $('erect').hidden = key !== 'm';
  buildModelUI();
  state.playing = false;
  $('play').classList.add('paused');
  const idx = station ? Math.max(0, TOUR.findIndex((s) => s.id === station)) : 0;
  goToStep(idx, { instant: !station });
}

// ------------------------------------------------------------------ UI
let hotspots = [];
function buildModelUI() {
  const list = $('partList');
  list.replaceChildren();
  let n = 0;
  GROUPS.forEach(([label, ids]) => {
    list.insertAdjacentHTML('beforeend', `<li class="grp">${label}</li>`);
    for (const id of ids) {
      const a = annById(id);
      a.no = ++n;
      const li = document.createElement('li');
      if (a.parent) li.className = 'sub';
      li.innerHTML = `<button data-id="${a.id}"><span class="n">${String(a.no).padStart(2, '0')}</span><span class="dot" style="background:${a.color}"></span><span></span></button>`;
      li.querySelector('span:last-child').textContent = a.title;
      li.firstChild.addEventListener('click', () => select(a.id, true));
      list.appendChild(li);
    }
  });
  $('partCount').textContent = `· ${n}`;

  const host = $('hotspots');
  host.querySelectorAll('.hs').forEach((e) => e.remove());
  hotspots = [];
  for (const a of ANNOTATIONS) {
    for (const an of a.anchors) {
      if (!an.rec.meta.anchors[an.name]) continue;
      const el = document.createElement('button');
      el.className = 'hs';
      el.style.setProperty('--c', a.color);
      el.setAttribute('aria-label', an.label);
      el.innerHTML = `<span class="ring">${a.no}</span><span class="lbl"></span>`;
      el.querySelector('.lbl').textContent = an.label;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); select(a.id); });
      host.appendChild(el);
      // Anker auf einem wachsenden/schrumpfenden Objekt (Leitfollikel, Gelbkörper): Marke nur, solange es sichtbar groß ist
      const scaled = an.rec.meshes.find((o) => o.userData.base === an.name && o.userData.scaleNode);
      hotspots.push({ a, el, an, pos: new THREE.Vector3(), occluded: false, scaled });
    }
  }

  const ticks = $('ticks');
  ticks.replaceChildren();
  TOUR.forEach((s, i) => {
    const x = (i / TOUR.length) * 100;
    ticks.insertAdjacentHTML('beforeend', `<i style="left:${x}%"></i><span style="left:${x + 50 / TOUR.length}%">${i + 1}</span>`);
  });
  $('phaseTrack').innerHTML = TOUR.map(() => '<i style="--w:1"><b></b></i>').join('');
  $('scrub').max = String(TOUR.length * 1000 - 1);
}

function buildStaticUI() {
  $('indexToggle').addEventListener('click', () => {
    const c = $('index').classList.toggle('collapsed');
    $('indexToggle').setAttribute('aria-expanded', String(!c));
  });
  if (innerWidth < 1100 || innerHeight < 760) $('index').classList.add('collapsed');
  document.querySelectorAll('#modelSeg button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.model !== state.model) setModel(b.dataset.model);
  }));
  $('play').addEventListener('click', togglePlay);
  $('scrub').addEventListener('input', () => {
    const v = +$('scrub').value / 1000;
    const i = Math.floor(v);
    state.tourT = (v - i) * stepDur(TOUR[i]);
    if (i !== state.tourIdx) goToStep(i, { keepT: true });
  });
  $('phasePrev').addEventListener('click', () => step(-1));
  $('phaseNext').addEventListener('click', () => step(1));
  $('phaseLink').addEventListener('click', () => {
    const l = TOUR[state.tourIdx]?.link;
    if (l) setModel(l.model, { station: l.station });
  });

  document.querySelectorAll('#cutSeg button').forEach((b) => b.addEventListener('click', () => setCut(b.dataset.cut)));
  chip('umg', () => setUmg(!state.umg));
  chip('becken', () => setBecken(!state.becken));
  chip('koerper', () => setKoerper(!state.koerper));
  chip('xray', () => setXray(!state.xray));
  chip('natural', () => setNatural(!state.natural));
  chip('labels', () => {
    state.labels = !state.labels;
    setChip('labels', state.labels);
    $('hotspots').classList.toggle('hide-labels', !state.labels);
  });
  $('reset').addEventListener('click', resetView);
  $('infoClose').addEventListener('click', () => select(null));
  $('infoFocus').addEventListener('click', () => state.selected && focusOn(state.selected));
  const cycle = (d) => {
    const order = [...ANNOTATIONS].sort((x, y) => x.no - y.no);
    const i = state.selected ? order.indexOf(state.selected) : -1;
    select(order[(i + d + order.length) % order.length].id, true);
  };
  $('infoPrev').addEventListener('click', () => cycle(-1));
  $('infoNext').addEventListener('click', () => cycle(1));

  const slider = $('zoomSlider');
  slider.addEventListener('input', () => { state.zoomGoal = sliderToDist(+slider.value); state.sliderActive = true; state.flight = null; });
  slider.addEventListener('change', () => { state.sliderActive = false; });
  $('zoomIn').addEventListener('click', () => { state.flight = null; state.zoomGoal = clamp(currentDist() / 1.5, controls.minDistance, controls.maxDistance); });
  $('zoomOut').addEventListener('click', () => { state.flight = null; state.zoomGoal = clamp(currentDist() * 1.5, controls.minDistance, controls.maxDistance); });

  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.key === 'Escape') select(null);
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'x' || e.key === 'X') setXray(!state.xray);
    if (e.key === 's' || e.key === 'S') setCut({ G: 'F', F: 'S', S: 'G' }[state.cut]);
    if (e.key === '+' || e.key === '=') $('zoomIn').click();
    if (e.key === '-') $('zoomOut').click();
  });

  // Picking: Klick/Tap ohne Ziehen wählt Struktur
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    const hit = pick(e.clientX, e.clientY);
    select(hit ? hit.id : null);
  });
  if (!TOUCH) {
    let raf = 0;
    canvas.addEventListener('pointermove', (e) => {
      if (raf || e.buttons) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const a = pick(e.clientX, e.clientY);
        const tip = $('hoverTip');
        tip.classList.toggle('on', !!a);
        canvas.style.cursor = a ? 'pointer' : '';
        if (a) {
          tip.textContent = a.title;
          tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 12}px)`;
        }
      });
    });
  }
  if (AUFGABE) $('eyebrow').textContent = 'Biologie · Sexualerziehung · Aufgabenfassung';
  buildCycleUI();
  buildErectUI();
}


function renderNotes(s) {
  const host = $('phaseNotes');
  host.replaceChildren();
  const notes = AUFGABE ? s.aufgabeNotes : s.notes;
  for (const [tag, text] of notes || []) {
    const d = document.createElement('div');
    d.className = 'note ' + tag;
    const b = document.createElement('b');
    b.textContent = TAGS[tag] || tag;
    const t = document.createElement('span');
    t.textContent = text;
    d.append(b, t);
    host.appendChild(d);
  }
  host.scrollTop = 0;
}


function chip(id, fn) { $(id).addEventListener('click', fn); }
function setChip(id, on) {
  $(id).classList.toggle('on', on);
  $(id).setAttribute('aria-pressed', String(on));
}
function setCut(c) {
  state.cut = c;
  document.querySelectorAll('#cutSeg button').forEach((b) => {
    b.classList.toggle('on', b.dataset.cut === c);
    b.setAttribute('aria-pressed', String(b.dataset.cut === c));
  });
  applyVisibility();
  refreshOutline();
}
function setUmg(on) { state.umg = on; setChip('umg', on); applyVisibility(); }
function setBecken(on) { state.becken = on; setChip('becken', on); applyVisibility(); }
function setKoerper(on) { state.koerper = on; setChip('koerper', on); applyVisibility(); }
function setXray(on) { state.xray = on; setChip('xray', on); }
function setNatural(on) {
  state.natural = on;
  setChip('natural', on);
  for (const r of recs()) for (const o of r.meshes) o.material.color.copy(on ? o.userData.natural : o.userData.baseColor);
}
function refreshOutline() {
  const a = state.selected;
  outline.selectedObjects = a ? a.list.filter((o) => o.visible)
    : state.highlight.length < 4 ? state.highlight.flatMap((h) => h.list).filter((o) => o.visible) : [];
}

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickables(withBone = false) {
  return meshes.filter((o) => o.visible && o.userData.ann && (withBone || !o.userData.bone) && !(o.userData.shell && state.xrayAmt > 0.5));
}
function pick(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  ray.firstHitOnly = true;
  let hits = ray.intersectObjects(pickables(), false);
  if (!hits.length) hits = ray.intersectObjects(meshes.filter((o) => o.visible && o.userData.bone && o.userData.ann), false);
  return hits.length ? hits[0].object.userData.ann : null;
}

function select(id, fly = false) {
  const a = id ? annById(id) : null;
  state.selected = a;
  document.querySelectorAll('#partList button').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
  hotspots.forEach((h) => h.el.classList.toggle('active', h.a === a));
  const info = $('info');
  if (!a) {
    refreshOutline();
    info.classList.remove('open');
    info.setAttribute('aria-hidden', 'true');
    return;
  }
  // Struktur sichtbar machen (Schalter, Zyklustag, Schnitt)
  if (a.meshes?.some((p) => p.startsWith('U_Kreuz') || p.startsWith('U_Darm'))) setBecken(true);
  if (a.list.some((o) => o.userData.umg) && !state.umg) setUmg(true);
  if (state.hidden.size && a.list.some((o) => !o.visible)) { state.hidden.clear(); applyVisibility(); }
  if (a.day && femaleActive() && !state.cyclePlaying) { state.cycleManual = true; state.scene = 'zyklus'; setDay(a.day); }
  if (a.layer === 'inner' && state.cut === 'G') setCut(a.cut || 'F');
  if (!a.list.some((o) => o.userData.tags.includes(state.cut))) setCut('G');
  outline.visibleEdgeColor.set(a.color);
  refreshOutline();
  info.style.setProperty('--c', a.color);
  $('infoKicker').textContent = a.kicker;
  $('infoTitle').textContent = a.title;
  $('infoText').textContent = a.text;
  $('infoFacts').innerHTML = (a.facts || []).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  info.classList.add('open');
  info.setAttribute('aria-hidden', 'false');
  if (fly) focusOn(a);
}

// ------------------------------------------------------------------ Rundgang
const stepDur = (s) => s?.dur || STEP_SECONDS;
function goToStep(i, { instant = false, keepT = false } = {}) {
  state.tourIdx = ((i % TOUR.length) + TOUR.length) % TOUR.length;
  if (!keepT) state.tourT = 0;
  const s = TOUR[state.tourIdx];
  $('phaseNo').textContent = String(state.tourIdx + 1).padStart(2, '0');
  $('phaseStep').textContent = s.kicker;
  const h3 = $('phaseTitle');
  h3.textContent = s.title;
  h3.classList.remove('swap');
  void h3.offsetWidth;
  h3.classList.add('swap');
  $('phaseText').textContent = AUFGABE ? s.aufgabe : s.text;
  renderNotes(s);
  $('phaseLink').hidden = !s.link;
  if (s.link) $('phaseLink').textContent = s.link.label;
  state.hidden = new Set(s.hide || []);
  state.umg = !!s.umg; setChip('umg', state.umg);
  state.becken = !!s.becken; setChip('becken', state.becken);
  state.koerper = !!s.koerper; setChip('koerper', state.koerper);
  setXray(!!s.xray);
  setCut(s.cut || 'G');
  // weiblich: Zyklus
  state.scene = s.scene || 'zyklus';
  state.cycleManual = false;
  state.cyclePlaying = false;
  $('cyPlay').classList.remove('on');
  if (femaleActive()) { fx.reset?.(); setDay(s.cycle ? s.cycle[0] : 10); }
  // männlich: Erektion
  state.erectManual = false;
  state.erectPlaying = false;
  $('erPlay').classList.remove('on');
  if (maleActive()) setErect(s.erect ? s.erect[0] : 0);
  state.highlight = (s.highlight || []).map(annById).filter(Boolean);
  select(null);
  outline.visibleEdgeColor.set(state.highlight[0]?.color || '#ffb84d');
  refreshOutline();
  const p = viewToPose(s.view);
  if (instant) {
    state.flight = { fromPos: p.pos.clone().sub(p.target).multiplyScalar(2.0).add(p.target), fromTarget: p.target.clone(), toPos: p.pos, toTarget: p.target, t: 0, dur: 2.4 };
    controls.target.copy(p.target);
    camera.position.copy(state.flight.fromPos);
  } else flyTo(p.pos, p.target, 1.8);
}
function step(d) { goToStep(state.tourIdx + d); }
function togglePlay() {
  state.playing = !state.playing;
  $('play').classList.toggle('paused', !state.playing);
  $('play').setAttribute('aria-label', state.playing ? 'Pause' : 'Rundgang abspielen');
}

// ------------------------------------------------------------------ Erektion (männlich)
function buildErectUI() {
  $('erSlider').addEventListener('input', () => {
    state.erectManual = true;
    state.erectPlaying = false;
    $('erPlay').classList.remove('on');
    setErect(+$('erSlider').value / 100);
  });
  $('erPlay').addEventListener('click', () => {
    state.erectPlaying = !state.erectPlaying;
    state.erectManual = true;
    $('erPlay').classList.toggle('on', state.erectPlaying);
  });
}
function setErect(e) {
  state.erect = clamp(e, 0, 1);
  const slider = $('erSlider');
  if (document.activeElement !== slider) slider.value = String(Math.round(state.erect * 100));
  slider.style.setProperty('--p', state.erect * 100 + '%');
  $('erLabel').textContent = CM.ERECTION_LABELS.find(([lim]) => state.erect < lim)[1];
}
// zwei Morph-Targets (Halb, Steif): stückweise linear zwischen drei Stellungen
function erectInfluences(e) { return e < 0.5 ? [2 * e, 0] : [2 - 2 * e, 2 * e - 1]; }


// ------------------------------------------------------------------ Zyklus
// Tag läuft kontinuierlich (1 … 29); Werte > 29 werden in den nächsten Zyklus umgerechnet
const wrapDay = (d) => ((((d - 1) % 28) + 28) % 28) + 1;
function phaseOf(d) { return PHASES.find((p) => d >= p.from && d < p.to) || PHASES[0]; }

function buildCycleUI() {
  const bar = $('cyBar');
  const W = 28;
  for (const p of PHASES) {
    const seg = document.createElement('i');
    seg.style.left = ((p.from - 1) / W) * 100 + '%';
    seg.style.width = ((Math.min(p.to, 29) - p.from) / W) * 100 + '%';
    seg.style.background = p.color;
    seg.title = p.name;
    bar.appendChild(seg);
  }
  const fert = document.createElement('b');
  fert.className = 'fert';
  fert.style.left = ((FERTILE[0] - 1) / W) * 100 + '%';
  fert.style.width = ((FERTILE[1] - FERTILE[0]) / W) * 100 + '%';
  fert.title = 'fruchtbare Tage';
  bar.appendChild(fert);
  for (const t of [1, 7, 14, 21, 28]) $('cyTicks').insertAdjacentHTML('beforeend', `<span style="left:${((t - 0.5) / W) * 100}%">${t}</span>`);
  $('cySlider').addEventListener('input', () => {
    state.cycleManual = true;
    state.scene = 'zyklus';
    setDay(+$('cySlider').value);
  });
  $('cyPlay').addEventListener('click', () => {
    state.cyclePlaying = !state.cyclePlaying;
    state.cycleManual = true;
    state.scene = 'zyklus';
    $('cyPlay').classList.toggle('on', state.cyclePlaying);
    $('cyPlay').setAttribute('aria-label', state.cyclePlaying ? 'Zyklus anhalten' : 'Zyklus abspielen');
  });
}
function setDay(d) {
  state.dayRaw = d;
  state.day = wrapDay(d);
  const day = state.day;
  const slider = $('cySlider');
  if (document.activeElement !== slider) slider.value = String(day);
  slider.style.setProperty('--p', ((day - 1) / 28) * 100 + '%');
  $('cyDay').textContent = 'Tag ' + Math.floor(day);
  const ph = phaseOf(day);
  $('cyPhase').textContent = ph.name;
  $('cyPhase').style.color = ph.color;
  $('cyFert').classList.toggle('on', day >= FERTILE[0] && day < FERTILE[1]);
}

// Zustände der Organe aus dem Zyklustag (Modellannahmen, siehe docs/PROTOKOLL.md)
function cycleState(d, sc) {
  const preg = sc === 'befruchtung' || sc === 'einnistung';
  const fol = d < 14 ? lerp(0.22, 1, smooth(1, 13.6, d)) : d < 14.35 ? lerp(1, 0, (d - 14) / 0.35) : 0;
  let cl = d < 14.2 ? 0 : lerp(0, 1, smooth(14.2, 19, d));
  let clFade = 0;
  if (!preg && d > 24.5) { cl = lerp(1, 0.42, smooth(24.5, 28.9, d)); clFade = smooth(24.5, 28.9, d); }
  let endo;
  if (d < 5) endo = lerp(0.85, 0.04, smooth(1, 5, d));
  else if (d < 14) endo = lerp(0.04, 0.55, smooth(5, 14, d));
  else endo = lerp(0.55, 1, smooth(14, 22, d));
  if (preg) endo = Math.max(endo, lerp(0.55, 1, smooth(14, 20, d)));
  const bleeding = !preg && d < 5.6 ? 1 - smooth(4.6, 5.6, d) : 0;
  return { fol, cl, clFade, endo, bleeding };
}


// ------------------------------------------------------------------ Eizelle, Spermien, Blut (Sprites)
const fx = {};
function cellTexture(kind) {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const glow = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  glow.addColorStop(0, 'rgba(255,240,200,.55)');
  glow.addColorStop(0.55, 'rgba(255,220,150,.18)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  x.fillStyle = glow;
  x.fillRect(0, 0, S, S);
  const circle = (cx, cy, r, fill, stroke, lw = 2) => {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.lineWidth = lw; x.strokeStyle = stroke; x.stroke(); }
  };
  const m = S / 2;
  if (kind === 'ei' || kind === 'zygote') {
    circle(m, m, 36, null, 'rgba(90,40,10,.85)', 3);            // Kontur, damit sie sich vom Follikel abhebt
    circle(m, m, 33, null, 'rgba(255,255,255,.95)', 5);         // Hülle
    circle(m, m, 28, '#ffc56b');
    if (kind === 'ei') circle(m, m, 9, '#9b4a12');
    else { circle(m - 9, m, 8, '#9b4a12'); circle(m + 9, m, 8, '#2f6fb0'); }
  } else {
    const n = { z2: 2, z4: 4, z8: 8, morula: 16 }[kind];
    circle(m, m, 34, null, 'rgba(255,255,255,.8)', 4);
    if (kind === 'blasto') {
      circle(m, m, 30, '#ffe9b3');
      circle(m + 4, m + 2, 21, '#fff8e6');
      circle(m - 15, m - 6, 10, '#f2c36b');
    } else {
      const r = n === 2 ? 14 : n === 4 ? 12 : n === 8 ? 9.5 : 7;
      const pts = n === 2 ? [[-13, 0], [13, 0]] : n === 4 ? [[-12, -12], [12, -12], [-12, 12], [12, 12]]
        : Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + (i % 2) * 0.3; const rr = n === 8 ? 16 : i % 2 ? 20 : 11; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
      for (const [px, py] of pts) circle(m + px, m + py, r, '#ffe3a1', 'rgba(200,140,60,.7)', 1.5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function spermTexture() {
  const S = 96, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S * 0.72, S / 2, 0, S * 0.72, S / 2, 14);
  g.addColorStop(0, 'rgba(220,240,255,1)'); g.addColorStop(1, 'rgba(160,210,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.fillStyle = '#d8eeff';
  x.beginPath(); x.ellipse(S * 0.72, S / 2, 8, 5.5, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(200,230,255,.85)'; x.lineWidth = 2.2;
  x.beginPath(); x.moveTo(S * 0.64, S / 2);
  for (let i = 0; i <= 20; i++) x.lineTo(S * 0.64 - i * 2.6, S / 2 + Math.sin(i * 0.9) * 3.5 * (i / 20));
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pathCurve(meta, name) {
  const pts = meta.paths[name].map((p) => new THREE.Vector3().fromArray(p));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 600;
  return curve;
}

function buildFx(rec) {
  const group = new THREE.Group();
  rec.group.add(group);
  fx.egg = pathCurve(rec.meta, 'ei');
  fx.sperm = pathCurve(rec.meta, 'spermien');
  fx.blood = pathCurve(rec.meta, 'blut');
  fx.marks = rec.meta.marks.ei;
  fx.tex = Object.fromEntries(['ei', 'zygote', 'z2', 'z4', 'z8', 'morula', 'blasto'].map((k) => [k, cellTexture(k)]));
  fx.eggSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.tex.ei, transparent: true, depthWrite: false, depthTest: true }));
  fx.eggSprite.scale.setScalar(0.62);
  fx.eggSprite.renderOrder = 30;
  group.add(fx.eggSprite);
  // Lichthof, damit die Eizelle auch klein sichtbar ist
  fx.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture('rgba(255,230,160,1)', 'rgba(255,230,160,0)', 128), transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, opacity: 0.6 }));
  fx.halo.scale.setScalar(1.4);
  fx.halo.renderOrder = 29;
  group.add(fx.halo);
  const sTex = spermTexture();
  fx.sperms = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, transparent: true, depthWrite: false, depthTest: true, color: 0xcfeaff }));
    s.scale.setScalar(0.55);
    s.renderOrder = 31;
    s.visible = false;
    group.add(s);
    const reach = i < 6 ? 1 : 0.15 + Math.random() * 0.75;   // nur wenige kommen bis zum Eileiter
    fx.sperms.push({ s, delay: Math.random() * 0.35, speed: 0.85 + Math.random() * 0.3, reach, wob: Math.random() * 6.28 });
  }
  const bTex = dotTexture('rgba(200,30,50,1)', 'rgba(200,30,50,0)', 64);
  fx.drops = [];
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, transparent: true, depthWrite: false, depthTest: true, opacity: 0.9 }));
    s.scale.setScalar(0.45 + Math.random() * 0.25);
    s.renderOrder = 28;
    s.visible = false;
    group.add(s);
    fx.drops.push({ s, off: i / 22, jit: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.35) });
  }
  // Beschriftung, die der Eizelle folgt
  fx.tag = document.createElement('div');
  fx.tag.className = 'eggtag gone';
  fx.tag.innerHTML = '<span></span>';
  $('hotspots').appendChild(fx.tag);
  fx.flash = 0;
  fx.reset = () => { fx.flash = 0; fx.fertilized = false; };
  fx.reset();
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3();
const M = () => fx.marks;
// Position der Eizelle auf dem Weg (0 = Follikel, 1 = Einnistungsort) und Darstellung
function eggState(d, sc, stationK) {
  const mk = M();
  if (sc === 'zyklus') {
    if (d < 13.6) return { u: 0, vis: d > 6, tex: 'ei', fade: 1, label: 'ei' };
    if (d < 14.35) return { u: lerp(0, mk.trichter, smooth(13.6, 14.35, d)), vis: true, tex: 'ei', fade: 1, label: 'ei' };
    if (d < 15) return { u: lerp(mk.trichter, mk.befruchtung, smooth(14.35, 15, d)), vis: true, tex: 'ei', fade: 1, label: 'ei' };
    if (d < 16.6) return { u: lerp(mk.befruchtung, mk.ampulleEnde, smooth(15, 16.6, d)), vis: true, tex: 'ei', fade: 1 - smooth(15.6, 16.6, d), label: 'ei' };
    return { vis: false };
  }
  if (sc === 'befruchtung') {
    const done = stationK > 0.72;
    return { u: mk.befruchtung, vis: true, tex: done ? 'zygote' : 'ei', fade: 1, label: done ? 'zygote' : 'ei' };
  }
  // Einnistung: Teilungen auf dem Weg, Ankunft in der Gebärmutter, Einnistung
  const u = d < 19.2 ? lerp(mk.befruchtung, mk.gebaermutter, smooth(15.2, 19.2, d))
    : d < 20.2 ? lerp(mk.gebaermutter, mk.hoehle, smooth(19.2, 20.2, d)) : lerp(mk.hoehle, 1, smooth(20.2, 21.2, d));
  const tex = d < 15.6 ? 'zygote' : d < 16.4 ? 'z2' : d < 17.1 ? 'z4' : d < 17.8 ? 'z8' : d < 19 ? 'morula' : 'blasto';
  return { u, vis: true, tex, fade: 1, label: d > 20.9 ? 'eingenistet' : 'keim' };
}
const EGG_LABEL = AUFGABE
  ? { ei: 'stark vergrößert', zygote: 'stark vergrößert', keim: 'stark vergrößert', eingenistet: 'stark vergrößert' }
  : { ei: 'Eizelle (stark vergrößert)', zygote: 'befruchtete Eizelle', keim: 'Keim (stark vergrößert)', eingenistet: 'Keim nistet sich ein' };


function updateFx(dt, time, cs) {
  if (!fx.egg) return;
  const d = state.day, sc = state.scene;
  const s = TOUR[state.tourIdx];
  const stationK = state.cycleManual ? 1 : clamp(state.tourT / stepDur(s), 0, 1);
  // Eizelle
  const es = eggState(d, sc, stationK);
  const show = es.vis;
  fx.eggSprite.visible = fx.halo.visible = show;
  if (show) {
    fx.egg.getPointAt(clamp(es.u, 0, 1), _v);
    if (es.u === 0) _v.z -= 0.12;  // im Follikel leicht vor die Schnittfläche
    fx.eggSprite.position.copy(_v);
    fx.halo.position.copy(_v);
    fx.eggSprite.material.map = fx.tex[es.tex];
    fx.eggSprite.material.opacity = es.fade;
    fx.halo.material.opacity = 0.5 * es.fade + 0.6 * fx.flash;
    const zoomK = clamp(currentDist() / 26, 0.55, 1.6);
    fx.eggSprite.scale.setScalar(0.7 * zoomK);
    fx.halo.scale.setScalar((1.2 + 1.6 * fx.flash) * zoomK);
  }
  // Befruchtung: Spermien schwimmen von der Scheide bis zum Eileiter
  const swim = sc === 'befruchtung';
  if (swim && !fx.fertilized && stationK > 0.72) { fx.fertilized = true; fx.flash = 1; }
  fx.flash = Math.max(0, fx.flash - dt * 0.8);
  const camRight = _q.set(1, 0, 0).applyQuaternion(camera.quaternion);
  for (const p of fx.sperms) {
    if (!swim) { p.s.visible = false; continue; }
    const k = clamp((stationK - p.delay) / (0.72 - p.delay * 0.6) * p.speed, 0, 1);
    const u = Math.min(k, p.reach);
    const alive = k < p.reach + 0.05 && stationK > p.delay && !(fx.fertilized && p.reach >= 1 && p !== fx.sperms[0]);
    p.s.visible = alive || (p.reach >= 1 && k >= 1 && !fx.fertilized);
    if (!p.s.visible) continue;
    fx.sperm.getPointAt(u, _v);
    fx.sperm.getTangentAt(Math.min(u, 0.999), _w);
    const wob = Math.sin(time * 9 + p.wob) * 0.09;
    p.s.position.copy(_v).addScaledVector(camRight, wob);
    // Kopf zeigt in Schwimmrichtung (Bildschirm-Projektion der Tangente)
    const a = _v.clone().project(camera), b = _v.clone().add(_w).project(camera);
    p.s.material.rotation = Math.atan2((b.y - a.y) / camera.aspect, b.x - a.x) * 1;
    p.s.material.opacity = k > p.reach ? clamp(1 - (k - p.reach) / 0.05, 0, 1) : 1;
    p.s.scale.setScalar(0.95 * clamp(currentDist() / 26, 0.6, 1.5));
  }
  // Menstruationsblut
  const bl = cs.bleeding;
  for (const p of fx.drops) {
    if (bl <= 0.01 || sc !== 'zyklus') { p.s.visible = false; continue; }
    const u = (time * 0.07 + p.off) % 1;
    fx.blood.getPointAt(u, _v);
    p.s.position.copy(_v).add(p.jit);
    p.s.visible = true;
    p.s.material.opacity = bl * Math.min(1, u * 10, (1 - u) * 6);
  }
  // Beschriftung an der Eizelle
  // Beschriftung nur, wenn die Eizelle nicht von einem Organ verdeckt ist
  if (show && frame % 5 === 0) {
    _w.copy(fx.eggSprite.position).sub(camera.position);
    const dist = _w.length();
    ray.set(camera.position, _w.normalize());
    ray.firstHitOnly = true;
    ray.far = dist - 0.25;
    fx.occluded = ray.intersectObjects(meshes.filter((o) => o.visible && !o.userData.bone && !(o.userData.shell && state.xrayAmt > 0.5)), false).length > 0;
    ray.far = Infinity;
  }
  const tagOn = show && es.fade > 0.3 && !fx.occluded;
  _v.copy(fx.eggSprite.position).project(camera);
  const gone = !tagOn || _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
  fx.tag.classList.toggle('gone', gone);
  if (!gone) {
    fx.tag.firstChild.textContent = EGG_LABEL[es.label];
    fx.tag.style.transform = `translate(${((_v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-_v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`;
  }
}


// ------------------------------------------------------------------ Figur-Symbol (zeigt, aus welcher Richtung man schaut)
const fig = (() => {
  const cv = $('figure');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setSize(cv.clientWidth || 84, cv.clientHeight || 112, false);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x3a4660, 2.2));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4);
  dl.position.set(-2, 3, -3);
  sc.add(dl);
  const mat = new THREE.MeshStandardMaterial({ color: '#efe3d6', roughness: 0.75 });
  const add = (geo, x, y, z, rz = 0, sx = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    m.scale.x = sx;
    sc.add(m);
    return m;
  };
  add(new THREE.SphereGeometry(0.11, 24, 16), 0, 1.6, 0);                         // Kopf
  add(new THREE.SphereGeometry(0.03, 12, 8), 0, 1.6, -0.11);                      // Nase = vorn
  add(new THREE.CapsuleGeometry(0.045, 0.06, 4, 12), 0, 1.45, 0);                 // Hals
  add(new THREE.CapsuleGeometry(0.15, 0.36, 8, 20), 0, 1.2, 0, 0, 1.05);          // Rumpf
  add(new THREE.CapsuleGeometry(0.16, 0.06, 8, 20), 0, 0.92, 0, 0, 1.15);         // Becken
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.065, 0.66, 6, 14), s * 0.1, 0.46, 0, s * 0.03);   // Beine
    add(new THREE.CapsuleGeometry(0.045, 0.5, 6, 12), s * 0.235, 1.15, 0, s * 0.12);  // Arme
    const f = add(new THREE.BoxGeometry(0.08, 0.05, 0.2), s * 0.11, 0.03, -0.05);    // Füße zeigen nach vorn
    f.geometry.translate(0, 0, 0);
  }
  // gezeigter Ausschnitt (Bauchnabel bis Mitte Oberschenkel)
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.5, 0.44, 0.36)),
    new THREE.LineBasicMaterial({ color: '#f39a2e' }));
  box.position.set(0, 0.86, 0);
  sc.add(box);
  const cam = new THREE.PerspectiveCamera(28, (cv.clientWidth || 84) / (cv.clientHeight || 112), 0.1, 20);
  return { r, sc, cam, cv };
})();
const _fd = new THREE.Vector3();
let figText = '';
function updateFigure() {
  _fd.copy(camera.position).sub(controls.target).normalize();
  fig.cam.up.copy(camera.up);
  fig.cam.position.set(0, 0.9, 0).addScaledVector(_fd, 4.4);
  fig.cam.lookAt(0, 0.9, 0);
  fig.r.render(fig.sc, fig.cam);
  const parts = [];
  if (_fd.y > 0.55) parts.push('oben');
  else if (_fd.y < -0.55) parts.push('unten');
  if (_fd.z < -0.38) parts.push('vorn');
  else if (_fd.z > 0.38) parts.push('hinten');
  if (_fd.x < -0.38) parts.push('links');
  else if (_fd.x > 0.38) parts.push('rechts');
  const t = 'Blick von ' + (parts.join('-') || 'vorn');
  if (t !== figText) { figText = t; $('figLabel').textContent = t; }
}

// ------------------------------------------------------------------ Zoom
const currentDist = () => camera.position.distanceTo(controls.target);
const sliderToDist = (v) => controls.minDistance * Math.pow(controls.maxDistance / controls.minDistance, 1 - v / 1000);
const distToSlider = (d) => 1000 * (1 - Math.log(d / controls.minDistance) / Math.log(controls.maxDistance / controls.minDistance));


// ------------------------------------------------------------------ Spermien im männlichen Modell
const mfx = {};
function buildSpermFx(rec) {
  const group = new THREE.Group();
  rec.group.add(group);
  mfx.paths = { schlaff: pathCurve(rec.meta, 'spermien'), steif: pathCurve(rec.meta, 'spermien_steif') };
  mfx.marks = { schlaff: rec.meta.marks.spermien, steif: rec.meta.marks.spermien_steif };
  const tex = spermTexture();
  mfx.sprites = [];
  for (let i = 0; i < 36; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: true, color: 0xcfeaff }));
    s.renderOrder = 31;
    s.visible = false;
    group.add(s);
    mfx.sprites.push({ s, off: i / 36 + Math.random() * 0.02, wob: Math.random() * 6.28 });
  }
  mfx.tag = document.createElement('div');
  mfx.tag.className = 'eggtag gone';
  mfx.tag.innerHTML = '<span></span>';
  mfx.tag.firstChild.textContent = AUFGABE ? 'stark vergrößert' : 'Spermien (stark vergrößert)';
  $('hotspots').appendChild(mfx.tag);
}
const markU = (mk, name) => (name === 'start' ? 0 : name === 'ende' ? 1 : mk[name]);
function updateSpermFx(time) {
  const s = TOUR[state.tourIdx];
  const on = maleActive() && s?.sperm;
  const pose = state.erect > 0.6 ? 'steif' : 'schlaff';
  const camRight = _q.set(1, 0, 0).applyQuaternion(camera.quaternion);
  for (const p of mfx.sprites || []) {
    if (!on) { p.s.visible = false; continue; }
    const [a, b, speed] = s.sperm;
    const mk = mfx.marks[pose];
    const ua = markU(mk, a), ub = markU(mk, b);
    const k = (time * speed / Math.max(0.05, ub - ua) * 0.25 + p.off) % 1;
    const u = clamp(ua + (ub - ua) * k, 0, 0.999);
    const curve = mfx.paths[pose];
    curve.getPointAt(u, _v);
    curve.getTangentAt(u, _w);
    p.s.position.copy(_v).addScaledVector(camRight, Math.sin(time * 9 + p.wob) * 0.05);
    const pa = _v.clone().project(camera), pb = _v.clone().add(_w).project(camera);
    p.s.material.rotation = Math.atan2((pb.y - pa.y) / camera.aspect, pb.x - pa.x);
    p.s.material.opacity = Math.min(1, k * 8, (1 - k) * 8);
    p.s.scale.setScalar(0.55 * clamp(currentDist() / 26, 0.5, 1.5));
    p.s.visible = true;
  }
  if (!mfx.tag) return;
  // Beschriftung fest in der Mitte des Wegabschnitts (springt nicht mit einzelnen Spermien mit)
  let gone = !on;
  if (on) {
    const mk = mfx.marks[pose];
    const um = (markU(mk, s.sperm[0]) + markU(mk, s.sperm[1])) / 2;
    mfx.paths[pose].getPointAt(clamp(um, 0, 0.999), _v);
    _v.applyMatrix4(MODELS.m.rec.group.matrixWorld).project(camera);
    gone = _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
    if (!gone) mfx.tag.style.transform = `translate(${((_v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-_v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`;
  }
  mfx.tag.classList.toggle('gone', gone);
}

// ------------------------------------------------------------------ Schleife
const timer = new THREE.Timer();
timer.connect?.(document);
let frame = 0;
const _hsl = {};
const SCHLEIM = new THREE.Color('#b3203f'), BLUT = new THREE.Color('#7a0f24');

function tick() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  const time = timer.getElapsed();
  frame++;

  if (state.model && TOUR.length) {
    const s = TOUR[state.tourIdx];
    const dur = stepDur(s);
    const manual = state.cycleManual || state.erectManual;
    if (state.playing) {
      state.tourT += dt;
      if (state.tourT >= dur) goToStep(state.tourIdx + 1);
    } else if (!manual && state.tourT < dur) state.tourT = Math.min(dur, state.tourT + dt);  // Station läuft auch ohne Rundgang ab
    const prog = (state.tourIdx + Math.min(1, state.tourT / dur)) / TOUR.length;
    const scrub = $('scrub');
    if (document.activeElement !== scrub) scrub.value = String(Math.round(prog * TOUR.length * 1000));
    scrub.style.setProperty('--p', (prog * 100).toFixed(2) + '%');
    $('phaseTrack').querySelectorAll('b').forEach((b, i) => {
      const p = i < state.tourIdx ? 100 : i > state.tourIdx ? 0 : (state.tourT / dur) * 100;
      b.style.width = Math.min(100, p) + '%';
    });

    // weiblich: Zyklustag → Organe
    const wr = MODELS.w.rec;
    let cs = null;
    if (wr && femaleActive()) {
      if (state.cyclePlaying) setDay(state.day + dt * 1.1 >= 29 ? 1 : state.day + dt * 1.1);
      else if (!state.cycleManual && s.cycle) {
        const k = clamp(state.tourT / (dur * 0.85), 0, 1);
        setDay(lerp(s.cycle[0], s.cycle[1], s.cycle[0] === s.cycle[1] ? 0 : easeInOut(k)));
      }
    }
    if (wr) {
      cs = cycleState(femaleActive() ? state.day : 10, femaleActive() ? state.scene : 'zyklus');
      for (const o of wr.folNodes) o.scale.setScalar(Math.max(0.001, cs.fol));
      for (const o of wr.clNodes) {
        o.scale.setScalar(Math.max(0.001, cs.cl));
        if (!state.natural) o.material.color.copy(o.userData.baseColor).lerp(CL_FADE, cs.clFade * 0.85);
      }
      for (const o of wr.endoNodes) {
        o.morphTargetInfluences[0] = cs.endo;
        if (!state.natural && !o.userData.cap) o.material.color.copy(SCHLEIM).lerp(BLUT, cs.bleeding * 0.8);
      }
    }
    // männlich: Erektion → Morph-Targets und Farbe der Schwellkörper
    const mr = MODELS.m.rec;
    if (mr) {
      if (maleActive()) {
        if (state.erectPlaying) {
          let e = state.erect + state.erectDir * dt * 0.35;
          if (e >= 1) { e = 1; state.erectDir = -1; }
          if (e <= 0) { e = 0; state.erectDir = 1; }
          setErect(e);
        } else if (!state.erectManual && s.erect) {
          const k = clamp(state.tourT / (dur * 0.8), 0, 1);
          setErect(lerp(s.erect[0], s.erect[1], s.erect[0] === s.erect[1] ? 0 : easeInOut(k)));
        }
      }
      const e = state.model === 'v' ? 0 : state.erect;
      const [i1, i2] = erectInfluences(e);
      for (const o of mr.erectNodes) { o.morphTargetInfluences[0] = i1; o.morphTargetInfluences[1] = i2; }
      if (!state.natural) for (const o of mr.meshes) if (o.userData.erectile) o.material.color.copy(o.userData.baseColor).lerp(ERECT_TINT, e * 0.35);
    }
    if (frame % 3 === 0) applyVisibility();

    // Röntgen und Hervorhebung
    state.xrayAmt = damp(state.xrayAmt, state.xray ? 1 : 0, 6, dt);
    const op = 1 - 0.82 * state.xrayAmt;
    const pulseT = 0.5 + 0.5 * Math.sin(time * 3.2);
    for (const o of meshes) {
      const u = o.userData, m = o.material;
      if (u.shell) {
        const tr = op < 0.995;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.opacity = op;
        m.depthWrite = !tr;
        o.renderOrder = tr ? 10 : 0;
      } else if (u.bone) m.opacity = 0.3 - 0.16 * state.xrayAmt;
      const hl = u.ann && (state.highlight.includes(u.ann) || state.highlight.some((a) => a.id === u.ann.parent));
      if (hl) m.emissive.copy(m.color).multiplyScalar((0.05 + 0.12 * pulseT) * (1.2 - m.color.getHSL(_hsl).l));
      else m.emissive.setRGB(0, 0, 0);
    }
    for (const a of state.highlight) for (const o of a.list) if (o.userData.shell && state.xrayAmt > 0.01) o.material.opacity = Math.max(o.material.opacity, 0.5);
    if (wr) {
      if (femaleActive()) updateFx(dt, time, cs);
      else hideFx();
    }
    if (mr) updateSpermFx(time);
  }

  // Kameraflug
  if (state.flight) {
    const f = state.flight;
    f.t += dt / f.dur;
    const k = easeInOut(Math.min(f.t, 1));
    camera.position.lerpVectors(f.fromPos, f.toPos, k);
    controls.target.lerpVectors(f.fromTarget, f.toTarget, k);
    if (f.t >= 1) state.flight = null;
  } else if (state.zoomGoal) {
    const d = currentDist();
    const nd = damp(d, state.zoomGoal, 8, dt);
    camera.position.sub(controls.target).setLength(nd).add(controls.target);
    if (Math.abs(nd - state.zoomGoal) < 0.01) state.zoomGoal = null;
  }
  controls.update();

  if (state.model) {
    updateHotspots();
    state.bodyAmt = damp(state.bodyAmt, state.koerper ? 1 : 0, 5, dt);
    for (const o of bodyNodes) o.material.uniforms.uOpacity.value = state.bodyAmt;
    if (frame % 2 === 0) updateFigure();
    const dist = currentDist();
    if (!state.sliderActive) $('zoomSlider').value = String(Math.round(distToSlider(dist)));
    const worldPerPx = (2 * dist * Math.tan((camera.fov * DEG) / 2)) / innerHeight;
    const cmPx = 1 / worldPerPx;
    const len = [0.5, 1, 2, 5, 10, 20].find((l) => l * cmPx >= 60) || 20;
    $('scaleBar').style.width = (len * cmPx).toFixed(0) + 'px';
    $('scaleLabel').textContent = (len < 1 ? '5 mm' : len + ' cm');
  }

  composer.render();
  requestAnimationFrame(tick);
}

function hideFx() {
  if (!fx.eggSprite) return;
  fx.eggSprite.visible = fx.halo.visible = false;
  for (const p of fx.sperms) p.s.visible = false;
  for (const p of fx.drops) p.s.visible = false;
  fx.tag.classList.add('gone');
}

// Ankerpunkt einer Beschriftung (bei beweglichen Teilen des Penis zwischen den Stellungen überblendet)
const _a0 = new THREE.Vector3(), _a1 = new THREE.Vector3();
function anchorPos(an, out) {
  const meta = an.rec.meta;
  out.fromArray(meta.anchors[an.name]);
  const half = meta.marks?.ankerHalb?.[an.name], stiff = meta.marks?.ankerSteif?.[an.name];
  if (an.rec.key === 'm' && half && stiff && state.model === 'm') {
    const e = state.erect;
    if (e < 0.5) out.lerp(_a0.fromArray(half), 2 * e);
    else out.copy(_a0.fromArray(half)).lerp(_a1.fromArray(stiff), 2 * e - 1);
  }
  return out.add(an.rec.group.position);
}

function updateHotspots() {
  const doOcc = frame % 6 === 0;
  const pickSet = doOcc ? pickables() : null;
  const s = TOUR[state.tourIdx];
  for (const h of hotspots) {
    const a = h.a;
    anchorPos(h.an, h.pos);
    let gone = !a.list.some((o) => o.visible && o.userData.rec === h.an.rec) || (h.scaled && h.scaled.scale.x < 0.12);
    if (a.parent && !(state.selected === a || state.selected?.id === a.parent || state.highlight.includes(a))) gone = true;
    if (s?.hideHotspots && state.selected !== a) gone = true;
    // Während einer Station nur die besprochenen Strukturen markieren
    if (state.highlight.length && !state.highlight.includes(a) && state.selected !== a) gone = true;
    // Übersichts-Stationen: nur ausgewählte Beschriftungen, solange nichts angeklickt ist
    if (!state.highlight.length && s?.show && !s.show.includes(a.id) && state.selected !== a) gone = true;
    _v.copy(h.pos).project(camera);
    if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) gone = true;
    h.el.classList.toggle('gone', gone);
    if (gone) continue;
    if (doOcc) {
      _w.copy(h.pos).sub(camera.position);
      const dist = _w.length();
      ray.set(camera.position, _w.normalize());
      ray.firstHitOnly = true;
      ray.far = dist - 0.3;
      const hits = ray.intersectObjects(pickSet, false);
      ray.far = Infinity;
      h.occluded = hits.length > 0 && hits[0].object.userData.ann !== a && !a.list.includes(hits[0].object);
      h.el.classList.toggle('occluded', h.occluded);
    }
    const x = (_v.x * 0.5 + 0.5) * innerWidth, y = (-_v.y * 0.5 + 0.5) * innerHeight;
    h.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  gtao?.setSize(innerWidth, innerHeight);
  computeHome();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ------------------------------------------------------------------ Start
computeHome();
buildStaticUI();
const startKey = { m: 'm', v: 'v' }[new URLSearchParams(location.search).get('m')] || 'w';
setModel(startKey).then(() => console.info(`Modell bereit nach ${Math.round(performance.now())} ms`));
requestAnimationFrame(tick);
// Für Tests in der Browser-Konsole
window.__modell = { state, goToStep, setDay, setErect, setCut, select, setModel, get meshes() { return meshes; } };

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
