// Clear Cargo — Hero 3D scene
// A stylised shipping container with a slowly orbiting "customs seal" ring.
// Cursor parallax only (no drag controls, so the hero never traps page scroll).

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/environments/RoomEnvironment.js";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

export function initHero() {
  const wrap = document.querySelector(".hero-canvas-wrap");
  const canvas = document.getElementById("hero-canvas");
  if (!wrap || !canvas) return;

  if (!hasWebGL()) {
    document.body.classList.add("no-webgl");
    return;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const INK = 0x1a3a63;
  const INK_DARK = 0x0b2545;
  const BRASS = 0xf28c28;
  const BRASS_LIGHT = 0xf5a04f;
  const STAMP = 0x6b7abc;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.045).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.35, 7.2);

  // ---- Rig (everything that parallaxes together) ----
  const rig = new THREE.Group();
  scene.add(rig);

  // Main container body
  const bodyMat = new THREE.MeshStandardMaterial({ color: INK, metalness: 0.55, roughness: 0.42 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.1), bodyMat);
  rig.add(body);

  // Corrugation ridges (thin strips along the long face)
  const ridgeMat = new THREE.MeshStandardMaterial({ color: INK_DARK, metalness: 0.5, roughness: 0.5 });
  const ridgeCount = 11;
  for (let i = 0; i < ridgeCount; i++) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.02, 1.12), ridgeMat);
    ridge.position.x = -1.25 + (i / (ridgeCount - 1)) * 2.5;
    ridge.position.z = 0;
    rig.add(ridge);
  }

  // Brass accent stripe (the "cleared" marking band)
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.62, 0.14, 1.13),
    new THREE.MeshStandardMaterial({ color: BRASS, metalness: 0.75, roughness: 0.3, emissive: BRASS, emissiveIntensity: 0.12 })
  );
  stripe.position.y = -0.15;
  rig.add(stripe);

  // Door seams
  const seamMat = new THREE.MeshStandardMaterial({ color: INK_DARK, metalness: 0.6, roughness: 0.4 });
  const seamL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.07, 1.14), seamMat);
  seamL.position.x = 1.3;
  rig.add(seamL);

  // Small stacked crate for silhouette interest
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x18283b, metalness: 0.3, roughness: 0.65 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.6, 0.62), crateMat);
  crate.position.set(-1.55, 0.78, 0.15);
  crate.rotation.y = 0.35;
  rig.add(crate);

  const crateStrapMat = new THREE.MeshStandardMaterial({ color: BRASS_LIGHT, metalness: 0.7, roughness: 0.35 });
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.66), crateStrapMat);
  strap.position.copy(crate.position);
  strap.rotation.y = crate.rotation.y;
  rig.add(strap);

  // Orbiting "customs seal" ring — the brand's cleared/approved motif
  const seal = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.025, 16, 80),
    new THREE.MeshStandardMaterial({ color: BRASS_LIGHT, metalness: 0.85, roughness: 0.2, emissive: BRASS, emissiveIntensity: 0.35 })
  );
  ring.rotation.x = Math.PI / 2.3;
  seal.add(ring);
  const sealDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 24, 24),
    new THREE.MeshStandardMaterial({ color: STAMP, metalness: 0.4, roughness: 0.35, emissive: STAMP, emissiveIntensity: 0.4 })
  );
  seal.add(sealDot);
  rig.add(seal);

  // ---- Lights ----
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(3.2, 4, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd0ff, 0.5);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // ---- Resize (sized to its container, not the window) ----
  function resize() {
    const w = wrap.clientWidth || 1;
    const h = wrap.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);
  resize();

  // ---- Cursor parallax ----
  const pointer = { x: 0, y: 0 };
  if (!reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });
  }

  // ---- Loop ----
  const { damp } = THREE.MathUtils;
  let last = 0;

  function tick(time) {
    const dt = Math.min((time - last) / 1000, 0.1);
    last = time;

    if (!reduceMotion) {
      rig.rotation.y = damp(rig.rotation.y, 0.35 + pointer.x * 0.35, 4, dt);
      rig.rotation.x = damp(rig.rotation.x, -pointer.y * 0.18, 4, dt);
      body.rotation.y += dt * 0.05;
      ridgeCountIdle(dt);
      seal.rotation.z += dt * 0.35;
      seal.rotation.y += dt * 0.12;
    } else {
      rig.rotation.y = 0.35;
    }

    renderer.render(scene, camera);
  }

  function ridgeCountIdle() {
    // placeholder for subtle future motion hooks; kept cheap on purpose
  }

  renderer.setAnimationLoop(tick);

  // Pause rendering when the hero scrolls off-screen (perf)
  const io = new IntersectionObserver(
    ([entry]) => {
      renderer.setAnimationLoop(entry.isIntersecting ? tick : null);
    },
    { threshold: 0.01 }
  );
  io.observe(canvas);
}
