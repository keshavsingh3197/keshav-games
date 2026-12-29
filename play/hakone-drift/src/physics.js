import * as THREE from 'three';

/**
 * Vehicle Physics State & Forza/NFS-style Drift/Nitro/Crash Simulation + Smart AI Rivals.
 */
export function createRacerState({ id, carObj, track, isPlayer = false, startS = 0, startLane = 0, aiSkill = 1.0 }) {
  const spawn = track.getPointAtDistance(startS, startLane);
  const startHeading = Math.atan2(spawn.tangent.x, spawn.tangent.z);

  return {
    id,
    carObj,
    isPlayer,
    pos: spawn.pos.clone(),
    vel: new THREE.Vector3(),
    heading: startHeading,      // Direction nose points (radians)
    moveHeading: startHeading,  // Direction velocity moves (diverges during drift!)
    speed: 0,                   // Signed speed m/s
    steerInput: 0,
    steerVisual: 0,
    driftAngle: 0,              // Slip angle (radians)
    isDrifting: false,
    driftTimer: 0,
    driftScoreActive: 0,
    driftMultiplier: 1,
    totalDriftPoints: 0,
    nitro: 50,                  // 0..100
    nitroActive: false,
    damage: 0,                  // 0..100
    gear: 1,
    rpm: 0.14,
    backfireTimer: 0,
    skidTick: 0,
    topSpeedKmh: 0,

    // Track progress & lap tracking
    sampleIdx: spawn.index,
    trackS: spawn.s,
    lastS: spawn.s,
    lap: 1,
    totalProgress: startS - (startS > track.totalLength * 0.5 ? track.totalLength : 0),
    zone: spawn.zone,
    finished: false,
    finishTime: 0,

    // AI parameters
    aiSkill,
    aiTargetLane: startLane,
    aiLaneTimer: 2 + Math.random() * 3,
    impactCooldown: 0
  };
}

const GEAR_SPEEDS = [0, 17, 30, 44, 58, 71, 92]; // m/s thresholds for gears 1..6

export function updateGearAndRpm(racer, dt) {
  const spd = Math.abs(racer.speed);
  let targetGear = 1;
  for (let g = 1; g <= 6; g++) {
    if (spd >= GEAR_SPEEDS[g - 1] * 0.88) targetGear = g;
  }
  if (targetGear !== racer.gear) {
    const shiftedUp = targetGear > racer.gear;
    racer.gear = targetGear;
    if (shiftedUp && spd > 20) {
      racer.backfireTimer = 0.18;
    }
  }
  const low = GEAR_SPEEDS[racer.gear - 1];
  const high = GEAR_SPEEDS[racer.gear];
  const norm = THREE.MathUtils.clamp((spd - low * 0.65) / (high - low * 0.65), 0.12, 1.0);
  racer.rpm = THREE.MathUtils.lerp(racer.rpm, norm, Math.min(1, dt * 12));
  if (racer.backfireTimer > 0) racer.backfireTimer = Math.max(0, racer.backfireTimer - dt);
}

/**
 * Updates player car physics (arcade-sim weighty driving + Spacebar drift + Nitro + Guardrail bounce).
 */
