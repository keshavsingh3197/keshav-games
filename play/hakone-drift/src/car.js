import * as THREE from 'three';
import { createJapanesePlateTexture, createSoftParticleTexture } from './textures.js';

export const CAR_PRESETS = {
  gold: {
    name: 'KUROGANE GT-R',
    color: 0xf2ab3c,
    accent: 0x1e2028,
    caliper: 0xe62929,
    plate: ['湘南 330', 'か', '10-01'],
    topSpeed: 76, // m/s (~274 km/h)
    accel: 34,
    driftGrip: 1.0
  },
  crimson: {
    name: 'SAKURA V10',
    color: 0xe62938,
    accent: 0x161820,
    caliper: 0xffc824,
    plate: ['品川 301', 'さ', '88-10'],
    topSpeed: 79,
    accel: 35.5,
    driftGrip: 0.94
  },
  cobalt: {
    name: 'FUJIN APEX',
    color: 0x2c7cf0,
    accent: 0x151822,
    caliper: 0xff5a1f,
    plate: ['横浜 330', 'ふ', '07-77'],
    topSpeed: 75,
    accel: 34.5,
    driftGrip: 1.08
  },
  pearl: {
    name: 'HAKONE RS',
    color: 0xf0f2f8,
    accent: 0x181a22,
    caliper: 0xe62222,
    plate: ['相模 302', 'ね', '09-79'],
    topSpeed: 74,
    accel: 33,
    driftGrip: 1.0
  }
};

let sharedShadowTex = null;
function getShadowTexture() {
  if (!sharedShadowTex) {
    sharedShadowTex = createSoftParticleTexture('rgba(0,0,0,1)', 'rgba(0,0,0,0)');
  }
  return sharedShadowTex;
}

/**
 * Builds a stylized-realistic sculpted 3D supercar (+Z forward, -Z rear, +Y up).
 */
