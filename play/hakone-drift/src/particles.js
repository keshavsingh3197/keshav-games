import * as THREE from 'three';
import { createSoftParticleTexture } from './textures.js';

/**
 * High-performance pooled particle system for:
 * - Billowing white drift tire smoke
 * - Fiery orange collision & guardrail sparks
 * - Persistent dark tire skid marks on the asphalt
 */
export function createParticleSystem(scene) {
  const MAX_SMOKE = 260;
  const MAX_SPARKS = 220;
  const MAX_SKIDS = 520;

  // --- 1. Drift Tire Smoke (Instanced billboarding / soft puffy spheres & sprites) ---
  const smokeTex = createSoftParticleTexture('rgba(235,238,246,1)', 'rgba(220,225,235,0)');
  const smokeGeo = new THREE.PlaneGeometry(1, 1);
  const smokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const smokePool = [];
  const smokeGroup = new THREE.Group();
  scene.add(smokeGroup);
  for (let i = 0; i < MAX_SMOKE; i++) {
    const m = new THREE.Mesh(smokeGeo, smokeMat.clone());
    m.visible = false;
    smokeGroup.add(m);
    smokePool.push({
      mesh: m,
      vel: new THREE.Vector3(),
      age: 0,
      life: 0,
      size: 0.6,
      grow: 2.2
    });
  }
  let smokeCursor = 0;

  // --- 2. Collision & Scrape Sparks ---
  const sparkTex = createSoftParticleTexture('rgba(255,215,120,1)', 'rgba(255,95,20,0)');
  const sparkGeo = new THREE.PlaneGeometry(0.32, 0.32);
  const sparkPool = [];
  const sparkGroup = new THREE.Group();
  scene.add(sparkGroup);
  for (let i = 0; i < MAX_SPARKS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: sparkTex,
      color: 0xffaa33,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.visible = false;
    sparkGroup.add(m);
    sparkPool.push({
      mesh: m,
      vel: new THREE.Vector3(),
      age: 0,
      life: 0
    });
  }
  let sparkCursor = 0;

  // --- 3. Asphalt Skid Marks (Pooled instanced road quads) ---
  const skidGeo = new THREE.PlaneGeometry(0.36, 1.35);
  skidGeo.rotateX(-Math.PI / 2);
  const skidMat = new THREE.MeshBasicMaterial({
    color: 0x0b0c10,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const skidInst = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKIDS);
  skidInst.frustumCulled = false;
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_SKIDS; i++) skidInst.setMatrixAt(i, zeroMat);
  skidInst.instanceMatrix.needsUpdate = true;
  scene.add(skidInst);
  let skidCursor = 0;
  const skidDummy = new THREE.Object3D();

  function emitSmoke(pos, velBase, scale = 0.75, tint = 0xe8ebf2) {
    const p = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    p.mesh.material.color.setHex(tint);
    p.mesh.material.opacity = 0.48;
    p.vel.set(
      velBase.x * 0.15 + (Math.random() - 0.5) * 2.2,
      0.8 + Math.random() * 1.4,
      velBase.z * 0.15 + (Math.random() - 0.5) * 2.2
    );
    p.age = 0;
    p.life = 0.55 + Math.random() * 0.4;
    p.size = scale;
    p.grow = 2.6 + Math.random() * 1.4;
    p.mesh.scale.setScalar(scale);
  }

  function emitSparks(pos, normal, count = 18, speedBoost = 1) {
    for (let i = 0; i < count; i++) {
      const p = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      p.mesh.visible = true;
      p.mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6)
      );
      const spd = (6 + Math.random() * 14) * speedBoost;
      p.vel.set(
        normal.x * spd * 0.5 + (Math.random() - 0.5) * spd,
        2.5 + Math.random() * 7.5 * speedBoost,
        normal.z * spd * 0.5 + (Math.random() - 0.5) * spd
      );
      p.age = 0;
      p.life = 0.25 + Math.random() * 0.35;
      p.mesh.material.color.setHex(Math.random() > 0.35 ? 0xffaa33 : 0xfff0a0);
      p.mesh.material.opacity = 1;
      const sc = 0.7 + Math.random() * 1.1;
      p.mesh.scale.setScalar(sc);
    }
  }

  function addSkidMark(pos, yaw, pitch = 0) {
    skidDummy.position.set(pos.x, pos.y + 0.05, pos.z);
    skidDummy.rotation.set(pitch, yaw, 0);
    skidDummy.scale.set(1, 1, 1);
    skidDummy.updateMatrix();
    skidInst.setMatrixAt(skidCursor, skidDummy.matrix);
    skidCursor = (skidCursor + 1) % MAX_SKIDS;
    skidInst.instanceMatrix.needsUpdate = true;
  }

  function update(dt, camera) {
    const camQuat = camera.quaternion;

    // Update smoke puffs
    for (let i = 0; i < MAX_SMOKE; i++) {
      const p = smokePool[i];
      if (!p.mesh.visible) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(1 - dt * 1.6);
      p.mesh.quaternion.copy(camQuat);
      const s = p.size + p.grow * t;
      p.mesh.scale.setScalar(s);
      p.mesh.material.opacity = 0.46 * (1 - t) * (1 - t);
    }

    // Update fiery sparks
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = sparkPool[i];
      if (!p.mesh.visible) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.quaternion.copy(camQuat);
      p.mesh.material.opacity = 1 - t;
      p.mesh.scale.setScalar((1 - t * 0.6) * 1.1);
    }
  }

  function clearSkids() {
    for (let i = 0; i < MAX_SKIDS; i++) skidInst.setMatrixAt(i, zeroMat);
    skidInst.instanceMatrix.needsUpdate = true;
  }

  return {
    emitSmoke,
    emitSparks,
    addSkidMark,
    update,
    clearSkids
  };
}
