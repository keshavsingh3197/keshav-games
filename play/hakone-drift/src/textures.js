import * as THREE from 'three';

/**
 * High-resolution repeating 4-lane Japanese mountain highway asphalt texture.
 */
export function createRoadTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  // Base dark weathered asphalt (balanced mid-dark tone so sunset sheen pops)
  ctx.fillStyle = '#40444e';
  ctx.fillRect(0, 0, size, size);

  // Subtle tire wear tracks along 4 lanes
  const laneCenters = [size * 0.16, size * 0.36, size * 0.64, size * 0.84];
  for (const cx of laneCenters) {
    const g = ctx.createLinearGradient(cx - 70, 0, cx + 70, 0);
    g.addColorStop(0, 'rgba(18,20,25,0)');
    g.addColorStop(0.3, 'rgba(18,20,25,0.22)');
    g.addColorStop(0.5, 'rgba(26,28,34,0.08)');
    g.addColorStop(0.7, 'rgba(18,20,25,0.22)');
    g.addColorStop(1, 'rgba(18,20,25,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 75, 0, 150, size);
  }

  // Asphalt aggregate speckle noise
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 26;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle shoulder darkening
  const leftEdge = ctx.createLinearGradient(0, 0, 75, 0);
  leftEdge.addColorStop(0, 'rgba(12,13,18,0.5)');
  leftEdge.addColorStop(1, 'rgba(12,13,18,0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 75, size);

  const rightEdge = ctx.createLinearGradient(size, 0, size - 75, 0);
  rightEdge.addColorStop(0, 'rgba(12,13,18,0.5)');
  rightEdge.addColorStop(1, 'rgba(12,13,18,0)');
  ctx.fillStyle = rightEdge;
  ctx.fillRect(size - 75, 0, 75, size);

  // Outer solid white shoulder stripes
  ctx.fillStyle = '#e5e7ec';
  ctx.fillRect(58, 0, 14, size);
  ctx.fillRect(size - 72, 0, 14, size);

  // Outer dashed Japanese shoulder warning ticks
  ctx.fillStyle = 'rgba(235, 238, 245, 0.85)';
  for (let y = 0; y < size; y += 96) {
    ctx.fillRect(28, y + 12, 16, 46);
    ctx.fillRect(size - 44, y + 12, 16, 46);
  }

  // Double solid Japanese amber-yellow centerlines
  ctx.fillStyle = '#e29e21';
  ctx.fillRect(size / 2 - 17, 0, 11, size);
  ctx.fillRect(size / 2 + 6, 0, 11, size);

  // Dashed white inner lane dividers
  ctx.fillStyle = 'rgba(236, 239, 245, 0.9)';
  const divLeft = Math.floor(size * 0.275);
  const divRight = Math.floor(size * 0.725);
  for (let y = 0; y < size; y += 256) {
    ctx.fillRect(divLeft - 5, y + 24, 11, 128);
    ctx.fillRect(divRight - 5, y + 24, 11, 128);
  }

  // Tiny scattered autumn leaves near shoulders for Hakone atmosphere
  const leafColors = ['#d95322', '#e89624', '#b8291e', '#f2bd38'];
  for (let i = 0; i < 65; i++) {
    const onLeft = rand() > 0.5;
    const x = onLeft ? 8 + rand() * 88 : size - 96 + rand() * 88;
    const y = rand() * size;
    ctx.fillStyle = leafColors[Math.floor(rand() * leafColors.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + rand() * 3, 2 + rand() * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Roughness map (polished tire lines slightly glossier for sunset sheen)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 512, 512);
  for (const cx of laneCenters) {
    const sx = cx * 0.5;
    const rg = rctx.createLinearGradient(sx - 35, 0, sx + 35, 0);
    rg.addColorStop(0, 'rgba(130,130,130,0)');
    rg.addColorStop(0.5, 'rgba(115,115,115,0.65)');
    rg.addColorStop(1, 'rgba(130,130,130,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(sx - 40, 0, 80, 512);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 16;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  return { map, roughnessMap };
}

/**
 * Crisp Japanese license plate CanvasTexture (e.g. 湘南 330 / か 10-01).
 */
export function createJapanesePlateTexture(region = '湘南 330', kana = 'か', number = '10-01') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Metallic white plate background
  ctx.fillStyle = '#f2f3ee';
  ctx.fillRect(0, 0, 256, 128);

  // Thin dark border
  ctx.strokeStyle = '#1f2329';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  // Subtle green inner rim
  ctx.strokeStyle = '#1a5a32';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 236, 108);

  // Mounting bolts
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath();
  ctx.arc(46, 26, 5, 0, Math.PI * 2);
  ctx.arc(210, 26, 5, 0, Math.PI * 2);
  ctx.fill();

  // Top line: region + class code
  ctx.fillStyle = '#14552c';
  ctx.font = 'bold 26px "Yu Gothic", "Meiryo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(region, 128, 42);

  // Kana on left
  ctx.font = 'bold 30px "Yu Gothic", "Meiryo", sans-serif';
  ctx.fillText(kana, 38, 95);

  // Main digits
  ctx.font = 'bold 54px "Chakra Petch", sans-serif';
  ctx.fillText(number, 146, 103);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Authentic green Japanese expressway overhead sign.
 */
export function createHighwaySignTexture(jpTitle, enTitle, distText = '2.4 km') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  // Expressway green
  ctx.fillStyle = '#10623f';
  ctx.fillRect(0, 0, 512, 220);

  // Outer white reflective border
  ctx.strokeStyle = '#f2f5f3';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 200);

  // Route badge top-left
  ctx.fillStyle = '#e69d20';
  ctx.fillRect(28, 28, 66, 42);
  ctx.fillStyle = '#101418';
  ctx.font = 'bold 24px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('R1', 61, 57);

  // Japanese title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px "Yu Gothic", "Meiryo", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(jpTitle, 112, 74);

  // English subtitle
  ctx.fillStyle = '#d8ece2';
  ctx.font = '600 26px "Chakra Petch", sans-serif';
  ctx.fillText(enTitle, 112, 116);

  // Distance right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe58f';
  ctx.font = 'bold 26px "Chakra Petch", sans-serif';
  ctx.fillText(distText, 480, 116);

  // Lane downward arrows
  ctx.fillStyle = '#ffffff';
  for (const ax of [150, 360]) {
    ctx.fillRect(ax - 7, 138, 14, 34);
    ctx.beginPath();
    ctx.moveTo(ax - 22, 168);
    ctx.lineTo(ax + 22, 168);
    ctx.lineTo(ax, 196);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Start / Finish checkered banner texture.
 */
export function createStartBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#12151f';
  ctx.fillRect(0, 0, 1024, 160);

  // Checkered sides
  const sq = 20;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 10; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#161922';
      ctx.fillRect(col * sq, row * sq, sq, sq);
      ctx.fillRect(1024 - (col + 1) * sq, row * sq, sq, sq);
    }
  }

  // Center crimson accent bars
  ctx.fillStyle = '#ff542e';
  ctx.fillRect(204, 0, 616, 12);
  ctx.fillRect(204, 148, 616, 12);

  // Title text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 68px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAKONE DRIFT · 箱根', 512, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Soft radial sprite texture for smoke / spark / glow particles.
 */
export function createSoftParticleTexture(innerColor = 'rgba(255,255,255,1)', outerColor = 'rgba(255,255,255,0)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.4, innerColor.replace(',1)', ',0.65)'));
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural Sunset Hakone Sky Dome (GLSL shader with glowing sun & lit twilight clouds).
 */
export function createSunsetSkyDome(sunDirection) {
  const skyGeo = new THREE.SphereGeometry(1800, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldDir;
      uniform vec3 uSunDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);

        // Rich Japanese twilight sunset palette matching Hakone Skyline
        vec3 zenith = vec3(0.20, 0.23, 0.44);
        vec3 midSky = vec3(0.45, 0.44, 0.65);
        vec3 roseBand = vec3(0.92, 0.50, 0.46);
        vec3 goldHorizon = vec3(1.00, 0.74, 0.45);
        vec3 belowHorizon = vec3(0.28, 0.30, 0.46);

        vec3 col = mix(goldHorizon, roseBand, smoothstep(-0.02, 0.14, h));
        col = mix(col, midSky, smoothstep(0.12, 0.36, h));
        col = mix(col, zenith, smoothstep(0.32, 0.78, h));
        col = mix(belowHorizon, col, smoothstep(-0.12, 0.01, h));

        // Sun glow and disc
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += vec3(1.0, 0.58, 0.30) * pow(sunAmt, 5.0) * 0.55;
        col += vec3(1.0, 0.82, 0.52) * pow(sunAmt, 42.0) * 0.65;
        col += vec3(1.0, 0.96, 0.85) * smoothstep(0.9985, 0.9996, sunAmt) * 1.4;

        // Soft wispy layered sunset clouds
        if (dir.y > 0.015) {
          vec2 uv = dir.xz / (dir.y + 0.18);
          float c1 = fbm(uv * vec2(1.4, 2.8) + vec2(3.1, 1.7));
          float c2 = fbm(uv * vec2(3.1, 5.2) + vec2(7.4, 2.3));
          float cloudMask = smoothstep(0.46, 0.76, c1 * 0.72 + c2 * 0.28);
          cloudMask *= smoothstep(0.015, 0.12, dir.y) * smoothstep(0.75, 0.22, dir.y);

          vec3 cloudDark = vec3(0.34, 0.30, 0.47);
          vec3 cloudLit = mix(vec3(0.97, 0.54, 0.44), vec3(1.0, 0.80, 0.52), pow(sunAmt, 2.0));
          vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.38, 0.78, c2 + sunAmt * 0.45));
          col = mix(col, cloudCol, cloudMask * 0.72);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(skyGeo, skyMat);
}