export function createSupercar(presetKey = 'gold') {
  const preset = CAR_PRESETS[presetKey] || CAR_PRESETS.gold;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group(); // Pitches/rolls on suspension
  root.add(bodyGroup);

  // Materials
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: preset.color,
    metalness: 0.44,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x222530,
    metalness: 0.35,
    roughness: 0.42
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x101522,
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde6,
    metalness: 0.92,
    roughness: 0.14
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2218,
    emissive: 0xff1910,
    emissiveIntensity: 2.2,
    roughness: 0.15
  });

  const lightBarMat = new THREE.MeshStandardMaterial({
    color: 0xff2b1e,
    emissive: 0xff2014,
    emissiveIntensity: 1.7,
    roughness: 0.2
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0d4,
    emissiveIntensity: 2.6,
    roughness: 0.1
  });

  // 1. Ground contact shadow blob
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 5.4),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      opacity: 0.68,
      depthWrite: false
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  // 2. Sculpted Wedge Supercar Chassis (Extruded Side Profile along X!)
  // Side profile in 2D: x_2d = car Z (-2.28 rear to +2.35 front), y_2d = height
  const chassisShape = new THREE.Shape();
  chassisShape.moveTo(-2.22, 0.26); // rear bottom
  chassisShape.lineTo(2.26, 0.24);  // front splitter bottom
  chassisShape.lineTo(2.38, 0.38);  // sharp front nose tip
  chassisShape.lineTo(1.85, 0.68);  // sloped hood front
  chassisShape.lineTo(0.95, 0.78);  // hood base of windshield
  chassisShape.lineTo(-1.18, 0.86); // raised rear haunches
  chassisShape.lineTo(-2.22, 0.84); // Kammback rear top edge
  chassisShape.lineTo(-2.28, 0.42); // rear fascia angle
  chassisShape.closePath();

  const chassisWidth = 1.98;
  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: chassisWidth,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 3
  });
  // Rotate so 2D x maps to +Z and extrusion depth centers on X = 0
  chassisGeo.translate(0, 0, -chassisWidth / 2);
  chassisGeo.rotateY(-Math.PI / 2);
  const chassisMesh = new THREE.Mesh(chassisGeo, paintMat);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  bodyGroup.add(chassisMesh);

  // Sculpted wide rear & front fender haunches
  const fenderGeo = new THREE.BoxGeometry(0.32, 0.46, 1.38);
  for (const sx of [-1, 1]) {
    const rearFender = new THREE.Mesh(fenderGeo, paintMat);
    rearFender.position.set(sx * 0.98, 0.66, -1.35);
    rearFender.rotation.z = sx * -0.14;
    rearFender.castShadow = true;
    bodyGroup.add(rearFender);

    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 1.32), paintMat);
    frontFender.position.set(sx * 0.96, 0.56, 1.28);
    frontFender.rotation.z = sx * -0.12;
    frontFender.castShadow = true;
    bodyGroup.add(frontFender);

    // Side air intake scoop
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.72), carbonMat);
    intake.position.set(sx * 1.07, 0.56, -0.35);
    bodyGroup.add(intake);

    // Side carbon skirt
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.35), carbonMat);
    skirt.position.set(sx * 1.04, 0.24, 0.0);
    bodyGroup.add(skirt);
  }

  // 3. Tapered Cabin Greenhouse (sloped windshield + gloss black roof + fastback spine)
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.35, 0.8);
  cabinShape.lineTo(1.12, 0.75);
  cabinShape.lineTo(0.45, 1.26);
  cabinShape.lineTo(-0.55, 1.26);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  cabinGeo.translate(0, 0, -0.66);
  cabinGeo.rotateY(-Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.castShadow = true;
  bodyGroup.add(cabinMesh);

  // Paint-matched C-pillar buttresses framing the louvered rear engine deck!
  for (const sx of [-1, 1]) {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.35), paintMat);
    buttress.position.set(sx * 0.72, 1.02, -0.95);
    buttress.rotation.x = 0.25;
    buttress.rotation.z = sx * 0.16;
    bodyGroup.add(buttress);
  }

  // 4. Stepped Black Rear Engine Louvers (signature Hakone supercar look!)
  const louverGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.18 - i * 0.03, 0.035, 0.17), carbonMat);
    slat.position.set(0, 1.18 - i * 0.06, -0.58 - i * 0.19);
    slat.rotation.x = 0.18;
    louverGroup.add(slat);
  }
  bodyGroup.add(louverGroup);

  // 5. Rear GT Wing Spoiler (twin carbon uprights + sculpted airfoil blade)
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 0.34), carbonMat);
  wingBlade.position.set(0, 1.07, -2.14);
  wingBlade.rotation.x = 0.12;
  wingBlade.castShadow = true;
  bodyGroup.add(wingBlade);

  // Painted wing endplates
  for (const sx of [-1, 1]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.42), paintMat);
    endplate.position.set(sx * 1.03, 1.06, -2.14);
    bodyGroup.add(endplate);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.18), carbonMat);
    strut.position.set(sx * 0.62, 0.94, -2.1);
    bodyGroup.add(strut);
  }

  // 6. Iconic Rear Fascia: Black Grille + Quad Ring Taillights + LED Bar + Plate + Diffuser + Quad Exhausts!
  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.4, 0.08), carbonMat);
  rearFascia.position.set(0, 0.65, -2.29);
  bodyGroup.add(rearFascia);

  // Full-width top LED red accent strip
  const topLedBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.045, 0.05), lightBarMat);
  topLedBar.position.set(0, 0.81, -2.32);
  bodyGroup.add(topLedBar);

  // Quad Glowing Circular Ring Taillights (2 left, 2 right!)
  const ringGeo = new THREE.TorusGeometry(0.115, 0.026, 10, 22);
  const coreGeo = new THREE.CircleGeometry(0.075, 16);
  const brakeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x550606,
    emissive: 0xff160d,
    emissiveIntensity: 0.45
  });

  const ringXs = [-0.76, -0.5, 0.5, 0.76];
  for (const rx of ringXs) {
    const ring = new THREE.Mesh(ringGeo, taillightMat);
    ring.position.set(rx, 0.62, -2.335);
    bodyGroup.add(ring);

    const core = new THREE.Mesh(coreGeo, brakeCoreMat);
    core.rotation.y = Math.PI;
    core.position.set(rx, 0.62, -2.332);
    bodyGroup.add(core);
  }

  // Metallic V-Emblem badge centered above license plate
  const badgeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), chromeMat);
  badgeL.position.set(-0.045, 0.73, -2.34);
  badgeL.rotation.z = -0.55;
  const badgeR = badgeL.clone();
  badgeR.position.x = 0.045;
  badgeR.rotation.z = 0.55;
  bodyGroup.add(badgeL, badgeR);

  // Crisp Illuminated Japanese License Plate
  const plateTex = createJapanesePlateTexture(preset.plate[0], preset.plate[1], preset.plate[2]);
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.27),
    new THREE.MeshStandardMaterial({
      map: plateTex,
      emissiveMap: plateTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.35,
      metalness: 0.08
    })
  );
  plateMesh.rotation.y = Math.PI;
  plateMesh.position.set(0, 0.54, -2.345);
  bodyGroup.add(plateMesh);

  // Aggressive Finned Rear Diffuser
  const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.2, 0.24), carbonMat);
  diffuserBase.position.set(0, 0.31, -2.24);
  bodyGroup.add(diffuserBase);
  for (const fx of [-0.42, -0.18, 0.18, 0.42]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.32), carbonMat);
    fin.position.set(fx, 0.29, -2.26);
    bodyGroup.add(fin);
  }

  // Quad Chrome Exhaust Pipes + Dynamic Nitro/Backfire Flame Cones
  const exhaustXs = [-0.74, -0.55, 0.55, 0.74];
  const flameCones = [];
  const flameGeo = new THREE.ConeGeometry(0.085, 0.68, 10);
  flameGeo.rotateX(-Math.PI / 2); // Point backward (-Z)
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x3be4ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  for (const ex of exhaustXs) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 14), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.32, -2.32);
    bodyGroup.add(pipe);

    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.19, 10),
      new THREE.MeshBasicMaterial({ color: 0x0b0c10 })
    );
    inner.rotation.x = Math.PI / 2;
    inner.position.set(ex, 0.32, -2.325);
    bodyGroup.add(inner);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(ex, 0.32, -2.68);
    bodyGroup.add(flame);
    flameCones.push(flame);
  }

  // 7. Front Splitter, Grille, Swept LED Headlights & Side Mirrors
  const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.46), carbonMat);
  frontSplitter.position.set(0, 0.21, 2.2);
  bodyGroup.add(frontSplitter);

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 0.12), carbonMat);
  frontGrille.position.set(0, 0.36, 2.34);
  bodyGroup.add(frontGrille);

  for (const sx of [-1, 1]) {
    // Slept LED headlight blades
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.34), headlightMat);
    hl.position.set(sx * 0.72, 0.55, 2.15);
    hl.rotation.y = sx * -0.28;
    hl.rotation.x = 0.22;
    bodyGroup.add(hl);

    // Side wing mirrors
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.08), carbonMat);
    stalk.position.set(sx * 1.02, 0.92, 0.65);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.18), paintMat);
    cap.position.set(sx * 1.15, 0.95, 0.62);
    bodyGroup.add(stalk, cap);
  }

  // 8. Visual Damage Scratch Overlays (revealed dynamically as damage increases)
  const damageScratches = [];
  const scratchMat = new THREE.MeshStandardMaterial({
    color: 0x22242a,
    metalness: 0.85,
    roughness: 0.6,
    transparent: true,
    opacity: 0
  });
  const scratchSpots = [
    { pos: [1.05, 0.6, -1.2], rot: [0, Math.PI / 2, 0.15], size: [0.95, 0.14] },
    { pos: [-1.05, 0.58, 1.05], rot: [0, -Math.PI / 2, -0.18], size: [0.85, 0.14] },
    { pos: [0.35, 0.79, 1.5], rot: [-Math.PI / 2 + 0.18, 0, 0.22], size: [0.65, 0.12] },
    { pos: [-0.55, 0.74, -2.0], rot: [0, Math.PI, 0.12], size: [0.55, 0.1] }
  ];
  for (const s of scratchSpots) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.size[0], s.size[1]), scratchMat);
    m.position.set(...s.pos);
    m.rotation.set(...s.rot);
    bodyGroup.add(m);
    damageScratches.push(m);
  }

  // 9. Four Deep-Dish 5-Spoke Wheels with Steering Pivots & Red Calipers
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.85, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x454b57, metalness: 0.82, roughness: 0.24 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: preset.caliper, roughness: 0.35, metalness: 0.3 });

  const wheelConfigs = [
    { x: 0.96, y: 0.37, z: 1.38, front: true },
    { x: -0.96, y: 0.37, z: 1.38, front: true },
    { x: 0.98, y: 0.38, z: -1.36, front: false },
    { x: -0.98, y: 0.38, z: -1.36, front: false }
  ];

  const wheels = [];
  const frontPivots = [];
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.32, 22);
  tireGeo.rotateZ(Math.PI / 2);
  const rimOuterGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.33, 18);
  rimOuterGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.34, 0.44, 0.055);
  const hubGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.35, 10);
  hubGeo.rotateZ(Math.PI / 2);

  for (const wc of wheelConfigs) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wc.y, wc.z);
    root.add(pivot);

    // Non-spinning brake caliper
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), caliperMat);
    caliper.position.set(wc.x > 0 ? -0.04 : 0.04, 0.06, -0.14);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimOuterGeo, rimMat);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    spinGroup.add(tire, rim, hub);

    // 5 alloy spokes
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(spokeGeo, chromeMat);
      sp.rotation.x = (k / 5) * Math.PI;
      spinGroup.add(sp);
    }

    pivot.add(spinGroup);
    wheels.push(spinGroup);
    if (wc.front) frontPivots.push(pivot);
  }

  /**
   * Update live visual states: wheel spin, front steering, brake glow, nitro flames, damage scratches.
   */
  function updateVisuals({ speed, steerVisual, braking, nitroActive, backfire, damage, pitch, roll, dt }) {
    // Suspension pitch & cornering roll
    bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, pitch, Math.min(1, dt * 10));
    bodyGroup.rotation.z = THREE.MathUtils.lerp(bodyGroup.rotation.z, roll, Math.min(1, dt * 10));

    // Wheel spin & steering
    const spinDelta = (speed * dt) / 0.37;
    for (const w of wheels) w.rotation.x += spinDelta;
    for (const fp of frontPivots) {
      fp.rotation.y = THREE.MathUtils.lerp(fp.rotation.y, steerVisual * 0.44, Math.min(1, dt * 14));
    }

    // Brake light flare
    const brakeIntensity = braking ? 5.2 : 2.1;
    taillightMat.emissiveIntensity = brakeIntensity;
    brakeCoreMat.emissiveIntensity = braking ? 4.4 : 0.45;
    lightBarMat.emissiveIntensity = braking ? 3.8 : 1.7;

    // Exhaust flames (cyan nitro OR orange backfire pop!)
    if (nitroActive) {
      flameMat.color.setHex(0x3be4ff);
      flameMat.opacity = 0.85 + Math.random() * 0.15;
      const len = 1.15 + Math.random() * 0.65;
      flameCones.forEach((f) => f.scale.set(1.1, 1.1, len));
    } else if (backfire > 0.02) {
      flameMat.color.setHex(0xff7722);
      flameMat.opacity = Math.min(0.95, backfire);
      const len = 0.6 + backfire * 0.8;
      flameCones.forEach((f) => f.scale.set(0.95, 0.95, len));
    } else {
      flameMat.opacity = 0;
    }

    // Visual scratch reveal
    scratchMat.opacity = Math.min(0.85, (damage / 100) * 0.95);
  }

  return {
    root,
    bodyGroup,
    preset,
    updateVisuals
  };
}
