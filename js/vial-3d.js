import * as THREE from "three";

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x14120e);

  const panels = [
    { pos: [7, 5, 6], size: [6, 12], color: 0xfff3d8, rotY: -Math.PI * 0.36 },
    { pos: [-7, 3, 5], size: [5, 11], color: 0xe6c78d, rotY: Math.PI * 0.36 },
    { pos: [0, 8, -5], size: [12, 4], color: 0xf7e3b7, rotY: 0 },
    { pos: [0, -6, 4], size: [10, 4], color: 0x6f2d28, rotY: 0 },
    { pos: [4, -1, -7], size: [4, 10], color: 0xd4b276, rotY: Math.PI * 0.85 },
  ];
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
    );
    m.position.set(p.pos[0], p.pos[1], p.pos[2]);
    m.rotation.y = p.rotY;
    envScene.add(m);
  }
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

function createBokehTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, "rgba(255, 248, 226, 1)");
  g.addColorStop(0.26, "rgba(234, 210, 159, 0.78)");
  g.addColorStop(0.62, "rgba(201, 166, 107, 0.22)");
  g.addColorStop(1, "rgba(201, 166, 107, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlutedGlassGeo(radius, height, flutes = 24) {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.99, height, flutes * 4, 24, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.35 && Math.abs(y) < height * 0.485) {
      const ang = Math.atan2(z, x);
      const fluteWave = Math.sin(ang * flutes);
      const verticalFade = Math.sin(((y + height * 0.485) / (height * 0.97)) * Math.PI);
      const nr = r + fluteWave * radius * 0.044 * Math.pow(Math.max(0, verticalFade), 0.25);
      pos.setX(i, Math.cos(ang) * nr);
      pos.setZ(i, Math.sin(ang) * nr);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function drawLabelCanvas(canvas, fragranceName, houseName, sizeLabel) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#f5efe2");
  grad.addColorStop(0.5, "#efe6d4");
  grad.addColorStop(1, "#e5d8c0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle cotton paper grain
  const rnd = mulberry32(4207);
  ctx.fillStyle = "rgba(130, 114, 88, 0.06)";
  for (let i = 0; i < 420; i++) {
    ctx.fillRect(rnd() * W, rnd() * H, 2, 1);
  }

  // Fine champagne brass border bands
  ctx.fillStyle = "#b59153";
  ctx.fillRect(0, 22, W, 4);
  ctx.fillRect(0, H - 26, W, 4);

  // Print on both front (u=0.5) and back (u=0.0/1.0) so 360 spins stay editorial
  const safeFrag = (fragranceName || "Luxury Decants").slice(0, 24);
  const safeHouse = (houseName || "YOGYAKARTA").toUpperCase().slice(0, 22);

  const drawFace = (cx, isBack) => {
    ctx.textAlign = "center";
    ctx.fillStyle = "#191612";
    ctx.font = '600 60px "Playfair Display", Georgia, serif';
    ctx.fillText("SADARÉ", cx, 178);

    ctx.fillStyle = "#8a6d3f";
    ctx.font = '600 18px "Inter", sans-serif';
    ctx.fillText(isBack ? "YOGYAKARTA · LUXURY DECANTS" : safeHouse, cx, 228);

    ctx.fillStyle = "#c9a66b";
    ctx.fillRect(cx - 72, 254, 144, 2);

    ctx.fillStyle = "#2b251e";
    ctx.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(isBack ? "smell like your true self" : safeFrag, cx, 304);

    ctx.fillStyle = "#6c593c";
    ctx.font = '600 22px "Inter", sans-serif';
    ctx.fillText(sizeLabel || "10 mL", cx, 372);
  };

  // CylinderGeometry UV wraps u=0/1 at +Z (front facing viewer) and u=0.5 at -Z (back)
  drawFace(0, false);
  drawFace(W, false);
  drawFace(W * 0.5, true);
}

function buildCrystalVial(initialLabel = { name: "Khamrah Qahwa", house: "Lattafa", size: "10 mL" }) {
  const group = new THREE.Group();
  const radius = 0.45;
  const bodyH = 2.48;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8eb,
    metalness: 0.02,
    roughness: 0.055,
    transmission: 0.92,
    ior: 1.54,
    thickness: 0.95,
    attenuationColor: new THREE.Color(0xdfba77),
    attenuationDistance: 2.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
  });

  const body = new THREE.Mesh(createFlutedGlassGeo(radius, bodyH, 24), glassMat);
  group.add(body);

  // Thick refractive crystal base
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.97, radius * 0.93, 0.24, 48),
    glassMat
  );
  baseDisc.position.y = -bodyH * 0.5 + 0.10;
  group.add(baseDisc);

  // Tapered glass shoulder
  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.96, 0.34, 48),
    glassMat
  );
  shoulder.position.y = bodyH * 0.5 + 0.16;
  group.add(shoulder);

  // Dynamic glowing perfume liquid core (tints live; radius tucked inside flutes to prevent z-fighting)
  const liquidH = bodyH * 0.76;
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4851b,
    emissive: 0x6e3a04,
    emissiveIntensity: 0.34,
    roughness: 0.10,
    metalness: 0.05,
    transmission: 0.38,
    ior: 1.38,
    thickness: 0.55,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const liquidGroup = new THREE.Group();
  liquidGroup.position.y = -0.14;
  const liquidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.72, radius * 0.70, liquidH, 36),
    liquidMat
  );
  liquidGroup.add(liquidMesh);

  const meniscusMat = new THREE.MeshStandardMaterial({
    color: 0xf4c76b,
    emissive: 0x8f550d,
    emissiveIntensity: 0.40,
    roughness: 0.16,
    metalness: 0.22,
  });
  const meniscus = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.71, radius * 0.71, 0.026, 36),
    meniscusMat
  );
  meniscus.position.y = liquidH * 0.5;
  liquidGroup.add(meniscus);
  group.add(liquidGroup);

  // Subtle translucent atomizer dip tube
  const dipTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, bodyH * 0.92, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, transmission: 0.72, transparent: true, opacity: 0.42 })
  );
  dipTube.position.y = 0.04;
  dipTube.rotation.z = 0.032;
  group.add(dipTube);

  // Wrapped cotton paper label with live updatable CanvasTexture
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 1024;
  labelCanvas.height = 460;
  drawLabelCanvas(labelCanvas, initialLabel.name, initialLabel.house, initialLabel.size);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 4;

  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const labelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.036, radius * 1.036, bodyH * 0.50, 64, 1, true),
    labelMat
  );
  labelMesh.position.y = -0.04;
  group.add(labelMesh);

  // Brushed champagne gold collar
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xdab877,
    metalness: 0.94,
    roughness: 0.20,
  });
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.61, radius * 0.65, 0.26, 48),
    goldMat
  );
  collar.position.y = bodyH * 0.5 + 0.42;
  group.add(collar);

  const collarLip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.61, 0.024, 16, 48), goldMat);
  collarLip.rotation.x = Math.PI * 0.5;
  collarLip.position.y = bodyH * 0.5 + 0.55;
  group.add(collarLip);

  // Obsidian atomizer head + brass spray pinhole (pressable!)
  const nozzleGroup = new THREE.Group();
  const nozzleBaseY = bodyH * 0.5 + 0.92;
  nozzleGroup.position.y = nozzleBaseY;

  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x161411,
    metalness: 0.45,
    roughness: 0.24,
  });
  const nozzleHead = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius * 0.57, 0.74, 48),
    blackMat
  );
  nozzleGroup.add(nozzleHead);

  const topRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.52, 0.015, 12, 48), goldMat);
  topRing.rotation.x = Math.PI * 0.5;
  topRing.position.y = 0.36;
  nozzleGroup.add(topRing);

  const pinholeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 24), goldMat);
  pinholeCollar.rotation.z = Math.PI * 0.5;
  pinholeCollar.position.set(radius * 0.56, 0.12, 0);
  nozzleGroup.add(pinholeCollar);

  const pinholeDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.075, 16),
    new THREE.MeshBasicMaterial({ color: 0x050403 })
  );
  pinholeDot.rotation.z = Math.PI * 0.5;
  pinholeDot.position.set(radius * 0.57, 0.12, 0);
  nozzleGroup.add(pinholeDot);

  group.add(nozzleGroup);

  function updateLabel(name, house, size) {
    drawLabelCanvas(labelCanvas, name, house, size);
    labelTex.needsUpdate = true;
  }

  return {
    group,
    liquidGroup,
    liquidMat,
    meniscusMat,
    nozzleGroup,
    nozzleBaseY,
    updateLabel,
    dispose() {
      group.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      labelTex.dispose();
    },
  };
}

