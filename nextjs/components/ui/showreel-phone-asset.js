// Geometry and PBR materials adapted from the supplied TITANIUM PRO HTML asset.
// @ts-nocheck
import * as THREE from 'three';
export const PHONE_SPECS = {
      height: 14.96,         // 149.6 mm
      width: 7.15,           // 71.5 mm
      thickness: 0.825,      // 8.25 mm
      cornerRadius: 1.18,    // 11.8 mm smooth G2-inspired corner
      bezelWidth: 0.115,     // 1.15 mm ultra-thin uniform bezel
      get halfH() { return this.height / 2; },
      get halfW() { return this.width / 2; },
      get halfT() { return this.thickness / 2; },
      get screenW() { return this.width - this.bezelWidth * 2 - 0.14; },
      get screenH() { return this.height - this.bezelWidth * 2 - 0.14; },
      get screenR() { return this.cornerRadius - this.bezelWidth - 0.07; },
    };

    /* ==========================================================================
       1. PROCEDURAL 1024px PBR TEXTURE MAPS & MATERIALS (createPBRMaterials)
       ========================================================================== */
export function createPBRMaterials() {
      // A. 1024px Brushed Black Titanium (Anisotropic Micro-Grain Bump & Roughness)
      const tiRoughCanvas = document.createElement('canvas');
      tiRoughCanvas.width = 1024;
      tiRoughCanvas.height = 512;
      const trCtx = tiRoughCanvas.getContext('2d');
      trCtx.fillStyle = '#484848'; // Base roughness ~0.28
      trCtx.fillRect(0, 0, 1024, 512);

      // Fine longitudinal brushed streaks
      for (let y = 0; y < 512; y++) {
        const lum = 56 + Math.floor(Math.random() * 26); // 0.22 - 0.32 range
        trCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        trCtx.fillRect(0, y, 1024, 1);
      }
      for (let i = 0; i < 3250; i++) {
        const x = Math.random() * 1024;
        const y = Math.random() * 512;
        const w = 90 + Math.random() * 420;
        const v = 48 + Math.floor(Math.random() * 42);
        trCtx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        trCtx.fillRect(x, y, w, 1);
      }
      const titaniumRoughMap = new THREE.CanvasTexture(tiRoughCanvas);
      titaniumRoughMap.wrapS = THREE.RepeatWrapping;
      titaniumRoughMap.wrapT = THREE.RepeatWrapping;
      titaniumRoughMap.repeat.set(6, 1);
      titaniumRoughMap.anisotropy = 8;

      // B. 1024px Frosted Matte Graphite Rear Glass (Micro-Etched Silica Grain)
      const frostCanvas = document.createElement('canvas');
      frostCanvas.width = 512;
      frostCanvas.height = 512;
      const fCtx = frostCanvas.getContext('2d');
      const fImg = fCtx.createImageData(512, 512);
      for (let i = 0; i < fImg.data.length; i += 4) {
        const n = 138 + Math.floor((Math.random() - 0.5) * 30);
        fImg.data[i] = n;
        fImg.data[i + 1] = n;
        fImg.data[i + 2] = n;
        fImg.data[i + 3] = 255;
      }
      fCtx.putImageData(fImg, 0, 0);
      const frostedGlassMap = new THREE.CanvasTexture(frostCanvas);
      frostedGlassMap.wrapS = THREE.RepeatWrapping;
      frostedGlassMap.wrapT = THREE.RepeatWrapping;
      frostedGlassMap.repeat.set(4, 8);
      frostedGlassMap.anisotropy = 8;

      // C. Adaptive True Tone Flash Concentric Fresnel Micro-Lens Texture
      const flashCanvas = document.createElement('canvas');
      flashCanvas.width = 512;
      flashCanvas.height = 512;
      const flCtx = flashCanvas.getContext('2d');
      const flGrad = flCtx.createRadialGradient(256, 256, 12, 256, 256, 248);
      flGrad.addColorStop(0.0, '#fff9ec');
      flGrad.addColorStop(0.28, '#f0e2c8');
      flGrad.addColorStop(0.58, '#d2d4dc');
      flGrad.addColorStop(0.85, '#9ea2ac');
      flGrad.addColorStop(1.0, '#5a5d66');
      flCtx.fillStyle = flGrad;
      flCtx.fillRect(0, 0, 512, 512);

      flCtx.strokeStyle = 'rgba(255,255,255,0.34)';
      flCtx.lineWidth = 2.2;
      for (let r = 22; r < 240; r += 15) {
        flCtx.beginPath();
        flCtx.arc(256, 256, r, 0, Math.PI * 2);
        flCtx.stroke();
      }
      const flashMap = new THREE.CanvasTexture(flashCanvas);
      flashMap.colorSpace = THREE.SRGBColorSpace;
      flashMap.anisotropy = 8;

      // --- MATERIAL LIBRARY ---
      const materials = {
        titanium: new THREE.MeshPhysicalMaterial({
          color: 0x252528,
          metalness: 0.94,
          roughness: 1.0,
          roughnessMap: titaniumRoughMap,
          bumpMap: titaniumRoughMap,
          bumpScale: 0.0055,
          clearcoat: 0.12,
          clearcoatRoughness: 0.28,
          envMapIntensity: 1.45,
        }),
        titaniumChamfer: new THREE.MeshPhysicalMaterial({
          color: 0x3b3c42,
          metalness: 0.98,
          roughness: 0.14,
          clearcoat: 0.25,
          envMapIntensity: 1.9,
        }),
        antenna: new THREE.MeshPhysicalMaterial({
          color: 0x151519,
          metalness: 0.12,
          roughness: 0.68,
          envMapIntensity: 0.7,
        }),
        rearGlass: new THREE.MeshPhysicalMaterial({
          color: 0x2c2c30,
          metalness: 0.06,
          roughness: 0.56,
          roughnessMap: frostedGlassMap,
          bumpMap: frostedGlassMap,
          bumpScale: 0.003,
          clearcoat: 0.16,
          clearcoatRoughness: 0.42,
          envMapIntensity: 1.15,
        }),
        rearEmblem: new THREE.MeshPhysicalMaterial({
          color: 0x17171b,
          metalness: 0.48,
          roughness: 0.1,
          clearcoat: 0.92,
          envMapIntensity: 1.45,
        }),
        plateauRamp: new THREE.MeshPhysicalMaterial({
          color: 0x242429,
          metalness: 0.12,
          roughness: 0.28,
          clearcoat: 0.65,
          clearcoatRoughness: 0.16,
          envMapIntensity: 1.35,
        }),
        plateauBed: new THREE.MeshPhysicalMaterial({
          color: 0x141418,
          metalness: 0.18,
          roughness: 0.1,
          clearcoat: 0.95,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.5,
        }),
        frontBezel: new THREE.MeshPhysicalMaterial({
          color: 0x050507,
          metalness: 0.05,
          roughness: 0.08,
          clearcoat: 0.9,
          envMapIntensity: 1.15,
        }),
        coverGlass: new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          metalness: 0.0,
          roughness: 0.02,
          ior: 1.52,
          transparent: true,
          opacity: 0.075,
          clearcoat: 1.0,
          clearcoatRoughness: 0.018,
          reflectivity: 1.0,
          envMapIntensity: 1.55,
          depthWrite: false,
        }),
        lensAnodized: new THREE.MeshStandardMaterial({
          color: 0x0d0d11,
          metalness: 0.72,
          roughness: 0.36,
        }),
        lensBaffle: new THREE.MeshStandardMaterial({
          color: 0x040406,
          metalness: 0.15,
          roughness: 0.88,
        }),
        opticalCoatedGlass: new THREE.MeshPhysicalMaterial({
          color: 0x0b1022,
          metalness: 0.18,
          roughness: 0.025,
          ior: 1.52,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          iridescence: 0.9,
          iridescenceIOR: 1.38,
          iridescenceThicknessRange: [260, 440],
          envMapIntensity: 2.1,
        }),
        sapphireCover: new THREE.MeshPhysicalMaterial({
          color: 0xe6eeff,
          metalness: 0.02,
          roughness: 0.02,
          ior: 1.77,
          transparent: true,
          opacity: 0.15,
          clearcoat: 1.0,
          clearcoatRoughness: 0.015,
          envMapIntensity: 1.9,
          depthWrite: false,
        }),
        darkCavity: new THREE.MeshStandardMaterial({
          color: 0x030305,
          metalness: 0.1,
          roughness: 0.92,
        }),
        flash: new THREE.MeshPhysicalMaterial({
          map: flashMap,
          roughness: 0.16,
          metalness: 0.08,
          clearcoat: 0.92,
          clearcoatRoughness: 0.08,
        }),
        lidar: new THREE.MeshPhysicalMaterial({
          color: 0x05060a,
          roughness: 0.04,
          metalness: 0.12,
          clearcoat: 1.0,
          iridescence: 0.35,
          iridescenceIOR: 1.4,
          envMapIntensity: 1.6,
        }),
      };

      return {
        materials,
        dispose() {
          titaniumRoughMap.dispose();
          frostedGlassMap.dispose();
          flashMap.dispose();
          Object.values(materials).forEach((m) => m.dispose());
        },
      };
    }

    /* ==========================================================================
       2. TRUE HDR PROCEDURAL STUDIO PMREM ENVIRONMENT (createStudioEnvironment)
       ========================================================================== */
    function createGradientSoftboxTexture(innerColor, outerColor) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
      g.addColorStop(0.0, innerColor);
      g.addColorStop(0.55, innerColor);
      g.addColorStop(1.0, outerColor);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

