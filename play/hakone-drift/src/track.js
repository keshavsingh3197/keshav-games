import * as THREE from 'three';
import {
  createRoadTextures,
  createHighwaySignTexture,
  createStartBannerTexture
} from './textures.js';

/**
 * Builds the entire Hakone Japan Mountain Highway circuit, terrain, guardrails,
 * overhead signs, Torii gate, pine & autumn maple forests, distant mountains & Mt. Fuji.
 */
export function buildHakoneTrack(scene) {
  const ROAD_WIDTH = 18.6;
  const HALF_WIDTH = ROAD_WIDTH * 0.5;

  // Scenic ~2.2km closed loop around Hakone mountain ridges.
  // Carefully crafted non-self-intersecting control points with sweeping curves & elevation.
  const controlPts = [
    new THREE.Vector3(0, 34, 0),          // 0: Start straight (Fuji Overlook)
    new THREE.Vector3(16, 36, -110),      // 1: Gentle sweeping right curve
    new THREE.Vector3(82, 41, -215),      // 2: Sweeping overlook crest
    new THREE.Vector3(195, 45, -280),     // 3: High ridge
    new THREE.Vector3(315, 42, -255),     // 4: Taikanzan bend
    new THREE.Vector3(390, 34, -155),     // 5: Sweeping descent
    new THREE.Vector3(365, 25, -25),      // 6: Maple S-bend entry
    new THREE.Vector3(270, 21, 55),       // 7: Inner valley S-curve
    new THREE.Vector3(310, 24, 175),      // 8: Ashinoko sweeping arc
    new THREE.Vector3(225, 29, 285),      // 9: Lake hairpin exit
    new THREE.Vector3(85, 32, 310),       // 10: Back stretch
    new THREE.Vector3(-48, 28, 255),      // 11: Torii approach
    new THREE.Vector3(-82, 27, 138),      // 12: Final sweeping bend
    new THREE.Vector3(-34, 31, 62),       // 13: Re-align onto main straight
  ];

  const curve = new THREE.CatmullRomCurve3(controlPts, true, 'catmullrom', 0.45);
  const SAMPLES = 440;
  const spacedPoints = curve.getSpacedPoints(SAMPLES);
  // getSpacedPoints(N) returns N+1 points with last == first; keep N unique samples
  const pts = spacedPoints.slice(0, SAMPLES);

  const worldUp = new THREE.Vector3(0, 1, 0);
  const samples = [];
  let totalLength = 0;

  const zoneNames = [
    { end: 0.14, name: 'FUJI OVERLOOK' },
    { end: 0.30, name: 'TAIKANZAN RIDGE' },
    { end: 0.48, name: 'MAPLE TOUGE' },
    { end: 0.66, name: 'ASHINOKO HAIRPIN' },
    { end: 0.84, name: 'TORII STRAIGHT' },
    { end: 1.01, name: 'HAKONE SKYLINE' }
  ];

  for (let i = 0; i < SAMPLES; i++) {
    const prev = pts[(i - 1 + SAMPLES) % SAMPLES];
    const curr = pts[i];
    const next = pts[(i + 1) % SAMPLES];

    if (i > 0) {
      totalLength += curr.distanceTo(pts[i - 1]);
    }

    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    // Right-hand rule: tangent x worldUp = right vector when looking along tangent
    const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, tangent).normalize();

    // Estimate horizontal curvature for AI speed & subtle visual feedback
    const tPrev = new THREE.Vector3().subVectors(curr, prev).setY(0).normalize();
    const tNext = new THREE.Vector3().subVectors(next, curr).setY(0).normalize();
    const crossY = tPrev.x * tNext.z - tPrev.z * tNext.x;

    samples.push({
      index: i,
      pos: curr.clone(),
      tangent,
      right,
      up,
      s: totalLength,
      curvature: crossY,
      zone: 'FUJI OVERLOOK'
    });
  }
  // Add closing segment length
  totalLength += pts[0].distanceTo(pts[SAMPLES - 1]);

  for (let i = 0; i < SAMPLES; i++) {
    const frac = samples[i].s / totalLength;
    samples[i].u = frac;
    const z = zoneNames.find((zn) => frac <= zn.end);
    samples[i].zone = z ? z.name : 'FUJI OVERLOOK';
  }

  const trackGroup = new THREE.Group();
  scene.add(trackGroup);

  // 1. Road Surface Mesh (textured asphalt ribbon)
  const { map: roadMap, roughnessMap: roadRough } = createRoadTextures();
  const roadPos = [];
  const roadNorm = [];
  const roadUV = [];
  const roadIdx = [];

  for (let i = 0; i <= SAMPLES; i++) {
    const sp = samples[i % SAMPLES];
    const sDist = i === SAMPLES ? totalLength : sp.s;
    const vCoord = sDist / 16.0;

    const leftPt = sp.pos.clone().addScaledVector(sp.right, -HALF_WIDTH);
    const rightPt = sp.pos.clone().addScaledVector(sp.right, HALF_WIDTH);

    roadPos.push(leftPt.x, leftPt.y, leftPt.z);
    roadPos.push(rightPt.x, rightPt.y, rightPt.z);
    roadNorm.push(sp.up.x, sp.up.y, sp.up.z);
    roadNorm.push(sp.up.x, sp.up.y, sp.up.z);
    roadUV.push(0, vCoord);
    roadUV.push(1, vCoord);

    if (i < SAMPLES) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      roadIdx.push(a, b, c, b, d, c);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNorm, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
  roadGeo.setIndex(roadIdx);

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadMap,
    roughnessMap: roadRough,
    roughness: 0.78,
    metalness: 0.08
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  trackGroup.add(roadMesh);

  // 2. Elevated Concrete Deck & Side Curbs + Steel W-Beam Guardrails
  const buildSideRibbon = (offsetX, yBottom, yTop, color, metalness, roughness, flipNormals = false) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const sp = samples[i % SAMPLES];
      const base = sp.pos.clone().addScaledVector(sp.right, offsetX);
      const pBot = base.clone().addScaledVector(sp.up, yBottom);
      const pTop = base.clone().addScaledVector(sp.up, yTop);
      pos.push(pBot.x, pBot.y, pBot.z, pTop.x, pTop.y, pTop.z);
      if (i < SAMPLES) {
        const a = i * 2;
        if (flipNormals) {
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        } else {
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Concrete bridge skirts & raised curb shoulders
  trackGroup.add(buildSideRibbon(-(HALF_WIDTH + 0.35), -2.4, 0.28, 0x6f7480, 0.08, 0.85, false));
  trackGroup.add(buildSideRibbon(HALF_WIDTH + 0.35, -2.4, 0.28, 0x6f7480, 0.08, 0.85, true));

  // Top curb ledges
  const buildCurbTop = (innerX, outerX, yHeight) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const sp = samples[i % SAMPLES];
      const p1 = sp.pos.clone().addScaledVector(sp.right, innerX).addScaledVector(sp.up, yHeight);
      const p2 = sp.pos.clone().addScaledVector(sp.right, outerX).addScaledVector(sp.up, yHeight);
      pos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      if (i < SAMPLES) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ color: 0x898f9b, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide })
    );
    mesh.receiveShadow = true;
    return mesh;
  };
  trackGroup.add(buildCurbTop(-HALF_WIDTH, -(HALF_WIDTH + 0.45), 0.24));
  trackGroup.add(buildCurbTop(HALF_WIDTH, HALF_WIDTH + 0.45, 0.24));

  // W-beam silver steel guardrails (both sides)
  trackGroup.add(buildSideRibbon(-(HALF_WIDTH + 0.16), 0.56, 0.96, 0xbec5d1, 0.55, 0.38, false));
  trackGroup.add(buildSideRibbon(HALF_WIDTH + 0.16, 0.56, 0.96, 0xbec5d1, 0.55, 0.38, true));

  // Instanced guardrail posts & glowing amber roadside reflectors
  const postGeo = new THREE.BoxGeometry(0.14, 1.08, 0.14);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x7b828e, metalness: 0.45, roughness: 0.5 });
  const refGeo = new THREE.BoxGeometry(0.11, 0.22, 0.08);
  const refMat = new THREE.MeshStandardMaterial({
    color: 0xff8c1a,
    emissive: 0xff6200,
    emissiveIntensity: 1.5,
    roughness: 0.2
  });

  const postStride = 2;
  const postCount = Math.floor(SAMPLES / postStride) * 2;
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
  const refInst = new THREE.InstancedMesh(refGeo, refMat, Math.floor(postCount / 2) + 2);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  let rIdx = 0;

  for (let i = 0; i < SAMPLES; i += postStride) {
    const sp = samples[i];
    const yaw = Math.atan2(sp.tangent.x, sp.tangent.z);
    for (const side of [-1, 1]) {
      const p = sp.pos
        .clone()
        .addScaledVector(sp.right, side * (HALF_WIDTH + 0.24))
        .addScaledVector(sp.up, 0.54);
      dummy.position.copy(p);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if (pIdx < postCount) postInst.setMatrixAt(pIdx++, dummy.matrix);

      if (i % (postStride * 2) === 0 && rIdx < refInst.count) {
        dummy.position.copy(
          sp.pos
            .clone()
            .addScaledVector(sp.right, side * (HALF_WIDTH + 0.15))
            .addScaledVector(sp.up, 1.12)
        );
        dummy.updateMatrix();
        refInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
  }
  postInst.instanceMatrix.needsUpdate = true;
  refInst.instanceMatrix.needsUpdate = true;
  trackGroup.add(postInst, refInst);

  // Viaduct concrete support piers under elevated outer edge
  const pierGeo = new THREE.BoxGeometry(2.6, 52, 2.2);
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x676b78, roughness: 0.9 });
  const pierStep = 14;
  const pierInst = new THREE.InstancedMesh(pierGeo, pierMat, Math.ceil(SAMPLES / pierStep));
  let pierIdx = 0;
  for (let i = 0; i < SAMPLES; i += pierStep) {
    const sp = samples[i];
    dummy.position.set(sp.pos.x, sp.pos.y - 27.5, sp.pos.z);
    dummy.rotation.set(0, Math.atan2(sp.tangent.x, sp.tangent.z), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pierInst.setMatrixAt(pierIdx++, dummy.matrix);
  }
  pierInst.instanceMatrix.needsUpdate = true;
  trackGroup.add(pierInst);

  // 3. Start/Finish Gantry with Live Race Lights (placed cleanly at start line behind showcase grid)
  const startLights = [];
  {
    const sp = samples[SAMPLES - 1]; // Clean start/finish line arch
    const gantry = new THREE.Group();
    gantry.position.copy(sp.pos);
    gantry.rotation.y = Math.atan2(sp.tangent.x, sp.tangent.z);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x262a34, metalness: 0.65, roughness: 0.35 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10.5, 0.9), pillarMat);
    leftPillar.position.set(-(HALF_WIDTH + 0.9), 5.2, 0);
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = HALF_WIDTH + 0.9;

    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 2.8, 1.8, 1.0), pillarMat);
    beam.position.set(0, 9.6, 0);

    const bannerTex = createStartBannerTexture();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.4,
      emissive: 0x221008,
      emissiveIntensity: 0.4
    });
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 1.4, 2.3), bannerMat);
    bannerFront.position.set(0, 9.6, 0.53);
    const bannerBack = bannerFront.clone();
    bannerBack.rotation.y = Math.PI;
    bannerBack.position.z = -0.53;

    // 4 race signal light pods underneath the arch
    for (let k = 0; k < 4; k++) {
      const pod = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0x331111,
          emissive: 0xff2211,
          emissiveIntensity: 0.1
        })
      );
      pod.position.set(-2.7 + k * 1.8, 8.2, 0.55);
      gantry.add(pod);
      startLights.push(pod);
    }

    gantry.add(leftPillar, rightPillar, beam, bannerFront, bannerBack);
    trackGroup.add(gantry);
  }

  // 4. Japanese Expressway Overhead Green Signs (visible right from the start!)
  const signConfigs = [
    { idx: 18, jp: '箱根 芦ノ湖', en: 'Hakone · Lake Ashi', dist: '2.1 km' },
    { idx: 112, jp: '大観山展望', en: 'Taikanzan Pass', dist: '1.6 km' },
    { idx: 225, jp: 'もみじ峠', en: 'Maple Touge', dist: '1.1 km' },
    { idx: 350, jp: '富士山展望', en: 'Fuji Overlook', dist: '0.5 km' }
  ];
  const signPoleMat = new THREE.MeshStandardMaterial({ color: 0xa4acb8, metalness: 0.55, roughness: 0.4 });
  for (const sc of signConfigs) {
    const sp = samples[sc.idx % SAMPLES];
    const g = new THREE.Group();
    g.position.copy(sp.pos);
    g.rotation.y = Math.atan2(sp.tangent.x, sp.tangent.z);

    // L-shaped cantilever gantry anchored on the RIGHT mountainside (negative local X when aligned to tangent)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 9.2, 10), signPoleMat);
    pole.position.set(-(HALF_WIDTH + 1.0), 4.6, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 12.2, 8), signPoleMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-(HALF_WIDTH - 4.8), 8.2, 0);

    const sTex = createHighwaySignTexture(sc.jp, sc.en, sc.dist);
    const signFaceMat = new THREE.MeshStandardMaterial({
      map: sTex,
      emissiveMap: sTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.35,
      metalness: 0.1
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 3.1, 0.18),
      [signPoleMat, signPoleMat, signPoleMat, signPoleMat, signFaceMat, signFaceMat]
    );
    board.position.set(-(HALF_WIDTH - 6.8), 8.2, 0);
    g.add(pole, arm, board);
    trackGroup.add(g);
  }

  // 5. Iconic Vermilion Japanese Torii Gate Landmark on the ridge!
  {
    const sp = samples[368];
    const torii = new THREE.Group();
    const pos = sp.pos.clone().addScaledVector(sp.right, 16.5).addScaledVector(sp.up, -0.5);
    torii.position.copy(pos);
    torii.rotation.y = Math.atan2(sp.tangent.x, sp.tangent.z) + Math.PI * 0.42;

    const redMat = new THREE.MeshStandardMaterial({ color: 0xc92a1d, roughness: 0.52, metalness: 0.08 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.6 });

    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 13.5, 12), redMat);
    p1.position.set(-4.6, 6.75, 0);
    const p2 = p1.clone();
    p2.position.x = 4.6;

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.5, 12), darkMat);
    base1.position.set(-4.6, 0.75, 0);
    const base2 = base1.clone();
    base2.position.x = 4.6;

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.1, 1.3), redMat);
    topBeam.position.set(0, 13.4, 0);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.48, 1.5), darkMat);
    topCap.position.set(0, 14.1, 0);

    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.75, 0.85), redMat);
    subBeam.position.set(0, 10.6, 0);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.3), darkMat);
    plaque.position.set(0, 12.0, 0);

    torii.add(p1, p2, base1, base2, topBeam, topCap, subBeam, plaque);
    trackGroup.add(torii);
  }

  // 6. Japanese Roadside Utility Poles & Warm Twilight Streetlamps
  const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 10.2, 8);
  const lampHeadGeo = new THREE.BoxGeometry(1.8, 0.22, 0.48);
  const lampBulbGeo = new THREE.BoxGeometry(1.1, 0.14, 0.36);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9b3d,
    emissiveIntensity: 2.2
  });
  const lampStep = 11;
  const lampCount = Math.ceil(SAMPLES / lampStep);
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, signPoleMat, lampCount);
  const lampHeads = new THREE.InstancedMesh(lampHeadGeo, signPoleMat, lampCount);
  const lampBulbs = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, lampCount);
  let lIdx = 0;

  for (let i = 6; i < SAMPLES; i += lampStep) {
    const sp = samples[i];
    const yaw = Math.atan2(sp.tangent.x, sp.tangent.z);
    const side = 1; // right mountainside
    const base = sp.pos.clone().addScaledVector(sp.right, side * (HALF_WIDTH + 1.05));

    dummy.position.set(base.x, base.y + 5.1, base.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    if (lIdx < lampCount) {
      lampPoles.setMatrixAt(lIdx, dummy.matrix);

      const armPos = base.clone().addScaledVector(sp.right, -0.95 * side);
      dummy.position.set(armPos.x, base.y + 10.1, armPos.z);
      dummy.updateMatrix();
      lampHeads.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(armPos.x, base.y + 9.95, armPos.z);
      dummy.updateMatrix();
      lampBulbs.setMatrixAt(lIdx, dummy.matrix);
      lIdx++;
    }
  }
  lampPoles.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  lampBulbs.instanceMatrix.needsUpdate = true;
  trackGroup.add(lampPoles, lampHeads, lampBulbs);

  // 7. Sculpted Hakone Mountain Terrain (strictly sculpted below road corridor so ZERO clipping!)
  // Center of track roughly around (150, 0, 20)
  const terrainGeo = new THREE.PlaneGeometry(1900, 1900, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);

  const cValley = new THREE.Color(0x28363a);
  const cForest = new THREE.Color(0x2d432e);
  const cAutumn = new THREE.Color(0x523b2c);
  const cRock = new THREE.Color(0x4a4d5c);
  const tmpCol = new THREE.Color();

  // Sample subset for fast terrain shaping
  const coarseSamples = [];
  for (let i = 0; i < SAMPLES; i += 2) coarseSamples.push(samples[i]);

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i) + 155;
    const z = tPos.getZ(i) + 25;
    tPos.setX(i, x);
    tPos.setZ(i, z);

    // Find nearest track sample
    let minD2 = Infinity;
    let near = coarseSamples[0];
    for (let j = 0; j < coarseSamples.length; j++) {
      const sp = coarseSamples[j];
      const dx = x - sp.pos.x;
      const dz = z - sp.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) {
        minD2 = d2;
        near = sp;
      }
    }
    const dist = Math.sqrt(minD2);
    const signedSide = (x - near.pos.x) * near.right.x + (z - near.pos.z) * near.right.z;

    // Natural multi-frequency mountain undulation
    const ridgeNoise =
      Math.sin(x * 0.009) * Math.cos(z * 0.008) * 32 +
      Math.sin(x * 0.022 + z * 0.017) * 14 +
      Math.cos(x * 0.045 - z * 0.039) * 5;

    // Right side rises into mountain slopes; left side drops into scenic Fuji valley!
    let targetY;
    if (dist < 14.5) {
      // Strictly below road deck
      targetY = near.pos.y - 2.3;
    } else {
      const blend = Math.min(1, (dist - 14.5) / 55);
      const smoothBlend = blend * blend * (3 - 2 * blend);
      const slopeDir = signedSide > 0 ? 1 : -1;
      const naturalY =
        near.pos.y -
        2.3 +
        (slopeDir > 0
          ? Math.min(82, (dist - 14.5) * 0.42) + ridgeNoise * 0.65
          : -Math.min(58, (dist - 14.5) * 0.34) + ridgeNoise * 0.45);
      // Distant rising mountain perimeter
      const radFromCenter = Math.hypot(x - 155, z - 25);
      const outerBoost = Math.max(0, (radFromCenter - 490) * 0.28);
      targetY = THREE.MathUtils.lerp(near.pos.y - 2.3, naturalY + outerBoost, smoothBlend);
    }

    tPos.setY(i, targetY);

    // Vertex coloration by elevation and slope
    if (targetY < 5) {
      tmpCol.copy(cValley);
    } else if (targetY < 48) {
      tmpCol.copy(cForest).lerp(cAutumn, (Math.sin(x * 0.03 + z * 0.025) * 0.5 + 0.5) * 0.45);
    } else {
      tmpCol.copy(cAutumn).lerp(cRock, Math.min(1, (targetY - 48) / 55));
    }
    tColors[i * 3] = tmpCol.r;
    tColors[i * 3 + 1] = tmpCol.g;
    tColors[i * 3 + 2] = tmpCol.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: true
    })
  );
  terrainMesh.receiveShadow = true;
  trackGroup.add(terrainMesh);

  // Scenic Lake Ashi shimmering twilight water plane in the valley
  const lakeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({
      color: 0x263959,
      roughness: 0.22,
      metalness: 0.55
    })
  );
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(155, -24, 25);
  trackGroup.add(lakeMesh);

  // 8. Distant Layered Mountain Silhouettes & Iconic Snow-Capped Mount Fuji!
  const distantGroup = new THREE.Group();
  const ridgeMatFar = new THREE.MeshStandardMaterial({
    color: 0x3b446e,
    roughness: 0.95,
    flatShading: true
  });
  const ridgeMatMid = new THREE.MeshStandardMaterial({
    color: 0x323b5e,
    roughness: 0.95,
    flatShading: true
  });

  // Ring of distant mountain peaks
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const dist = 880 + (i % 3) * 140;
    const h = 160 + ((i * 73) % 140);
    const r = 180 + ((i * 51) % 130);
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      i % 2 === 0 ? ridgeMatFar : ridgeMatMid
    );
    peak.position.set(155 + Math.cos(ang) * dist, h * 0.35 - 25, 25 + Math.sin(ang) * dist);
    peak.rotation.y = i * 0.7;
    distantGroup.add(peak);
  }

  // Mount Fuji perched majestically in the open sunset valley gap to the front-left of Start Overlook!
  {
    const fujiGroup = new THREE.Group();
    fujiGroup.position.set(-410, -28, -1120);

    const fujiBase = new THREE.Mesh(
      new THREE.CylinderGeometry(46, 390, 325, 22, 1),
      new THREE.MeshStandardMaterial({ color: 0x454f7d, roughness: 0.9, flatShading: true })
    );
    fujiBase.position.y = 162;

    // Snow-capped upper volcanic cone catching warm pink-gold sunset light
    const fujiSnow = new THREE.Mesh(
      new THREE.CylinderGeometry(45, 166, 118, 22, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffece3,
        emissive: 0x8a4c44,
        emissiveIntensity: 0.34,
        roughness: 0.62,
        flatShading: true
      })
    );
    fujiSnow.position.y = 268;

    fujiGroup.add(fujiBase, fujiSnow);
    distantGroup.add(fujiGroup);
  }
  trackGroup.add(distantGroup);

  // 9. Instanced Evergreen Pines & Vibrant Autumn Japanese Maples (850+ trees at ~5 draw calls!)
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453123, roughness: 0.95 });
  const pineCone1 = new THREE.ConeGeometry(2.6, 6.2, 7);
  const pineCone2 = new THREE.ConeGeometry(1.9, 5.2, 7);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x25492b, roughness: 0.88, flatShading: true });

  const mapleCrownGeo = new THREE.DodecahedronGeometry(2.5, 1);
  const mapleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true });

  const pinePlacements = [];
  const maplePlacements = [];
  let tSeed = 4242;
  const trand = () => {
    tSeed = (tSeed * 16807) % 2147483647;
    return (tSeed - 1) / 2147483646;
  };

  for (let i = 0; i < SAMPLES; i++) {
    const sp = samples[i];
    // Place 2-3 trees per sample outside the guardrail (especially rich on the right slope + selective left)
    const countHere = i % 2 === 0 ? 3 : 2;
    for (let k = 0; k < countHere; k++) {
      // Keep the left side of Fuji Overlook (samples 0..45) sparser so sunset & Fuji view stays wide open!
      const isOverlook = i < 50 || i > 410;
      const side = isOverlook ? (trand() < 0.82 ? 1 : -1) : (trand() < 0.62 ? 1 : -1);
      const lat = HALF_WIDTH + 4.8 + trand() * 58;
      const px = sp.pos.x + sp.right.x * side * lat + (trand() - 0.5) * 5;
      const pz = sp.pos.z + sp.right.z * side * lat + (trand() - 0.5) * 5;

      // Reject if too close to ANY other segment of the track!
      let tooClose = false;
      for (let j = 0; j < coarseSamples.length; j += 2) {
        const cs = coarseSamples[j];
        const dx = px - cs.pos.x;
        const dz = pz - cs.pos.z;
        if (dx * dx + dz * dz < (HALF_WIDTH + 3.6) ** 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      // Approximate terrain height near tree
      const py =
        sp.pos.y -
        1.5 +
        (side > 0 ? Math.min(26, (lat - HALF_WIDTH) * 0.34) : -Math.min(24, (lat - HALF_WIDTH) * 0.28));

      const scale = 0.85 + trand() * 1.05;
      const isMaple = trand() < 0.44;
      const item = { x: px, y: py, z: pz, scale, rot: trand() * Math.PI * 2 };
      if (isMaple) maplePlacements.push(item);
      else pinePlacements.push(item);
    }
  }

  // Build pine InstancedMeshes (3-tier cedar silhouettes with rich forest tones)
  const pineCone3 = new THREE.ConeGeometry(1.3, 4.0, 7);
  const pTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePlacements.length);
  const pLower = new THREE.InstancedMesh(pineCone1, pineMat, pinePlacements.length);
  const pMid = new THREE.InstancedMesh(pineCone2, pineMat, pinePlacements.length);
  const pUpper = new THREE.InstancedMesh(pineCone3, pineMat, pinePlacements.length);
  const pColor = new THREE.Color();

  pinePlacements.forEach((t, idx) => {
    dummy.position.set(t.x, t.y + 2.0 * t.scale, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(t.x, t.y + 5.2 * t.scale, t.z);
    dummy.updateMatrix();
    pLower.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(t.x, t.y + 8.3 * t.scale, t.z);
    dummy.rotation.set(0, t.rot + 0.5, 0);
    dummy.updateMatrix();
    pMid.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(t.x, t.y + 11.1 * t.scale, t.z);
    dummy.rotation.set(0, t.rot + 1.0, 0);
    dummy.updateMatrix();
    pUpper.setMatrixAt(idx, dummy.matrix);

    pColor.setHSL(0.32 + (idx % 7) * 0.01, 0.42, 0.26 + (idx % 5) * 0.03);
    pLower.setColorAt(idx, pColor);
    pMid.setColorAt(idx, pColor.clone().multiplyScalar(1.1));
    pUpper.setColorAt(idx, pColor.clone().multiplyScalar(1.22));
  });
  pTrunks.instanceMatrix.needsUpdate = true;
  pLower.instanceMatrix.needsUpdate = true;
  pMid.instanceMatrix.needsUpdate = true;
  pUpper.instanceMatrix.needsUpdate = true;
  if (pLower.instanceColor) pLower.instanceColor.needsUpdate = true;
  if (pMid.instanceColor) pMid.instanceColor.needsUpdate = true;
  if (pUpper.instanceColor) pUpper.instanceColor.needsUpdate = true;
  trackGroup.add(pTrunks, pLower, pMid, pUpper);

  // Build autumn Japanese maple InstancedMeshes (crimson, scarlet, burnt orange, golden yellow!)
  const mTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, maplePlacements.length);
  const mCrowns = new THREE.InstancedMesh(mapleCrownGeo, mapleMat, maplePlacements.length);
  const mSubCrowns = new THREE.InstancedMesh(mapleCrownGeo, mapleMat, maplePlacements.length);
  const autumnPalette = [0xdc3b24, 0xeb671f, 0xf29c26, 0xf2be33, 0xb82424, 0x568232];

  maplePlacements.forEach((t, idx) => {
    dummy.position.set(t.x, t.y + 1.8 * t.scale, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    mTrunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(t.x, t.y + 5.1 * t.scale, t.z);
    dummy.scale.set(t.scale * 1.15, t.scale * 0.85, t.scale * 1.15);
    dummy.updateMatrix();
    mCrowns.setMatrixAt(idx, dummy.matrix);

    // Offset second foliage puff for lush organic Japanese maple crown silhouette
    dummy.position.set(
      t.x + Math.cos(t.rot) * 1.4 * t.scale,
      t.y + 6.4 * t.scale,
      t.z + Math.sin(t.rot) * 1.4 * t.scale
    );
    dummy.scale.set(t.scale * 0.82, t.scale * 0.72, t.scale * 0.82);
    dummy.updateMatrix();
    mSubCrowns.setMatrixAt(idx, dummy.matrix);

    const col = new THREE.Color(autumnPalette[idx % autumnPalette.length]);
    mCrowns.setColorAt(idx, col);
    mSubCrowns.setColorAt(idx, col.clone().multiplyScalar(1.15));
  });
  mTrunks.instanceMatrix.needsUpdate = true;
  mCrowns.instanceMatrix.needsUpdate = true;
  mSubCrowns.instanceMatrix.needsUpdate = true;
  if (mCrowns.instanceColor) mCrowns.instanceColor.needsUpdate = true;
  if (mSubCrowns.instanceColor) mSubCrowns.instanceColor.needsUpdate = true;
  trackGroup.add(mTrunks, mCrowns, mSubCrowns);

  /**
   * Fast continuous spline projection from any world (x, z) point.
   * Returns exact interpolated road center, tangent, right, up, lateral offset, s, u, and zone!
   */
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _p = new THREE.Vector3();
  const _t = new THREE.Vector3();
  const _r = new THREE.Vector3();
  const _u = new THREE.Vector3();

  function sampleAt(worldPos, hintIndex = -1) {
    let bestIdx = 0;
    let bestD2 = Infinity;

    if (hintIndex >= 0) {
      // Search ±22 samples around hint first for ultra-fast O(1) lookup
      for (let off = -22; off <= 22; off++) {
        const idx = (hintIndex + off + SAMPLES) % SAMPLES;
        const sp = samples[idx];
        const dx = worldPos.x - sp.pos.x;
        const dz = worldPos.z - sp.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = idx;
        }
      }
    }

    // Fallback global search if car jumped far away
    if (hintIndex < 0 || bestD2 > 1800) {
      bestD2 = Infinity;
      for (let i = 0; i < SAMPLES; i++) {
        const sp = samples[i];
        const dx = worldPos.x - sp.pos.x;
        const dz = worldPos.z - sp.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
    }

    // Project onto segment [bestIdx-1, bestIdx] vs [bestIdx, bestIdx+1]
    const sCurr = samples[bestIdx];
    const sNext = samples[(bestIdx + 1) % SAMPLES];
    const sPrev = samples[(bestIdx - 1 + SAMPLES) % SAMPLES];

    // Check forward projection along bestIdx -> bestIdx+1
    _a.subVectors(sNext.pos, sCurr.pos);
    const lenSqF = _a.lengthSq() || 1;
    let tF = ((worldPos.x - sCurr.pos.x) * _a.x + (worldPos.z - sCurr.pos.z) * _a.z) / lenSqF;

    let idx0 = bestIdx;
    let idx1 = (bestIdx + 1) % SAMPLES;
    let frac = Math.max(0, Math.min(1, tF));

    if (tF < 0) {
      _b.subVectors(sCurr.pos, sPrev.pos);
      const lenSqB = _b.lengthSq() || 1;
      const tB = ((worldPos.x - sPrev.pos.x) * _b.x + (worldPos.z - sPrev.pos.z) * _b.z) / lenSqB;
      idx0 = (bestIdx - 1 + SAMPLES) % SAMPLES;
      idx1 = bestIdx;
      frac = Math.max(0, Math.min(1, tB));
    }

    const sp0 = samples[idx0];
    const sp1 = samples[idx1];

    _p.lerpVectors(sp0.pos, sp1.pos, frac);
    _t.lerpVectors(sp0.tangent, sp1.tangent, frac).normalize();
    _r.crossVectors(_t, worldUp).normalize();
    _u.crossVectors(_r, _t).normalize();

    const dx = worldPos.x - _p.x;
    const dz = worldPos.z - _p.z;
    const lateral = dx * _r.x + dz * _r.z;

    let sVal = sp0.s + (idx1 === 0 ? totalLength - sp0.s : sp1.s - sp0.s) * frac;
    if (sVal >= totalLength) sVal -= totalLength;

    return {
      index: idx0,
      pos: _p.clone(),
      tangent: _t.clone(),
      right: _r.clone(),
      up: _u.clone(),
      lateral,
      s: sVal,
      u: sVal / totalLength,
      zone: sp0.zone,
      curvature: sp0.curvature * (1 - frac) + sp1.curvature * frac
    };
  }

  /**
   * Returns world transform at distance s along track with given lateral offset.
   */
  function getPointAtDistance(s, lateralOffset = 0) {
    const wrappedS = ((s % totalLength) + totalLength) % totalLength;
    const approx = Math.floor((wrappedS / totalLength) * SAMPLES) % SAMPLES;
    let idx = approx;
    while (idx < SAMPLES - 1 && samples[idx + 1].s < wrappedS) idx++;
    while (idx > 0 && samples[idx].s > wrappedS) idx--;

    const sp0 = samples[idx];
    const nextIdx = (idx + 1) % SAMPLES;
    const sp1 = samples[nextIdx];
    const segLen = nextIdx === 0 ? totalLength - sp0.s : sp1.s - sp0.s;
    const frac = segLen > 0 ? Math.max(0, Math.min(1, (wrappedS - sp0.s) / segLen)) : 0;

    const pos = new THREE.Vector3().lerpVectors(sp0.pos, sp1.pos, frac);
    const tangent = new THREE.Vector3().lerpVectors(sp0.tangent, sp1.tangent, frac).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
    pos.addScaledVector(right, lateralOffset);

    return { index: idx, pos, tangent, right, up, s: wrappedS, u: wrappedS / totalLength, zone: sp0.zone };
  }

  /**
   * Update race gantry start signal lights (0 = off, 1..3 = red countdown, 4 = green GO!).
   */
  function setStartLights(stage) {
    startLights.forEach((pod, idx) => {
      const m = pod.material;
      if (stage === 0) {
        m.emissive.setHex(0x220808);
        m.emissiveIntensity = 0.2;
      } else if (stage >= 1 && stage <= 3) {
        const lit = idx <= stage;
        m.emissive.setHex(0xff1e10);
        m.emissiveIntensity = lit ? 3.5 : 0.2;
      } else {
        m.emissive.setHex(0x18ff58);
        m.emissiveIntensity = 3.8;
      }
    });
  }

  return {
    samples,
    totalLength,
    roadWidth: ROAD_WIDTH,
    halfWidth: HALF_WIDTH,
    sampleAt,
    getPointAtDistance,
    setStartLights
  };
}