export function stepPlayerCar(racer, input, track, particles, audio, callbacks, dt) {
  const preset = racer.carObj.preset;
  const maxSpd = preset.topSpeed * (racer.nitroActive ? 1.24 : 1.0);
  const accelBase = preset.accel * (racer.nitroActive ? 1.55 : 1.0);

  if (racer.impactCooldown > 0) racer.impactCooldown = Math.max(0, racer.impactCooldown - dt);

  // Nitro activation
  const wantsNitro = input.nitro && racer.nitro > 4 && input.throttle > 0 && racer.speed > 10;
  if (wantsNitro) {
    racer.nitroActive = true;
    racer.nitro = Math.max(0, racer.nitro - dt * 24);
  } else {
    racer.nitroActive = false;
    // Slight passive recharge when driving fast
    if (racer.speed > 25) racer.nitro = Math.min(100, racer.nitro + dt * 1.4);
  }

  // Throttle & braking
  if (input.throttle > 0) {
    const speedRatio = Math.max(0, racer.speed / maxSpd);
    const torqueCurve = 1.0 - speedRatio * 0.68;
    racer.speed += accelBase * torqueCurve * input.throttle * dt;
  } else if (input.brake > 0) {
    if (racer.speed > 2) {
      racer.speed = Math.max(0, racer.speed - 52 * input.brake * dt);
    } else {
      racer.speed = Math.max(-18, racer.speed - 20 * input.brake * dt);
    }
  } else {
    // Natural rolling drag & engine braking
    const drag = racer.speed > 0 ? 8.5 : -10;
    if (Math.abs(racer.speed) < 0.3) racer.speed = 0;
    else racer.speed -= Math.sign(racer.speed) * Math.abs(drag) * dt;
  }

  // Aerodynamic drag cap
  if (racer.speed > maxSpd) {
    racer.speed = THREE.MathUtils.lerp(racer.speed, maxSpd, Math.min(1, dt * 3.5));
  }

  // Steering & Drift Dynamics
  const targetSteer = input.left - input.right; // +1 left, -1 right (matches +Y rotation)
  racer.steerInput = THREE.MathUtils.lerp(racer.steerInput, targetSteer, Math.min(1, dt * 11));
  racer.steerVisual = racer.steerInput;

  const speedFactor = THREE.MathUtils.clamp(Math.abs(racer.speed) / 14, 0, 1);
  const highSpeedDamp = 1.0 - THREE.MathUtils.clamp((Math.abs(racer.speed) - 25) / 85, 0, 0.45);
  const dirSign = racer.speed >= -0.1 ? 1 : -1;

  // Drift engagement via SPACEBAR while turning at speed
  const canDrift = input.drift && racer.speed > 18;
  if (canDrift && (Math.abs(racer.steerInput) > 0.12 || Math.abs(racer.driftAngle) > 0.14)) {
    racer.isDrifting = true;
    const driftTurnRate = 2.05 * highSpeedDamp;
    racer.heading += racer.steerInput * driftTurnRate * speedFactor * dt;

    // Build stylish tail-out slip angle (Forza Horizon feel!)
    const targetSlip = racer.steerInput * 0.46;
    racer.driftAngle = THREE.MathUtils.lerp(racer.driftAngle, targetSlip, Math.min(1, dt * 5.2));
    // Slight drift drag so drifting feels weighty
    racer.speed *= 1 - dt * 0.18;

    // Accumulate drift score + recharge Nitro!
    racer.driftTimer += dt;
    const rate = Math.abs(racer.driftAngle) * racer.speed * 18;
    racer.driftScoreActive += rate * dt;
    racer.driftMultiplier = Math.min(5, 1 + Math.floor(racer.driftTimer / 1.4));
    racer.nitro = Math.min(100, racer.nitro + dt * 11.5);
  } else {
    // Exit drift smoothly and bank points
    if (racer.isDrifting && racer.driftScoreActive > 25) {
      racer.totalDriftPoints += Math.round(racer.driftScoreActive * racer.driftMultiplier);
      racer.backfireTimer = 0.22;
    }
    racer.isDrifting = false;
    racer.driftTimer = 0;
    racer.driftScoreActive = 0;
    racer.driftMultiplier = 1;

    const normalTurnRate = 1.65 * preset.driftGrip * highSpeedDamp;
    racer.heading += racer.steerInput * normalTurnRate * speedFactor * dirSign * dt;
    racer.driftAngle = THREE.MathUtils.lerp(racer.driftAngle, 0, Math.min(1, dt * 7.5));
  }

  // Movement heading trails behind nose heading by driftAngle
  racer.moveHeading = racer.heading - racer.driftAngle;
  racer.vel.set(Math.sin(racer.moveHeading) * racer.speed, 0, Math.cos(racer.moveHeading) * racer.speed);
  racer.pos.addScaledVector(racer.vel, dt);

  // Sample track surface & enforce airtight guardrail boundary
  const sp = track.sampleAt(racer.pos, racer.sampleIdx);
  racer.sampleIdx = sp.index;
  racer.zone = sp.zone;
  racer.pos.y = sp.pos.y;

  const maxLateral = track.halfWidth - 1.25;
  if (Math.abs(sp.lateral) > maxLateral) {
    const side = Math.sign(sp.lateral);
    const excess = Math.abs(sp.lateral) - maxLateral;
    // Clamp car smoothly back inside guardrail
    racer.pos.addScaledVector(sp.right, -side * excess);

    // Measure lateral impact speed against wall
    const wallNormal = sp.right.clone().multiplyScalar(-side);
    const intoWall = -racer.vel.dot(wallNormal);

    // Deflect heading smoothly along road tangent
    const roadYaw = Math.atan2(sp.tangent.x, sp.tangent.z);
    let diff = roadYaw - racer.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    racer.heading += diff * 0.45;
    racer.driftAngle *= 0.4;
    racer.speed *= 0.86;

    // Sparks & damage on scrape/crash
    const sparkPos = racer.pos.clone().addScaledVector(sp.right, side * 1.1).add(new THREE.Vector3(0, 0.55, 0));
    particles.emitSparks(sparkPos, wallNormal, intoWall > 8 ? 26 : 9, intoWall > 8 ? 1.2 : 0.7);

    if (intoWall > 9.5 && racer.impactCooldown <= 0) {
      const dmgAdd = Math.min(18, Math.round(intoWall * 0.75));
      racer.damage = Math.min(100, racer.damage + dmgAdd);
      racer.impactCooldown = 1.6;
      audio.playCrash(Math.min(1, intoWall / 22), intoWall > 14);
      callbacks.onHeavyImpact('GUARDRAIL IMPACT', intoWall > 14 ? 0.85 : 0.45);
    } else if (racer.speed > 12) {
      racer.damage = Math.min(100, racer.damage + dt * 2.4);
    }
  }

  // Track lap progress
  updateLapProgress(racer, sp, track, callbacks);
  updateGearAndRpm(racer, dt);

  const kmh = Math.round(Math.abs(racer.speed) * 3.6);
  if (kmh > racer.topSpeedKmh) racer.topSpeedKmh = kmh;

  // Drift tire smoke + skidmarks + heavy damage engine smoke
  racer.skidTick += dt;
  const isSlidingHard = racer.isDrifting || (Math.abs(racer.driftAngle) > 0.16 && racer.speed > 18);
  if (isSlidingHard && racer.skidTick > 0.025) {
    racer.skidTick = 0;
    const fwd = new THREE.Vector3(Math.sin(racer.heading), 0, Math.cos(racer.heading));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    for (const s of [-0.94, 0.94]) {
      const wheelPos = racer.pos
        .clone()
        .addScaledVector(fwd, -1.35)
        .addScaledVector(right, s);
      wheelPos.y = sp.pos.y + 0.15;
      particles.emitSmoke(wheelPos, racer.vel, 0.65 + Math.abs(racer.driftAngle) * 0.9);
      particles.addSkidMark(wheelPos, racer.moveHeading);
    }
  } else if (racer.damage > 60 && Math.random() < dt * 8) {
    const hood = racer.pos.clone().add(new THREE.Vector3(Math.sin(racer.heading) * 1.4, 0.9, Math.cos(racer.heading) * 1.4));
    particles.emitSmoke(hood, racer.vel, 0.45, 0x7a7d87);
  }

  // Apply 3D transform aligned to road slope!
  applyCarTransform(racer, sp, input, dt);
}