function tryCreateRenderer(canvas) {
  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return renderer;
  } catch {
    return null;
  }
}

/* ============================================================================
   1. HERO INTERACTIVE 3D CRYSTAL VIAL (MOUSE PARALLAX + SCROLL + LIVE VARIANT)
   ============================================================================ */
export function initHeroVialScene(containerEl, canvasEl, initialVariant, initialFragrance) {
  const renderer = tryCreateRenderer(canvasEl);
  if (!renderer) {
    containerEl.classList.add("webgl-fallback");
    return {
      isWebGL: false,
      setVariant() {},
      setScrollProgress() {},
      dispose() {},
    };
  }

  canvasEl.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    containerEl.classList.add("webgl-fallback");
  });

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 1.25;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  camera.position.set(0, 0.10, 9.2);

  scene.add(new THREE.AmbientLight(0x2d271c, 0.65));
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 3.1);
  keyLight.position.set(3.8, 5.8, 5.2);
  scene.add(keyLight);

  const sweepLight = new THREE.PointLight(initialVariant.lightHex, 52, 22, 1.45);
  sweepLight.position.set(-2.8, 1.6, 3.6);
  scene.add(sweepLight);

  const rimLight = new THREE.PointLight(initialVariant.rimHex, 46, 24, 1.4);
  rimLight.position.set(2.4, -0.6, -2.8);
  scene.add(rimLight);

  const vial = buildCrystalVial({
    name: initialFragrance.name,
    house: initialFragrance.house,
    size: "10 mL",
  });
  scene.add(vial.group);

  // Volumetric 3D golden mist particles
  const COUNT = window.innerWidth < 768 ? 110 : 220;
  const rnd = mulberry32(202609);
  const pPos = new Float32Array(COUNT * 3);
  const pMeta = [];
  for (let i = 0; i < COUNT; i++) {
    pMeta.push({
      ang: rnd() * Math.PI * 2,
      rad: 1.0 + rnd() * 3.4,
      y0: (rnd() - 0.5) * 5.2,
      speed: 0.2 + rnd() * 0.45,
      phase: rnd() * Math.PI * 2,
    });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const bokehTex = createBokehTexture();
  const pMat = new THREE.PointsMaterial({
    size: 0.17,
    map: bokehTex,
    color: initialVariant.lightHex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const mist = new THREE.Points(pGeo, pMat);
  scene.add(mist);

  // Target & damped animation state
  const targetLightColor = new THREE.Color(initialVariant.lightHex);
  const targetRimColor = new THREE.Color(initialVariant.rimHex);
  const targetLiquidColor = new THREE.Color(initialVariant.liquidHex);
  const targetLiquidEmissive = new THREE.Color(initialVariant.liquidEmissive);

  const pointerTarget = { x: 0, y: 0 };
  const pointerSmooth = { x: 0, y: 0 };
  let scrollProgress = 0;
  let variantSpinImpulse = 0;
  let isVisible = true;
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timer = new THREE.Timer();
  timer.connect(document);

  function resize() {
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    camera.aspect = w / h;
    camera.fov = w < 640 ? 42 : 36;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  const onPointerMove = (e) => {
    if (reducedMotion) return;
    const rect = containerEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTarget.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointerTarget.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const io = new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting;
    },
    { threshold: 0.02 }
  );
  io.observe(containerEl);

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMq = () => {
    reducedMotion = mq.matches;
    renderFrame(0.016, true);
  };
  mq.addEventListener("change", onMq);

  let elapsed = 0;
  function renderFrame(dt, force = false) {
    if (!force && (!isVisible || document.hidden)) return;
    if (!reducedMotion) elapsed += dt;

    const damp = 1 - Math.exp(-dt * 5.2);
    pointerSmooth.x = lerp(pointerSmooth.x, reducedMotion ? 0 : pointerTarget.x, damp);
    pointerSmooth.y = lerp(pointerSmooth.y, reducedMotion ? 0 : pointerTarget.y, damp);
    variantSpinImpulse = lerp(variantSpinImpulse, 0, 1 - Math.exp(-dt * 4.0));

    // Smooth color transitions when variant switches
    const colorDamp = 1 - Math.exp(-dt * 5.5);
    sweepLight.color.lerp(targetLightColor, colorDamp);
    rimLight.color.lerp(targetRimColor, colorDamp);
    pMat.color.lerp(targetLightColor, colorDamp);
    vial.liquidMat.color.lerp(targetLiquidColor, colorDamp);
    vial.liquidMat.emissive.lerp(targetLiquidEmissive, colorDamp);

    const idleBob = reducedMotion ? 0 : Math.sin(elapsed * 1.35) * 0.08;
    const idleYaw = reducedMotion ? 0.14 : Math.sin(elapsed * 0.55) * 0.28 + 0.10;

    const isNarrow = window.innerWidth < 900;
    vial.group.position.x = pointerSmooth.x * 0.34;
    vial.group.position.y = (isNarrow ? 0.88 : -0.26) + idleBob - pointerSmooth.y * 0.16 + scrollProgress * 0.42;
    vial.group.rotation.y = idleYaw + pointerSmooth.x * 0.55 + scrollProgress * 1.15 + variantSpinImpulse;
    vial.group.rotation.x = 0.04 + pointerSmooth.y * 0.20 + scrollProgress * 0.12;
    vial.group.rotation.z = -pointerSmooth.x * 0.10;

    const baseScale = isNarrow ? 0.66 : 0.88;
    vial.group.scale.setScalar(baseScale * (1 - scrollProgress * 0.08));

    // Liquid gentle slosh reacts to pointer tilt
    vial.liquidGroup.rotation.z = -pointerSmooth.x * 0.18;
    vial.liquidGroup.rotation.x = pointerSmooth.y * 0.14;

    sweepLight.position.set(
      Math.cos(elapsed * 0.8) * 3.4 + pointerSmooth.x * 1.8,
      1.6 + Math.sin(elapsed * 0.65) * 0.9 - pointerSmooth.y * 1.1,
      3.8
    );

    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < COUNT; i++) {
      const pm = pMeta[i];
      const a = pm.ang + elapsed * 0.16 * pm.speed;
      arr[i * 3] = Math.cos(a) * pm.rad - pointerSmooth.x * 0.45;
      arr[i * 3 + 1] = pm.y0 + Math.sin(elapsed * 0.45 + pm.phase) * 0.28 + pointerSmooth.y * 0.35;
      arr[i * 3 + 2] = Math.sin(a) * pm.rad * 0.72 - 0.6;
    }
    pGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }

  renderFrame(0.016, true);
  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    renderFrame(dt, false);
  });

  return {
    isWebGL: true,
    setVariant(variant, fragrance) {
      targetLightColor.setHex(variant.lightHex);
      targetRimColor.setHex(variant.rimHex);
      targetLiquidColor.setHex(variant.liquidHex);
      targetLiquidEmissive.setHex(variant.liquidEmissive);
      variantSpinImpulse = Math.PI * 0.65;
      vial.updateLabel(fragrance.name, fragrance.house, "10 mL");
      if (reducedMotion) renderFrame(0.016, true);
    },
    setScrollProgress(p) {
      scrollProgress = clamp(p, 0, 1);
      if (reducedMotion) renderFrame(0.016, true);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      mq.removeEventListener("change", onMq);
      io.disconnect();
      timer.dispose();
      vial.dispose();
      pGeo.dispose();
      pMat.dispose();
      bokehTex.dispose();
      renderer.dispose();
    },
  };
}

