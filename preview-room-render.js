(() => {
  const holder = document.querySelector('.room-render');
  if (!holder || !window.THREE) return;
  const T = window.THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch (error) {
    console.warn('Room renderer unavailable; retaining the illustrated scene', error);
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  holder.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(37, 650 / 440, .05, 180);
  let progress = 0;
  let disposed = false;
  let seed = 42;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  const textures = [];
  function texture(draw, width = 512, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const value = new T.CanvasTexture(canvas);
    value.colorSpace = T.SRGBColorSpace;
    value.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    textures.push(value);
    return value;
  }
  const grain = texture((ctx, w, h) => {
    ctx.fillStyle = '#766044'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 950; i++) {
      const y = random() * h;
      ctx.strokeStyle = `rgba(${random() > .5 ? '225,193,141' : '25,17,9'},${.03 + random() * .16})`;
      ctx.lineWidth = .25 + random() * .8;
      ctx.beginPath();ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * .3, y + 6 * Math.sin(y), w * .7, y - 6 * Math.sin(y * .2), w, y + 2);
      ctx.stroke();
    }
  });
  const plaster = texture((ctx, w, h) => {
    ctx.fillStyle = '#777060';ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = `rgba(${random() > .5 ? '210,195,165' : '24,19,13'},${random() * .1})`;
      ctx.fillRect(random() * w, random() * h, 1, 1);
    }
  });
  const ink = texture((ctx, w, h) => {
    ctx.fillStyle = '#b8a17a';ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6b5940';ctx.lineWidth = 2;
    for (let row = 0; row < 13; row++) {
      const y = 65 + row * 27;
      const end = 170 + random() * 260;
      ctx.beginPath();ctx.moveTo(42, y);
      for (let x = 48; x < end; x += 6) ctx.lineTo(x, y + (random() - .5) * 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#a3875e';ctx.lineWidth = 1;ctx.strokeRect(25, 32, w - 50, h - 64);
  });
  function material(color, roughness = .76, metalness = 0, map = null) {
    return new T.MeshStandardMaterial({ color, roughness, metalness, map });
  }
  const wall = material(0x423c2f, .96, 0, plaster);
  const walnut = material(0x5a4730, .63, .04, grain);
  const darkWood = material(0x30271c, .68, .02, grain);
  const brass = material(0xb6945f, .48, .45);
  const edgeGold = material(0xd6b985, .57, .2);
  const black = material(0x171610, .85);
  const paper = material(0x9a8159, .92, 0, ink);paper.side = T.DoubleSide;
  const pages = material(0x9e8966, .93);
  function mesh(geometry, mat, position, parent = scene) {
    const object = new T.Mesh(geometry, mat);
    object.position.set(...position);object.castShadow = true;object.receiveShadow = true;
    parent.add(object);return object;
  }
  function box(w, h, d, mat, x, y, z, parent = scene) {
    return mesh(new T.BoxGeometry(w, h, d), mat, [x, y, z], parent);
  }
  function roundedSlab(w, d, thick, radius, mat, x, y, z, parent = scene) {
    const s = new T.Shape();const r = radius;
    s.moveTo(-w / 2 + r, -d / 2);s.lineTo(w / 2 - r, -d / 2);
    s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);s.lineTo(w / 2, d / 2 - r);
    s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);s.lineTo(-w / 2 + r, d / 2);
    s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);s.lineTo(-w / 2, -d / 2 + r);
    s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .012, bevelThickness: .008, curveSegments: 8 });
    g.rotateX(-Math.PI / 2);
    return mesh(g, mat, [x, y, z], parent);
  }
  function line(points, color = 0xbc9b69, opacity = .4, parent = scene) {
    const g = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)));
    const l = new T.Line(g, new T.LineBasicMaterial({ color, transparent: true, opacity }));parent.add(l);return l;
  }
  function cylinder(radius, length, mat, x, y, z, parent = scene) {
    return mesh(new T.CylinderGeometry(radius, radius, length, 24), mat, [x, y, z], parent);
  }
  // The wall and its actual opening share coordinates with the light and furniture.
  const backZ = -2.65;
  box(4.6, 7.6, .19, wall, -2.05, 3.8, backZ);
  box(6, 7.6, .19, wall, 5.25, 3.8, backZ);
  box(2, .65, .19, wall, 1.25, .325, backZ);
  box(2, 4.65, .19, wall, 1.25, 5.275, backZ);
  box(.16, 7.6, 6, wall, -4.35, 3.8, .25);
  for (let i = 0; i < 14; i++) {
    box(.59, .05, 6.5, i % 3 ? walnut : darkWood, -3.9 + i * .61, -.04, .3);
  }
  box(8.3, .14, .07, darkWood, -.2, .08, -2.5);
  box(8.3, .014, .08, brass, -.2, .16, -2.48);
  // Window mouldings have real depth, like the approved door's concentrated highlights.
  const wx = 1.25, wy = 1.8, ww = 2, wh = 2.3;
  for (const inset of [0, .045, .09]) {
    const mat = inset === .045 ? brass : walnut;
    for (const sign of [-1, 1]) box(.034, wh + .15 - inset * 2, .08, mat, wx + sign * (ww / 2 + .045 - inset), wy, -2.51 + inset);
    for (const sign of [-1, 1]) box(ww + .1 - inset * 2, .034, .08, mat, wx, wy + sign * (wh / 2 + .045 - inset), -2.51 + inset);
  }
  box(.045, wh, .07, walnut, wx, wy, -2.5);
  box(ww, .045, .07, walnut, wx, 1.92, -2.5);
  box(.008, wh, .008, edgeGold, wx - .018, wy, -2.45);
  roundedSlab(2.35, .45, .07, .025, walnut, wx, .61, -2.48);
  box(2.27, .015, .015, brass, wx, .685, -2.26);
  const casement = new T.Group();casement.position.set(.29, .65, -2.43);casement.rotation.y = -.55;scene.add(casement);
  for (const x of [0, .8]) box(.035, 2.17, .04, darkWood, x, 1.09, 0, casement);
  for (const y of [0, 2.17]) box(.83, .035, .04, darkWood, .4, y, 0, casement);
  box(.014, 2.17, .012, brass, .01, 1.09, .025, casement);
  box(.1, .014, .025, brass, .76, .95, .045, casement);

  // A dark, carved desk: bevels, moulded apron and turned legs, not stacked boxes.
  const desk = new T.Group();desk.position.set(-.7, 0, -.2);desk.rotation.y = -.06;scene.add(desk);
  roundedSlab(2.95, 1.38, .085, .07, walnut, 0, 1.08, 0, desk);
  roundedSlab(2.91, 1.34, .014, .06, brass, 0, 1.074, 0, desk);
  box(2.67, .25, .055, darkWood, 0, .92, .57, desk);
  for (const x of [-.79, .79]) {
    box(.77, .16, .015, walnut, x, .92, .608, desk);
    for (const side of [-1, 1]) box(.008, .13, .012, brass, x + side * .35, .92, .62, desk);
    for (const y of [.854, .986]) box(.7, .007, .012, brass, x, y, .62, desk);
    const knob = mesh(new T.SphereGeometry(.018, 16, 12), brass, [x, .925, .65], desk);
    const ring = mesh(new T.TorusGeometry(.035, .005, 6, 24), brass, [x, .9, .651], desk);
    knob.castShadow = true;ring.castShadow = true;
  }
  const legProfile = [[.062, 0], [.075, .04], [.05, .09], [.043, .19], [.056, .28], [.052, .33], [.033, .41], [.038, .6], [.07, .66], [.07, .77], [.052, .84]].map(([r, y]) => new T.Vector2(r, y));
  for (const x of [-1.24, 1.24]) for (const z of [-.48, .48]) {
    mesh(new T.LatheGeometry(legProfile, 24), walnut, [x, .045, z], desk);
    for (const y of [.12, .7]) cylinder(.07, .014, brass, x, y, z, desk);
  }
  for (let i = 0; i < 19; i++) {
    const x = -.55 + i * .06;
    line([[x, .82, .616], [x + .024, .9, .616], [x + .01, .99, .616]], 0xc4a36f, .13, desk);
  }
  // An open journal is supported by its binding and the tabletop.
  const journal = new T.Group();journal.position.set(.05, 1.19, .02);journal.rotation.y = -.15;desk.add(journal);
  roundedSlab(.94, .63, .02, .018, darkWood, 0, -.008, 0, journal);
  roundedSlab(.91, .6, .019, .014, pages, 0, .015, 0, journal);
  for (let side of [-1, 1]) {
    const verts = [], uvs = [], indices = [];
    const nx = 20, nz = 12;
    for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
      const u = ix / nx, v = iz / nz;
      verts.push(side * (.012 + u * .425), .04 + .058 * (1 - u) ** 2 + Math.sin(u * Math.PI) * .014, (v - .5) * .56);
      uvs.push(side === 1 ? u : 1 - u, v);
    }
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const a = z * (nx + 1) + x, b = a + 1, c = a + nx + 1, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));g.setIndex(indices);g.computeVertexNormals();mesh(g, paper, [0, 0, 0], journal);
    for (const y of [.025, .032]) line([[side * .03, y, .287], [side * .43, y, .287]], 0xc4ac82, .7, journal);
  }
  const pen = cylinder(.012, .5, brass, .66, 1.19, .02, desk);pen.rotation.z = Math.PI / 2;pen.rotation.y = -.35;
  cylinder(.087, .13, black, -.94, 1.23, -.18, desk);
  cylinder(.062, .013, brass, -.94, 1.3, -.18, desk);
  const ringInk = mesh(new T.TorusGeometry(.042, .006, 6, 24), edgeGold, [-.94, 1.308, -.18], desk);ringInk.rotation.x = Math.PI / 2;
  // A wooden chair shares the room's perspective and casts onto the floor.
  const chair = new T.Group();chair.position.set(-1.35, 0, 1.03);chair.rotation.y = -.17;scene.add(chair);
  roundedSlab(.7, .7, .07, .08, darkWood, 0, .58, 0, chair);
  for (const x of [-.27, .27]) for (const z of [-.27, .27]) box(.04, .56, .04, walnut, x, .28, z, chair);
  for (const x of [-.29, .29]) box(.04, .73, .04, walnut, x, .96, .3, chair);
  for (const y of [.9, 1.19]) box(.57, .055, .025, darkWood, 0, y, .3, chair);
  box(.53, .012, .009, brass, 0, 1.2, .317, chair);
  roundedSlab(1.5, .28, .06, .02, walnut, -1.95, 1.95, -2.4);
  for (let i = 0; i < 5; i++) {
    const x = -2.47 + i * .16, h = .31 + random() * .13;
    box(.12, h, .19, i % 2 ? darkWood : walnut, x, 2 + h / 2, -2.4);
    for (const t of [.1, .8]) box(.1, .01, .006, brass, x, 2 + h * t, -2.298);
  }

  // The world remains physically outside the room, behind the same opening.
  const sky = texture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#463f32');g.addColorStop(.55, '#aa8b58');g.addColorStop(1, '#c3a574');
    ctx.fillStyle = g;ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * .55, h * .42, 0, w * .55, h * .42, w * .3);
    glow.addColorStop(0, '#dec38a');glow.addColorStop(1, '#dec38a00');ctx.fillStyle = glow;ctx.fillRect(0, 0, w, h);
  }, 1024, 512);
  const skyPlane = mesh(new T.PlaneGeometry(140, 60), new T.MeshBasicMaterial({ map: sky, toneMapped: false }), [0, 15, -62]);skyPlane.castShadow = false;
  const sunDisk = mesh(new T.CircleGeometry(1.05, 64), new T.MeshBasicMaterial({ color: 0xe4cc94, toneMapped: false }), [3.8, 5.6, -57]);sunDisk.castShadow = false;
  function ridge(z, base, amplitude, color, phase) {
    const points = [], indices = [], segments = 100;
    for (let i = 0; i <= segments; i++) {
      const x = -55 + 110 * i / segments;
      const y = base + Math.sin(x * .16 + phase) * amplitude + Math.sin(x * .41 + phase * .3) * amplitude * .2;
      points.push(x, y, z, x, -8, z);
    }
    for (let i = 0; i < segments; i++) { const a = i * 2;indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = new T.BufferGeometry();g.setAttribute('position', new T.Float32BufferAttribute(points, 3));g.setIndex(indices);g.computeVertexNormals();
    const r = mesh(g, new T.MeshBasicMaterial({ color }), [0, 0, 0]);r.castShadow = false;return r;
  }
  ridge(-43, 1.15, 1.2, 0x8f8059, 2);
  ridge(-30, .45, 1.1, 0x6b6948, 4);
  ridge(-20, .1, .65, 0x50573a, 1);
  ridge(-12, -.3, .45, 0x38452f, 3);
  function hillsideHeight(x, z) {
    const depth = Math.max(0, -z - 4);
    const rise = Math.min(1, depth / 10);
    return -.2 + rise * (Math.sin(x * .17 + z * .08) * .7 + Math.sin(z * .27 - x * .11) * .45);
  }
  const landscape = new T.PlaneGeometry(100, 100, 110, 110);
  landscape.rotateX(-Math.PI / 2);landscape.translate(0, 0, -44);
  const landscapePositions = landscape.getAttribute('position');
  const landscapeColors = [];
  const landscapeColor = new T.Color();
  for (let i = 0; i < landscapePositions.count; i++) {
    const x = landscapePositions.getX(i), z = landscapePositions.getZ(i);
    const y = hillsideHeight(x, z);landscapePositions.setY(i, y);
    landscapeColor.setHSL(.13 + Math.sin(x * .13) * .012, .2, .19 + (y + 1) * .025 + random() * .012);
    landscapeColors.push(landscapeColor.r, landscapeColor.g, landscapeColor.b);
  }
  landscape.setAttribute('color', new T.Float32BufferAttribute(landscapeColors, 3));landscape.computeVertexNormals();
  mesh(landscape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), [0, 0, 0]);
  const pathVertices = [], pathIndices = [];
  for (let i = 0; i <= 110; i++) {
    const z = -5 - i * .43, x = Math.sin(z * .135) * 2 + 1.7;
    const halfWidth = .3 + (z + 52) * .005;
    for (const side of [-1, 1]) {
      const px = x + side * halfWidth;
      pathVertices.push(px, hillsideHeight(px, z) + .018, z);
    }
    if (i < 110) { const a = i * 2;pathIndices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const road = new T.BufferGeometry();road.setAttribute('position', new T.Float32BufferAttribute(pathVertices, 3));road.setIndex(pathIndices);road.computeVertexNormals();
  const roadMaterial = material(0x9a8353, 1);roadMaterial.side = T.DoubleSide;
  mesh(road, roadMaterial, [0, 0, 0]);
  // Irregular cutout foliage avoids plastic sphere-shaped tree crowns.
  const treeTexture = texture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    function branch(x, y, length, angle, depth, width) {
      const endX = x + Math.sin(angle) * length, endY = y - Math.cos(angle) * length;
      ctx.lineWidth = width;ctx.lineCap = 'round';ctx.strokeStyle = '#323626';
      ctx.beginPath();ctx.moveTo(x, y);ctx.quadraticCurveTo(x + length * .1, y - length * .5, endX, endY);ctx.stroke();
      if (!depth) {
        for (let i = 0; i < 19; i++) {
          ctx.fillStyle = ['#414d2e', '#4a5432', '#66703d', '#77733e'][Math.floor(random() * 4)];
          ctx.beginPath();ctx.ellipse(endX + (random() - .5) * 48, endY + (random() - .5) * 29, 3 + random() * 8, 2 + random() * 4, random() * 3, 0, Math.PI * 2);ctx.fill();
        }
        return;
      }
      branch(endX, endY, length * .72, angle - .28 - random() * .4, depth - 1, width * .68);
      branch(endX, endY, length * .69, angle + .3 + random() * .42, depth - 1, width * .67);
    }
    branch(w * .5, h, h * .25, -.1, 5, 17);
  }, 512, 768);
  const treeMat = new T.MeshBasicMaterial({ map: treeTexture, transparent: true, alphaTest: .1, side: T.DoubleSide, toneMapped: false });
  mesh(new T.PlaneGeometry(4, 6), treeMat, [3, 2.8, -8]);

  scene.add(new T.HemisphereLight(0xcfc2a0, 0x645238, 1.65));
  const sun = new T.DirectionalLight(0xffd79a, 2.1);sun.position.set(1.1, 5.5, -7);sun.target.position.set(-.8, .3, 1);
  sun.castShadow = true;sun.shadow.mapSize.set(2048, 2048);sun.shadow.camera.left = -6;sun.shadow.camera.right = 6;sun.shadow.camera.top = 6;sun.shadow.camera.bottom = -6;sun.shadow.camera.near = .5;sun.shadow.camera.far = 25;sun.shadow.normalBias = .015;sun.shadow.bias = -.0002;sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const fill = new T.DirectionalLight(0xd1c09e, 1.8);fill.position.set(-2, 3.5, 5);scene.add(fill);
  const deskBounce = new T.PointLight(0xf0cb8b, 3, 5, 2);deskBounce.position.set(-.5, 2, .5);
  deskBounce.castShadow = true;deskBounce.shadow.mapSize.set(1024, 1024);deskBounce.shadow.camera.near = .1;deskBounce.shadow.camera.far = 5;deskBounce.shadow.normalBias = .008;deskBounce.shadow.bias = -.0002;
  scene.add(deskBounce);
  const poses = [
    { eye: [3.1, 2.55, 6.4], target: [-.65, 1.25, -.8], fov: 40 },
    { eye: [3.1, 2.55, 6.4], target: [-.65, 1.25, -.8], fov: 40 },
    { eye: [1.36, 1.85, .85], target: [1.25, 1.65, -9], fov: 49 },
  ];
  const eye = new T.Vector3(), target = new T.Vector3();
  function render() {
    if (disposed) return;
    const p = Math.max(0, Math.min(progress, 2)), index = Math.min(1, Math.floor(p)), t = p - index;
    eye.fromArray(poses[index].eye).lerp(new T.Vector3(...poses[index + 1].eye), t);
    target.fromArray(poses[index].target).lerp(new T.Vector3(...poses[index + 1].target), t);
    camera.position.copy(eye);camera.lookAt(target);camera.fov = T.MathUtils.lerp(poses[index].fov, poses[index + 1].fov, t);camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    holder.dataset.frames = String(Number(holder.dataset.frames || 0) + 1);
    holder.dataset.progress = p.toFixed(3);
  }
  function resize() {
    const frame = holder.parentElement.getBoundingClientRect();
    const scale = Math.min(frame.width / 650, frame.height / 440);
    if (scale <= 0) return;
    const w = Math.round(650 * scale), h = Math.round(440 * scale);
    renderer.setSize(w, h, false);renderer.domElement.style.width = `${w}px`;renderer.domElement.style.height = `${h}px`;
    render();
  }
  const observer = new ResizeObserver(resize);observer.observe(holder.parentElement);
  window.roomView = {
    setProgress(value) { progress = value;render(); },
    setShadows(value) {
      renderer.shadowMap.enabled = value;sun.castShadow = value;deskBounce.castShadow = value;
      scene.traverse(object => { if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => { m.needsUpdate = true; }); });
      renderer.shadowMap.needsUpdate = true;render();
    },
    inspect() { return { camera: camera.position.toArray(), target: target.toArray(), shadows: renderer.shadowMap.enabled, calls: renderer.info.render.calls, frames: Number(holder.dataset.frames), progress }; },
  };
  resize();holder.dataset.rendered = 'true';holder.parentElement.classList.add('has-renderer');
  addEventListener('pagehide', () => {
    disposed = true;observer.disconnect();
    scene.traverse(object => { object.geometry?.dispose();if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => m.dispose()); });
    textures.forEach(t => t.dispose());renderer.dispose();
  }, { once: true });
})();