/**
 * Updates AI rival supercars along spline lanes with dynamic corner braking & smooth rubber-banding.
 */
export function stepAiCar(racer, playerRacer, track, particles, dt) {
  if (racer.impactCooldown > 0) racer.impactCooldown = Math.max(0, racer.impactCooldown - dt);

  // Switch lane periodically for dynamic passing feel
  racer.aiLaneTimer -= dt;
  if (racer.aiLaneTimer <= 0) {
    racer.aiLaneTimer = 3.5 + Math.random() * 4.5;
    const lanes = [-5.4, -2.2, 2.2, 5.4];
    racer.aiTargetLane = lanes[Math.floor(Math.random() * lanes.length)];
  }

  // Look ahead 22m along track spline
  const lookAhead = track.getPointAtDistance(racer.trackS + 24, racer.aiTargetLane);
  const toTarget = new THREE.Vector3().subVectors(lookAhead.pos, racer.pos);
  const desiredHeading = Math.atan2(toTarget.x, toTarget.z);

  let diff = desiredHeading - racer.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  const steer = THREE.MathUtils.clamp(diff * 2.4, -1, 1);
  racer.steerVisual = steer;
  racer.heading += steer * 2.5 * dt;

  // Target speed based on upcoming curve sharpness + gentle competitive rubber-banding
  const cornerBrake = Math.min(0.32, Math.abs(diff) * 0.65);
  let targetSpd = racer.carObj.preset.topSpeed * (0.77 + racer.aiSkill * 0.14) * (1 - cornerBrake);

  if (playerRacer) {
    const gap = racer.totalProgress - playerRacer.totalProgress;
    if (gap > 85) targetSpd *= 0.86;        // Let player catch up for exciting battles
    else if (gap < -95) targetSpd *= 1.12;  // Keep pack competitive
  }

  const braking = racer.speed > targetSpd + 4;
  if (racer.speed < targetSpd) {
    racer.speed += 25 * dt;
  } else {
    racer.speed -= 28 * dt;
  }

  // Visual AI drift slip in sharper bends
  const aiSlip = Math.abs(steer) > 0.35 && racer.speed > 32 ? steer * 0.22 : 0;
  racer.driftAngle = THREE.MathUtils.lerp(racer.driftAngle, aiSlip, Math.min(1, dt * 5));
  racer.moveHeading = racer.heading - racer.driftAngle;
  racer.vel.set(Math.sin(racer.moveHeading) * racer.speed, 0, Math.cos(racer.moveHeading) * racer.speed);
  racer.pos.addScaledVector(racer.vel, dt);

  const sp = track.sampleAt(racer.pos, racer.sampleIdx);
  racer.sampleIdx = sp.index;
  racer.zone = sp.zone;
  racer.pos.y = sp.pos.y;

  // Keep inside guardrails cleanly
  const maxLat = track.halfWidth - 1.5;
  if (Math.abs(sp.lateral) > maxLat) {
    racer.pos.addScaledVector(sp.right, -Math.sign(sp.lateral) * (Math.abs(sp.lateral) - maxLat));
  }

  updateLapProgress(racer, sp, track, null);
  updateGearAndRpm(racer, dt);

  if (Math.abs(aiSlip) > 0.14 && Math.random() < dt * 16) {
    particles.emitSmoke(racer.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), racer.vel, 0.55);
  }

  applyCarTransform(racer, sp, { throttle: braking ? 0 : 1, brake: braking ? 1 : 0 }, dt);
}