/* ============================================================================
   2. 360° DRAG-TO-ROTATE 3D CONFIGURATOR STUDIO (SIZE MORPH + SPRAY BURST)
   ============================================================================ */
const STUDIO_MOODS = {
  gold: { light: 0xf4d593, rim: 0xc9a66b, liquid: 0xd4851b, emissive: 0x6e3a04 },
  maroon: { light: 0xf2c5b8, rim: 0x9a2a24, liquid: 0xbe5536, emissive: 0x611c19 },
  olive: { light: 0xe7e2be, rim: 0x6d7946, liquid: 0xb4963f, emissive: 0x3b421c },
};

export function initStudio360Scene(containerEl, canvasEl, initialFragrance, initialSize) {
  const renderer = tryCreateRenderer(canvasEl);
  if (!renderer) {
    containerEl.classList.add("webgl-fallback");
    return {
      isWebGL: false,
      setSelection() {},
      setMood() {},
      rotateBy() {},
      resetView() {},
      setAutoSpin() {},
      triggerSpray() {},
      getYawDeg() { return 0; },
      dispose() {},
    };
  }

  canvasEl.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    containerEl.classList.add("webgl-fallback");
  });

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 1.3;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 0.22, 8.9);
  camera.lookAt(0, -0.08, 0);

  scene.add(new THREE.AmbientLight(0x322b20, 0.72));
  const key = new THREE.DirectionalLight(0xfff1d6, 3.2);
  key.position.set(4, 6, 5);
  scene.add(key);

  const fill = new THREE.PointLight(STUDIO_MOODS.gold.light, 56, 22, 1.4);
  fill.position.set(-3.2, 1.6, 3.5);
  scene.add(fill);

  const rim = new THREE.PointLight(STUDIO_MOODS.gold.rim, 48, 22, 1.4);
  rim.position.set(2.8, -0.5, -3.2);
  scene.add(rim);

  // Subtle dark obsidian circular plinth under the 360 vial
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.46, 0.16, 64),
    new THREE.MeshStandardMaterial({ color: 0x1b1914, roughness: 0.35, metalness: 0.45 })
  );
  plinth.position.y = -1.96;
  scene.add(plinth);

  const plinthRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.016, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0xc9a66b, metalness: 0.92, roughness: 0.22 })
  );
  plinthRing.rotation.x = Math.PI * 0.5;
  plinthRing.position.y = -1.88;
  scene.add(plinthRing);

  const vial = buildCrystalVial({
    name: initialFragrance.name,
    house: initialFragrance.house,
    size: initialSize.label,
  });
  scene.add(vial.group);

  // Interactive 3D spray burst particles emitting from pinhole nozzle
  const SPRAY_COUNT = 160;
  const rnd = mulberry32(8841);
  const sPos = new Float32Array(SPRAY_COUNT * 3);
  const sMeta = [];
  for (let i = 0; i < SPRAY_COUNT; i++) {
    sMeta.push({
      dir: new THREE.Vector3(0.7 + rnd() * 0.85, -0.2 + rnd() * 0.65, (rnd() - 0.5) * 0.65).normalize(),
      speed: 1.5 + rnd() * 3.8,
      delay: rnd() * 0.14,
    });
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const bokehTex = createBokehTexture();
  const sMat = new THREE.PointsMaterial({
    size: 0.21,
    map: bokehTex,
    color: 0xf7e1ad,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const sprayCloud = new THREE.Points(sGeo, sMat);
  vial.group.add(sprayCloud);

  // State
  let yaw = 0.24;
  let pitch = 0.06;
  let yawVel = 0;
  let pitchVel = 0;
  let autoSpin = true;
  let isDragging = false;
  let lastPtr = { x: 0, y: 0 };
  let targetScaleX = initialSize.scale.r;
  let targetScaleY = initialSize.scale.h;
  let curScaleX = initialSize.scale.r;
  let curScaleY = initialSize.scale.h;
  let sprayTime = -1;
  let isVisible = true;
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const targetLight = new THREE.Color(STUDIO_MOODS.gold.light);
  const targetRim = new THREE.Color(STUDIO_MOODS.gold.rim);
  const targetLiquid = new THREE.Color(STUDIO_MOODS.gold.liquid);
  const targetEmissive = new THREE.Color(STUDIO_MOODS.gold.emissive);

  const timer = new THREE.Timer();
  timer.connect(document);

  function resize() {
    const rect = containerEl.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  // Pointer drag 360 with capture & smooth inertia
  const onDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDragging = true;
    lastPtr = { x: e.clientX, y: e.clientY };
    yawVel = 0;
    pitchVel = 0;
    canvasEl.setPointerCapture?.(e.pointerId);
    containerEl.classList.add("is-dragging");
  };
  const onMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPtr.x;
    const dy = e.clientY - lastPtr.y;
    lastPtr = { x: e.clientX, y: e.clientY };
    yawVel = dx * 0.0115;
    pitchVel = dy * 0.0065;
    yaw += yawVel;
    pitch = clamp(pitch + pitchVel, -0.45, 0.52);
    if (reducedMotion) renderFrame(0.016, true);
  };
  const onUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    canvasEl.releasePointerCapture?.(e.pointerId);
    containerEl.classList.remove("is-dragging");
  };

  canvasEl.addEventListener("pointerdown", onDown);
  canvasEl.addEventListener("pointermove", onMove);
  canvasEl.addEventListener("pointerup", onUp);
  canvasEl.addEventListener("pointercancel", onUp);

  const io = new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting;
    },
    { threshold: 0.02 }
  );
  io.observe(containerEl);

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMq = () => {
    reducedMotion = mq.matches;
    renderFrame(0.016, true);
  };
  mq.addEventListener("change", onMq);

  let elapsed = 0;
  function renderFrame(dt, force = false) {
    if (!force && (!isVisible || document.hidden)) return;
    if (!reducedMotion) elapsed += dt;

    if (!isDragging) {
      yaw += yawVel;
      pitch = clamp(pitch + pitchVel, -0.45, 0.52);
      yawVel *= Math.exp(-dt * 4.8);
      pitchVel *= Math.exp(-dt * 5.2);
      if (autoSpin && !reducedMotion && Math.abs(yawVel) < 0.002) {
        yaw += dt * 0.36;
      }
    }

    const scaleDamp = 1 - Math.exp(-dt * 6.5);
    curScaleX = lerp(curScaleX, targetScaleX, scaleDamp);
    curScaleY = lerp(curScaleY, targetScaleY, scaleDamp);

    const colorDamp = 1 - Math.exp(-dt * 5.5);
    fill.color.lerp(targetLight, colorDamp);
    rim.color.lerp(targetRim, colorDamp);
    vial.liquidMat.color.lerp(targetLiquid, colorDamp);
    vial.liquidMat.emissive.lerp(targetEmissive, colorDamp);

    const bob = reducedMotion ? 0 : Math.sin(elapsed * 1.45) * 0.04;
    const fitScale = window.innerWidth < 580 ? 0.86 : 0.90;
    vial.group.scale.set(curScaleX * fitScale, curScaleY * fitScale, curScaleX * fitScale);
    vial.group.position.y = -1.82 + 1.15 * curScaleY * fitScale + bob;
    vial.group.rotation.y = yaw;
    vial.group.rotation.x = pitch;
    vial.liquidGroup.rotation.z = clamp(-yawVel * 2.2, -0.28, 0.28);

    // Spray burst animation
    if (sprayTime >= 0) {
      sprayTime += dt;
      const press = sprayTime < 0.14 ? (sprayTime / 0.14) * 0.12 : lerp(0.12, 0, clamp((sprayTime - 0.14) / 0.32, 0, 1));
      vial.nozzleGroup.position.y = vial.nozzleBaseY - press;

      const arr = sGeo.attributes.position.array;
      const originX = 0.28;
      const originY = vial.nozzleBaseY + 0.12 - press;
      for (let i = 0; i < SPRAY_COUNT; i++) {
        const sm = sMeta[i];
        const age = Math.max(0, sprayTime - sm.delay);
        const dist = sm.speed * (1 - Math.exp(-age * 2.6)) * 0.85;
        arr[i * 3] = originX + sm.dir.x * dist;
        arr[i * 3 + 1] = originY + sm.dir.y * dist;
        arr[i * 3 + 2] = sm.dir.z * dist;
      }
      sGeo.attributes.position.needsUpdate = true;
      sMat.opacity = clamp(Math.sin(clamp(sprayTime / 1.45, 0, 1) * Math.PI) * 0.92, 0, 0.92);

      if (sprayTime > 1.45) {
        sprayTime = -1;
        sMat.opacity = 0;
        vial.nozzleGroup.position.y = vial.nozzleBaseY;
      }
    }

    renderer.render(scene, camera);
  }

  renderFrame(0.016, true);
  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    renderFrame(dt, false);
  });

  return {
    isWebGL: true,
    setSelection(fragrance, sizeObj) {
      targetScaleX = sizeObj.scale.r;
      targetScaleY = sizeObj.scale.h;
      vial.updateLabel(fragrance.name, fragrance.house, sizeObj.label);
      if (reducedMotion) renderFrame(0.016, true);
    },
    setMood(moodKey) {
      const m = STUDIO_MOODS[moodKey] || STUDIO_MOODS.gold;
      targetLight.setHex(m.light);
      targetRim.setHex(m.rim);
      targetLiquid.setHex(m.liquid);
      targetEmissive.setHex(m.emissive);
      if (reducedMotion) renderFrame(0.016, true);
    },
    rotateBy(deltaRad) {
      yaw += deltaRad;
      yawVel = deltaRad * 0.25;
      if (reducedMotion) renderFrame(0.016, true);
    },
    resetView() {
      yaw = 0.24;
      pitch = 0.06;
      yawVel = 0;
      pitchVel = 0;
      if (reducedMotion) renderFrame(0.016, true);
    },
    setAutoSpin(flag) {
      autoSpin = Boolean(flag);
    },
    triggerSpray() {
      sprayTime = 0;
      if (reducedMotion) {
        sprayTime = 0.35;
        renderFrame(0.016, true);
      }
    },
    getYawDeg() {
      return Math.round((((yaw * 180) / Math.PI) % 360 + 360) % 360);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      canvasEl.removeEventListener("pointerdown", onDown);
      canvasEl.removeEventListener("pointermove", onMove);
      canvasEl.removeEventListener("pointerup", onUp);
      canvasEl.removeEventListener("pointercancel", onUp);
      mq.removeEventListener("change", onMq);
      io.disconnect();
      timer.dispose();
      vial.dispose();
      sGeo.dispose();
      sMat.dispose();
      bokehTex.dispose();
      renderer.dispose();
    },
  };
}