export function createStudioEnvironment(renderer, mood = 'obsidian') {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(mood === 'softbox' ? 0x101016 : 0x050508);

      const softTex = createGradientSoftboxTexture('#ffffff', '#000000');

      const addSoftbox = (w, h, colorHex, intensity, pos, rot, useGrad = true) => {
        const geo = new THREE.PlaneGeometry(w, h);
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex).multiplyScalar(intensity),
          map: useGrad ? softTex : null,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(...pos);
        mesh.rotation.set(...rot);
        envScene.add(mesh);
      };

      if (mood === 'obsidian') {
        // Large overhead gradient softbox
        addSoftbox(28, 16, 0xf2f5ff, 2.6, [0, 18, 5], [Math.PI / 2, 0, 0]);
        // Warm-cool balanced top-left key
        addSoftbox(14, 20, 0xebf0ff, 2.2, [-15, 9, 13], [0.22, Math.PI / 3.4, 0]);
        // Tall razor-thin vertical silver rim strips (left & right flanks)
        addSoftbox(1.9, 30, 0xffffff, 4.4, [18, 1, -2], [0, -Math.PI / 2, 0], false);
        addSoftbox(1.8, 28, 0xdce6ff, 4.0, [-18, 1, -7], [0, Math.PI / 2.2, 0], false);
        // Rear grazing softbox for matte graphite back & camera rings
        addSoftbox(20, 11, 0xc8d2eb, 1.5, [4, 7, -18], [0.24, 0, 0]);
        // Low dark-gray bounce card so black titanium never crushes
        addSoftbox(28, 28, 0x2c2e38, 0.85, [0, -16, 0], [-Math.PI / 2, 0, 0]);
      } else if (mood === 'silverRim') {
        // High-contrast dramatic sculptural rim strips
        addSoftbox(22, 10, 0xe8eeff, 1.8, [0, 19, 2], [Math.PI / 2, 0, 0]);
        addSoftbox(1.4, 34, 0xffffff, 5.2, [16, 0, 2], [0, -Math.PI / 2.1, 0], false);
        addSoftbox(1.4, 34, 0xd4e2ff, 4.8, [-16, 0, -4], [0, Math.PI / 2.1, 0], false);
        addSoftbox(1.6, 26, 0xfff4e6, 3.6, [0, 14, -15], [0.65, 0, 0], false);
        addSoftbox(26, 26, 0x1e2028, 0.65, [0, -16, 0], [-Math.PI / 2, 0, 0]);
      } else {
        // Softbox Inspection: wide, even studio luminance for examining geometry
        addSoftbox(34, 24, 0xffffff, 3.0, [0, 18, 4], [Math.PI / 2, 0, 0]);
        addSoftbox(22, 24, 0xf2f4ff, 2.4, [-16, 6, 12], [0.15, Math.PI / 3, 0]);
        addSoftbox(22, 24, 0xf2f4ff, 2.4, [16, 6, 12], [0.15, -Math.PI / 3, 0]);
        addSoftbox(26, 18, 0xe6ecff, 2.2, [0, 6, -18], [0.18, 0, 0]);
        addSoftbox(30, 30, 0x454854, 1.1, [0, -16, 0], [-Math.PI / 2, 0, 0]);
      }

      const envRT = pmrem.fromScene(envScene, 0.032);
      pmrem.dispose();
      softTex.dispose();

      envScene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });

      return envRT;
    }

    /* ==========================================================================
       3. CUSTOM SWEPT CONTOURED TITANIUM FRAME & GEOMETRY HELPERS
       ========================================================================== */
    function createRoundedRectShape(w, h, r) {
      const shape = new THREE.Shape();
      const hw = w / 2;
      const hh = h / 2;
      const cr = Math.min(r, hw, hh);
      shape.moveTo(-hw + cr, -hh);
      shape.lineTo(hw - cr, -hh);
      shape.absarc(hw - cr, -hh + cr, cr, -Math.PI / 2, 0, false);
      shape.lineTo(hw, hh - cr);
      shape.absarc(hw - cr, hh - cr, cr, 0, Math.PI / 2, false);
      shape.lineTo(-hw + cr, hh);
      shape.absarc(-hw + cr, hh - cr, cr, Math.PI / 2, Math.PI, false);
      shape.lineTo(-hw, -hh + cr);
      shape.absarc(-hw + cr, -hh + cr, cr, Math.PI, Math.PI * 1.5, false);
      return shape;
    }

    function createPillShape(w, h) {
      return createRoundedRectShape(w, h, Math.min(w, h) / 2);
    }

    function applyPlanarUVs(geometry, width, height) {
      const pos = geometry.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uvs[i * 2] = (pos.getX(i) + width / 2) / width;
        uvs[i * 2 + 1] = (pos.getY(i) + height / 2) / height;
      }
      geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }

    /**
     * Generates a dense, continuous 2D rounded-rectangle perimeter path
     * with smooth outward unit normals and normalized arc-length parameter u.
     */
    function samplePerimeterPath(w, h, r, totalSamples = 280) {
      const shape = createRoundedRectShape(w, h, r);
      const pts = shape.getSpacedPoints(totalSamples);
      // Compute smooth outward normals via central difference
      const samples = [];
      let accumLen = 0;

      for (let i = 0; i < totalSamples; i++) {
        const curr = pts[i];
        const prev = pts[(i - 1 + totalSamples) % totalSamples];
        const next = pts[(i + 1) % totalSamples];

        if (i > 0) accumLen += curr.distanceTo(pts[i - 1]);

        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const tLen = Math.hypot(tx, ty) || 1;
        // Shape is CCW, so outward normal is (ty, -tx)
        const nx = ty / tLen;
        const ny = -tx / tLen;

        samples.push({ x: curr.x, y: curr.y, nx, ny, dist: accumLen });
      }
      const totalLen = accumLen + pts[0].distanceTo(pts[totalSamples - 1]);
      samples.forEach((s) => { s.u = s.dist / totalLen; });
      return { samples, totalLen };
    }

    /**
     * Sweeps a precision 2D titanium cross-section profile (flat brushed outer wall ->
     * micro-contoured beveled shoulders -> recessed front/rear glass seats) around the perimeter.
     */
    function buildSweptProfileGeometry(perimeterSamples, profile, startIdx = 0, endIdx = null, closedLoop = true, radialBias = 0) {
      const N = perimeterSamples.length;
      const P = profile.length;
      const count = closedLoop ? N + 1 : (endIdx - startIdx + 1);

      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i < count; i++) {
        const sIdx = closedLoop ? (i % N) : ((startIdx + i + N) % N);
        const s = perimeterSamples[sIdx];
        const u = closedLoop ? (i / N) : (i / Math.max(1, count - 1));

        for (let j = 0; j < P; j++) {
          const [rOff, z] = profile[j];
          const rTotal = rOff + radialBias;
          positions.push(s.x + s.nx * rTotal, s.y + s.ny * rTotal, z);
          uvs.push(u, j / (P - 1));
        }
      }

      for (let i = 0; i < count - 1; i++) {
        for (let j = 0; j < P - 1; j++) {
          const a = i * P + j;
          const b = (i + 1) * P + j;
          const c = (i + 1) * P + (j + 1);
          const d = i * P + (j + 1);
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    function buildTitaniumFrame(specs) {
      const { width, height, cornerRadius, halfT } = specs;
      const { samples } = samplePerimeterPath(width, height, cornerRadius, 288);

      // Precision 2D cross-section profile: [radialOffsetFromOuterWall, z]
      // Smoothly contoured shoulders transitioning into front (+halfT) and rear (-halfT) glass seats
      const profile = [
        [-0.18, -halfT + 0.008],
        [-0.11, -halfT + 0.004],
        [-0.075, -halfT + 0.012],
        [-0.042, -halfT + 0.032],
        [-0.018, -halfT + 0.068],
        [-0.004, -halfT + 0.115],
        [0.0,    -halfT + 0.175],
        [0.0,     0.0],
        [0.0,     halfT - 0.175],
        [-0.004,  halfT - 0.115],
        [-0.018,  halfT - 0.068],
        [-0.042,  halfT - 0.032],
        [-0.075,  halfT - 0.012],
        [-0.11,   halfT - 0.004],
        [-0.18,   halfT - 0.008],
      ];

      const frameGeo = buildSweptProfileGeometry(samples, profile, 0, null, true, 0);
      return { frameGeo, samples, profile };
    }

    /* ==========================================================================
       4. FUNCTIONAL SCREEN CONTROLLER & CUSTOM OLED WAKE-UP SHADER
       ========================================================================== */
export function createSmartphone(video) {
      const S = PHONE_SPECS;
      const pbr = createPBRMaterials();
      const M = pbr.materials;

      const group = new THREE.Group();
      group.name = 'TitaniumProSmartphone';

      // --- 1. CUSTOM SWEPT CONTOURED TITANIUM FRAME ---
      const { frameGeo, samples, profile } = buildTitaniumFrame(S);
      const frameMesh = new THREE.Mesh(frameGeo, M.titanium);
      frameMesh.name = 'SweptTitaniumFrame';
      group.add(frameMesh);

      // --- 2. 6 FLUSH POLYMER ANTENNA BANDS (Wrapped cleanly to frame profile) ---
      const findNearestSample = (tx, ty) => {
        let best = 0;
        let minD = Infinity;
        for (let i = 0; i < samples.length; i++) {
          const d = Math.hypot(samples[i].x - tx, samples[i].y - ty);
          if (d < minD) { minD = d; best = i; }
        }
        return best;
      };

      const antennaLocations = [
        [-S.halfW, S.halfH - 1.45],   // Top-left
        [-S.halfW, -S.halfH + 1.45],  // Bottom-left
        [S.halfW, S.halfH - 1.45],    // Top-right
        [S.halfW, -S.halfH + 1.45],   // Bottom-right
        [S.halfW - 1.55, S.halfH],    // Top-edge split
        [-S.halfW + 1.55, -S.halfH],  // Bottom-edge split
      ];

      antennaLocations.forEach(([ax, ay]) => {
        const idx = findNearestSample(ax, ay);
        const bandGeo = buildSweptProfileGeometry(samples, profile, idx - 1, idx + 1, false, 0.0028);
        const band = new THREE.Mesh(bandGeo, M.antenna);
        group.add(band);
      });

      // --- 3. MACHINED PHYSICAL BUTTONS WITH MICRO-RECESS SHADOW GAPS ---
      const addMachinedButton = (length, thickness, protrusion, xPos, yPos, isLeft) => {
        const btnGroup = new THREE.Group();
        btnGroup.position.set(xPos, yPos, 0);

        // Subtle dark perimeter recess groove
        const recessGeo = new THREE.ExtrudeGeometry(createPillShape(thickness + 0.055, length + 0.055), {
          depth: 0.015,
          bevelEnabled: false,
          curveSegments: 10,
        });
        recessGeo.rotateY(isLeft ? -Math.PI / 2 : Math.PI / 2);
        const recess = new THREE.Mesh(recessGeo, M.darkCavity);
        btnGroup.add(recess);

        // Chamfered brushed titanium cap
        const capGeo = new THREE.ExtrudeGeometry(createPillShape(thickness, length), {
          depth: protrusion,
          bevelEnabled: true,
          bevelThickness: 0.016,
          bevelSize: 0.014,
          bevelSegments: 5,
          curveSegments: 12,
        });
        capGeo.rotateY(isLeft ? -Math.PI / 2 : Math.PI / 2);
        const cap = new THREE.Mesh(capGeo, M.titaniumChamfer);
        btnGroup.add(cap);

        group.add(btnGroup);
      };

      // Left Rail (-X): Action, Volume Up, Volume Down
      addMachinedButton(0.66, 0.23, 0.058, -S.halfW + 0.004, 3.92, true);
      addMachinedButton(1.18, 0.23, 0.058, -S.halfW + 0.004, 2.58, true);
      addMachinedButton(1.18, 0.23, 0.058, -S.halfW + 0.004, 1.12, true);

      // Right Rail (+X): Power / Side Button
      addMachinedButton(1.78, 0.23, 0.058, S.halfW - 0.004, 2.28, false);

      // Right Rail (+X): Recessed Camera Control Sapphire Capacitive Pill
      const camCtrlGroup = new THREE.Group();
      camCtrlGroup.position.set(S.halfW - 0.002, -2.52, 0);

      const camBezelGeo = new THREE.ExtrudeGeometry(createPillShape(0.28, 1.52), {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 3,
        curveSegments: 12,
      });
      camBezelGeo.rotateY(Math.PI / 2);
      camCtrlGroup.add(new THREE.Mesh(camBezelGeo, M.titaniumChamfer));

      const camSapphireGeo = new THREE.ExtrudeGeometry(createPillShape(0.21, 1.42), {
        depth: 0.016,
        bevelEnabled: false,
        curveSegments: 12,
      });
      camSapphireGeo.rotateY(Math.PI / 2);
      camCtrlGroup.add(new THREE.Mesh(camSapphireGeo, M.frontBezel));
      group.add(camCtrlGroup);

      // --- 4. BOTTOM EDGE CRAFTSMANSHIP (USB-C, 4 Mic + 6 Speaker Holes, 2 Pentalobe Screws) ---
      const bottomGroup = new THREE.Group();
      bottomGroup.position.set(0, -S.halfH, 0);
      group.add(bottomGroup);

      // Chamfered metallic outer lip
      const usbcLipGeo = new THREE.ExtrudeGeometry(createPillShape(0.94, 0.34), {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 3,
        curveSegments: 14,
      });
      usbcLipGeo.rotateX(Math.PI / 2);
      const usbcLip = new THREE.Mesh(usbcLipGeo, M.titaniumChamfer);
      usbcLip.position.set(0, 0.01, 0);
      bottomGroup.add(usbcLip);

      // Deep dark interior USB-C cavity
      const usbcCavityGeo = new THREE.ExtrudeGeometry(createPillShape(0.86, 0.27), {
        depth: 0.16,
        bevelEnabled: false,
        curveSegments: 14,
      });
      usbcCavityGeo.rotateX(Math.PI / 2);
      const usbcCavity = new THREE.Mesh(usbcCavityGeo, M.darkCavity);
      usbcCavity.position.set(0, 0.15, 0);
      bottomGroup.add(usbcCavity);

      // Centered internal connector tongue with metallic edge rim
      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.055), M.titaniumChamfer);
      tongue.position.set(0, 0.06, 0);
      bottomGroup.add(tongue);

      // Two microscopic pentalobe security screws
      const screwGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.018, 15);
      [-0.76, 0.76].forEach((sx) => {
        const screw = new THREE.Mesh(screwGeo, M.titaniumChamfer);
        screw.position.set(sx, 0.002, 0);
        bottomGroup.add(screw);
      });

      // 4 Mic openings (left) + 6 Speaker openings (right)
      const holeGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.06, 14);
      [-1.24, -1.48, -1.72, -1.96, 1.24, 1.46, 1.68, 1.90, 2.12, 2.34].forEach((hx) => {
        const hole = new THREE.Mesh(holeGeo, M.darkCavity);
        hole.position.set(hx, 0.028, 0);
        bottomGroup.add(hole);
      });

      // --- 5. FRONT FACE (+Z): BEZEL, SEPARATE OLED SCREEN, DYNAMIC ISLAND, COVER GLASS ---
      const frontZ = S.halfT;
      const glassPlateShape = createRoundedRectShape(S.width - 0.16, S.height - 0.16, S.cornerRadius - 0.08);
      const glassPlateGeo = new THREE.ShapeGeometry(glassPlateShape, 24);

      // Uniform Matte-Black Ceramic Shield Bezel
      const bezelMesh = new THREE.Mesh(glassPlateGeo, M.frontBezel);
      bezelMesh.position.z = frontZ - 0.004;
      group.add(bezelMesh);

      // Separate Planar UV-Mapped OLED Display Mesh
      const texture = new THREE.VideoTexture(video);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      // Fill the screen without squeezing the film, and keep its own colours.
      const fit = Math.min(1, (S.screenW / S.screenH) / (video.videoWidth / video.videoHeight || 9 / 16));
      texture.repeat.x = fit;
      texture.offset.x = (1 - fit) / 2;
      const screenMaterial = new THREE.MeshBasicMaterial({ map: texture, color: 0xffffff, toneMapped: false });

      const screenGeo = new THREE.ShapeGeometry(createRoundedRectShape(S.screenW, S.screenH, S.screenR), 24);
      applyPlanarUVs(screenGeo, S.screenW, S.screenH);
      const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
      screenMesh.name = 'FunctionalDisplaySurface';
      screenMesh.userData.isScreen = true;
      screenMesh.position.z = frontZ + 0.002;
      group.add(screenMesh);

      // Dynamic Island Pill + Recessed TrueDepth Camera Lens + FaceID Sensor
      const diMesh = new THREE.Mesh(new THREE.ShapeGeometry(createPillShape(1.94, 0.56), 18), M.frontBezel);
      diMesh.position.set(0, S.halfH - 0.68, frontZ + 0.006);
      group.add(diMesh);

      const trueDepthLens = new THREE.Mesh(new THREE.CircleGeometry(0.135, 24), M.opticalCoatedGlass);
      trueDepthLens.position.set(0.54, S.halfH - 0.68, frontZ + 0.008);
      group.add(trueDepthLens);

      const faceIdDot = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), M.lidar);
      faceIdDot.position.set(-0.38, S.halfH - 0.68, frontZ + 0.008);
      group.add(faceIdDot);

      // Microscopic Earpiece Speaker Slit at Top Bezel Edge
      const earpiece = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.055), M.darkCavity);
      earpiece.position.set(0, S.halfH - 0.115, frontZ + 0.007);
      group.add(earpiece);

      // Crystal-Clear Optical Cover Glass Layer (Realistic depth & softbox reflection)
      const coverGlassMesh = new THREE.Mesh(glassPlateGeo, M.coverGlass);
      coverGlassMesh.name = 'CeramicShieldCoverGlass';
      coverGlassMesh.position.z = frontZ + 0.014;
      group.add(coverGlassMesh);

      // --- 6. SCULPTED REAR MATTE GRAPHITE GLASS & PRO CAMERA PLATEAU (-Z) ---
      const rearZ = -S.halfT;
      const rearGlassGeo = new THREE.ShapeGeometry(glassPlateShape, 24);
      rearGlassGeo.rotateY(Math.PI);
      const rearGlassMesh = new THREE.Mesh(rearGlassGeo, M.rearGlass);
      rearGlassMesh.position.z = rearZ + 0.004;
      group.add(rearGlassMesh);

      // Subtle Tone-on-Tone Glossy Center Rear Emblem (Toggleable)
      const rearEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.66, 36), M.rearEmblem);
      rearEmblem.rotation.y = Math.PI;
      rearEmblem.position.set(0, 0.32, rearZ - 0.001);
      group.add(rearEmblem);

      // Raised Sculpted Camera Plateau (Top-Left when viewing Rear from -Z -> +X, +Y)
      const plateauW = 3.48;
      const plateauH = 3.62;
      const plateauR = 0.86;
      const plateauX = S.halfW - plateauW / 2 - 0.34;
      const plateauY = S.halfH - plateauH / 2 - 0.34;

      // Outer Fillet Ramp
      const rampGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(plateauW, plateauH, plateauR), {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.09,
        bevelSize: 0.11,
        bevelSegments: 8,
        curveSegments: 22,
      });
      rampGeo.rotateY(Math.PI);
      const plateauRamp = new THREE.Mesh(rampGeo, M.plateauRamp);
      plateauRamp.position.set(plateauX, plateauY, rearZ - 0.002);
      group.add(plateauRamp);

      // Glossy Dark-Obsidian Stepped Inner Island Bed
      const bedGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(plateauW - 0.14, plateauH - 0.14, plateauR - 0.06), {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 4,
        curveSegments: 20,
      });
      bedGeo.rotateY(Math.PI);
      const plateauBed = new THREE.Mesh(bedGeo, M.plateauBed);
      plateauBed.position.set(plateauX, plateauY, rearZ - 0.175);
      group.add(plateauBed);

      // --- THREE INDIVIDUALLY ENGINEERED PRO CAMERA LENSES ---
      const plateauTopZ = rearZ - 0.235;

      const buildProCameraLens = (lx, ly, apertureRadius = 0.28) => {
        const lensGroup = new THREE.Group();
        lensGroup.position.set(lx, ly, plateauTopZ);
        lensGroup.rotation.x = -Math.PI / 2;

        // 1. Outer Machined Brushed Titanium Ring with Bright Silver Chamfered Rim
        const outerPts = [
          new THREE.Vector2(0.58, 0.0),
          new THREE.Vector2(0.75, 0.0),
          new THREE.Vector2(0.75, 0.17),
          new THREE.Vector2(0.71, 0.22),
          new THREE.Vector2(0.62, 0.22),
          new THREE.Vector2(0.58, 0.17),
        ];
        lensGroup.add(new THREE.Mesh(new THREE.LatheGeometry(outerPts, 52), M.titaniumChamfer));

        // 2. Recessed Dark Anodized Inner Step Ring
        const innerStep = new THREE.Mesh(
          new THREE.CylinderGeometry(0.58, 0.48, 0.12, 40, 1, true),
          M.lensAnodized
        );
        innerStep.position.y = 0.11;
        lensGroup.add(innerStep);

        // 3. Stepped Matte-Black Anti-Reflective Light-Baffle Rings
        for (let b = 0; b < 3; b++) {
          const rOut = 0.48 - b * 0.065;
          const rIn = rOut - 0.045;
          const baffle = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 36), M.lensBaffle);
          baffle.rotation.x = -Math.PI / 2;
          baffle.position.y = 0.075 - b * 0.022;
          lensGroup.add(baffle);
        }

        // Deep Sensor Cavity
        const cavity = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), M.darkCavity);
        cavity.rotation.x = -Math.PI / 2;
        cavity.position.y = 0.015;
        lensGroup.add(cavity);

        // 4. Curved Internal Multi-Element Iridescent Optical Glass Lens
        const opticElement = new THREE.Mesh(
          new THREE.SphereGeometry(apertureRadius * 1.25, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.34),
          M.opticalCoatedGlass
        );
        opticElement.position.y = -apertureRadius * 0.72;
        lensGroup.add(opticElement);

        // 5. Flush Outer Sapphire Cover Lens Glass
        const sapphire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.61, 0.61, 0.014, 40),
          M.sapphireCover
        );
        sapphire.position.y = 0.205;
        lensGroup.add(sapphire);

        group.add(lensGroup);
      };

      // Exact Pro Triangular Arrangement (Wide, Ultra-Wide, 5x Telephoto)
      buildProCameraLens(plateauX + 0.80, plateauY + 0.86, 0.30); // Main Wide
      buildProCameraLens(plateauX + 0.80, plateauY - 0.86, 0.27); // Ultra-Wide
      buildProCameraLens(plateauX - 0.78, plateauY + 0.0,  0.29); // 5x Telephoto

      // Adaptive True Tone Flash (Metallic Ring + Concentric Fresnel Diffuser)
      const flashRim = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 32), M.titaniumChamfer);
      flashRim.rotation.y = Math.PI;
      flashRim.position.set(plateauX - 0.78, plateauY + 1.12, plateauTopZ - 0.008);
      group.add(flashRim);

      const flashMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 32), M.flash);
      flashMesh.rotation.x = -Math.PI / 2;
      flashMesh.position.set(plateauX - 0.78, plateauY + 1.12, plateauTopZ - 0.002);
      group.add(flashMesh);

      // LiDAR Scanner
      const lidarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 32), M.lidar);
      lidarMesh.rotation.x = -Math.PI / 2;
      lidarMesh.position.set(plateauX - 0.78, plateauY - 1.12, plateauTopZ - 0.002);
      group.add(lidarMesh);

      // Rear Microphone Pinhole
      const rearMic = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), M.darkCavity);
      rearMic.rotation.y = Math.PI;
      rearMic.position.set(plateauX - 1.24, plateauY - 1.10, plateauTopZ - 0.008);
      group.add(rearMic);

      return {
        group,
        screenMesh,
        rearEmblem,
        screenMaterial,
        dispose() {
          texture.dispose();
          screenMaterial.dispose();
          pbr.dispose();
          group.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
          });
        },
      };
    }