/**
 * Car-to-car elastic collision resolution + dramatic Slow-Mo impact trigger!
 */
export function resolveCarCollisions(racers, particles, audio, callbacks) {
  const MIN_DIST = 2.65;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const dx = a.pos.x - b.pos.x;
      const dz = a.pos.z - b.pos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < MIN_DIST * MIN_DIST && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (MIN_DIST - dist) * 0.52;

        a.pos.x += nx * overlap;
        a.pos.z += nz * overlap;
        b.pos.x -= nx * overlap;
        b.pos.z -= nz * overlap;

        // Relative impact speed along collision normal
        const rvx = a.vel.x - b.vel.x;
        const rvz = a.vel.z - b.vel.z;
        const relNormal = -(rvx * nx + rvz * nz);

        if (relNormal > 1.5) {
          const hitPos = new THREE.Vector3(
            (a.pos.x + b.pos.x) * 0.5,
            Math.max(a.pos.y, b.pos.y) + 0.65,
            (a.pos.z + b.pos.z) * 0.5
          );
          const normalVec = new THREE.Vector3(nx, 0.2, nz);

          // Bounce headings and trim speeds
          a.speed *= 0.82;
          b.speed *= 0.84;
          a.heading += (Math.random() - 0.5) * 0.14;
          b.heading += (Math.random() - 0.5) * 0.18;

          const involvesPlayer = a.isPlayer || b.isPlayer;
          const player = a.isPlayer ? a : b;

          particles.emitSparks(hitPos, normalVec, involvesPlayer ? 36 : 14, 1.35);

          if (involvesPlayer && player.impactCooldown <= 0) {
            const dmg = Math.min(22, Math.max(4, Math.round(relNormal * 0.95)));
            player.damage = Math.min(100, player.damage + dmg);
            player.impactCooldown = 1.7;
            const heavy = relNormal > 7.5;
            audio.playCrash(Math.min(1, relNormal / 16), heavy);
            callbacks.onHeavyImpact(heavy ? 'SUPERCAR COLLISION!' : 'RIVAL CONTACT', heavy ? 0.95 : 0.4);
          }
        }
      }
    }
  }
}

function updateLapProgress(racer, sp, track, callbacks) {
  const prevS = racer.lastS;
  const currS = sp.s;
  const halfLen = track.totalLength * 0.5;

  // Detect crossing start/finish line forward (e.g. 2100m -> 15m)
  if (prevS > halfLen && currS < halfLen && prevS - currS > halfLen) {
    racer.lap += 1;
    if (racer.isPlayer && callbacks && callbacks.onLapComplete) {
      callbacks.onLapComplete(racer.lap);
    }
  } else if (prevS < halfLen && currS > halfLen && currS - prevS > halfLen) {
    // Crossed backwards
    racer.lap = Math.max(1, racer.lap - 1);
  }

  racer.lastS = currS;
  racer.trackS = currS;
  racer.totalProgress = (racer.lap - 1) * track.totalLength + currS;
}

function applyCarTransform(racer, sp, input, dt) {
  const root = racer.carObj.root;
  root.position.copy(racer.pos);

  // Align car orientation smoothly to road slope + car yaw!
  const fwdX = Math.sin(racer.heading);
  const fwdZ = Math.cos(racer.heading);
  const roadSlopePitch = -Math.asin(THREE.MathUtils.clamp(sp.tangent.y * (fwdX * sp.tangent.x + fwdZ * sp.tangent.z), -0.4, 0.4));

  root.rotation.order = 'YXZ';
  root.rotation.y = racer.heading;
  root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, roadSlopePitch, Math.min(1, dt * 10));
  root.rotation.z = 0;

  // Dynamic suspension body pitch (squat on throttle/nitro, dive on brake) & body roll
  const pitch =
    (input.brake > 0 && racer.speed > 4 ? 0.048 : 0) -
    (input.throttle > 0 ? (racer.nitroActive ? 0.055 : 0.028) : 0);
  const roll = -(racer.steerVisual * 0.055 + racer.driftAngle * 0.12) * Math.min(1, Math.abs(racer.speed) / 25);

  racer.carObj.updateVisuals({
    speed: racer.speed,
    steerVisual: racer.steerVisual,
    braking: input.brake > 0 && racer.speed > 1.5,
    nitroActive: racer.nitroActive,
    backfire: racer.backfireTimer * 4,
    damage: racer.damage,
    pitch,
    roll,
    dt
  });
}
