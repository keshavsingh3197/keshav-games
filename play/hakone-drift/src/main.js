import * as THREE from 'three';
import { createSunsetSkyDome } from './textures.js';
import { buildHakoneTrack } from './track.js';
import { createSupercar } from './car.js';
import { createParticleSystem } from './particles.js';
import {
  createRacerState,
  stepPlayerCar,
  stepAiCar,
  resolveCarCollisions
} from './physics.js';
import { createAudioEngine } from './audio.js';
import { createMinimap } from './minimap.js';
import { trackEvent, trackWebsiteVisit } from '../../../src/portal/telemetry.js';

// Record direct game-page visit & play beacon cleanly via central Admin API (id.keshavsingh.in)
if (!new URLSearchParams(window.location.search).has('demo')) {
  trackWebsiteVisit('/play/hakone-drift/');
  trackEvent('hakone-drift', 'play');
}

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hudElements = document.querySelectorAll('.hud-element');
const titleOverlay = document.getElementById('title-overlay');
const finishOverlay = document.getElementById('finish-overlay');
const centerBanner = document.getElementById('center-banner');
const countdownNum = document.getElementById('countdown-num');
const driftBanner = document.getElementById('drift-banner');
const driftMultEl = document.getElementById('drift-mult');
const driftCurrentEl = document.getElementById('drift-current');
const impactCallout = document.getElementById('impact-callout');
const impactTitle = document.getElementById('impact-title');
const speedLinesEl = document.getElementById('speed-lines');
const damageFlashEl = document.getElementById('damage-flash');
const slowmoVigEl = document.getElementById('slowmo-vignette');

const hudPos = document.getElementById('hud-pos');
const hudLap = document.getElementById('hud-lap');
const hudTime = document.getElementById('hud-time');
const hudGear = document.getElementById('hud-gear');
const hudSpeed = document.getElementById('hud-speed');
const hudPts = document.getElementById('hud-pts');
const hudDmg = document.getElementById('hud-dmg');
const nitroFill = document.getElementById('nitro-fill');
const zoneLabel = document.getElementById('zone-label');
const rpmBar = document.getElementById('rpm-bar');

const btnSound = document.getElementById('btn-sound');
const btnMusic = document.getElementById('btn-music');
const btnCam = document.getElementById('btn-cam');
const btnMenu = document.getElementById('btn-menu');

// Build 22 segmented RPM LEDs
const RPM_SEGMENTS = 22;
const rpmEls = [];
for (let i = 0; i < RPM_SEGMENTS; i++) {
  const seg = document.createElement('div');
  seg.className = 'rpm-seg';
  rpmBar.appendChild(seg);
  rpmEls.push(seg);
}

// --- Three.js Renderer, Scene & Lighting ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x6d5f86, 0.00095);

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.25, 2500);

// Sunset Sun Direction (low over left-front horizon behind Mount Fuji!)
const sunDir = new THREE.Vector3(-0.62, 0.16, -0.77).normalize();
const skyDome = createSunsetSkyDome(sunDir);
scene.add(skyDome);

// Generate procedural sunset environment reflection cubemap for supercar clearcoat!
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(createSunsetSkyDome(sunDir));
  const envRT = pmrem.fromScene(envScene, 0.02);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.15;
  pmrem.dispose();
}

// Hemisphere twilight sky + warm road bounce
const hemiLight = new THREE.HemisphereLight(0xb2bcf5, 0x624d45, 1.55);
scene.add(hemiLight);

// Golden directional sunset sun with dynamic follow-shadow frustum
const sunLight = new THREE.DirectionalLight(0xffc78e, 2.95);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 260;
const shadowBounds = 58;
sunLight.shadow.camera.left = -shadowBounds;
sunLight.shadow.camera.right = shadowBounds;
sunLight.shadow.camera.top = shadowBounds;
sunLight.shadow.camera.bottom = -shadowBounds;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

// Warm chase-side sky bounce fill so car rear haunches & autumn trees pop cleanly!
const fillLight = new THREE.DirectionalLight(0xffd7b8, 1.35);
fillLight.position.set(95, 115, 165);
scene.add(fillLight);

// --- Build Track, Particles, Audio, Minimap ---
const track = buildHakoneTrack(scene);
const particles = createParticleSystem(scene);
const audio = createAudioEngine();
const minimap = createMinimap(document.getElementById('minimap-canvas'), track);

// --- Game State ---
const TOTAL_LAPS = 3;
let gameMode = 'race'; // 'race' | 'free'
let gameState = 'title'; // 'title' | 'countdown' | 'racing' | 'finished'
let selectedCarKey = 'gold';
let racers = [];
let player = null;

let raceTime = 0;
let countdownTimer = 0;
let lastCountdownInt = 4;

// Slow-mo & camera juice
let timeScale = 1.0;
let slowMoTimer = 0;
let shakeIntensity = 0;
let camMode = 0; // 0 = CHASE, 1 = WIDE CHASE, 2 = HOOD
const CAM_LABELS = ['🎥 CHASE', '🎥 WIDE', '🎥 HOOD'];
const camPosSmooth = new THREE.Vector3();
const camLookSmooth = new THREE.Vector3();
let titleOrbitAngle = 0.52;

// Keyboard Input
const keys = {};
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
    e.preventDefault();
  }
  keys[code] = true;

  if (code === 'KeyC' && gameState !== 'title') {
    cycleCamera();
  } else if (code === 'KeyR' && gameState === 'racing') {
    resetPlayerOnTrack();
  } else if (code === 'KeyM') {
    toggleSfxBtn();
  } else if (code === 'KeyB') {
    toggleMusicBtn();
  } else if (code === 'Escape' && gameState !== 'title') {
    openGarage();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function readInput() {
  const throttle = keys['KeyW'] || keys['ArrowUp'] ? 1 : 0;
  const brake = keys['KeyS'] || keys['ArrowDown'] ? 1 : 0;
  const left = keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0;
  const right = keys['KeyD'] || keys['ArrowRight'] ? 1 : 0;
  const drift = !!(keys['Space']);
  const nitro = !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyN']);
  return { throttle, brake, left, right, drift, nitro };
}

// --- Spawn Grid / Cars ---
function clearRacers() {
  for (const r of racers) {
    scene.remove(r.carObj.root);
  }
  racers = [];
  player = null;
}

function setupGrid(includeRivals = true) {
  clearRacers();
  particles.clearSkids();

  const playerCar = createSupercar(selectedCarKey);
  scene.add(playerCar.root);

  player = createRacerState({
    id: 'player',
    carObj: playerCar,
    track,
    isPlayer: true,
    startS: 8,
    startLane: -2.2
  });
  racers.push(player);

  if (includeRivals) {
    const rivalPool = ['pearl', 'cobalt', 'crimson', 'gold'].filter((k) => k !== selectedCarKey).slice(0, 3);
    const gridSlots = [
      { s: 20, lane: -1.8, skill: 0.72 },
      { s: 31, lane: 3.6, skill: 0.86 },
      { s: 44, lane: -0.6, skill: 0.96 }
    ];
    rivalPool.forEach((key, idx) => {
      const rivalCar = createSupercar(key);
      scene.add(rivalCar.root);
      const slot = gridSlots[idx];
      const ai = createRacerState({
        id: `rival-${idx}`,
        carObj: rivalCar,
        track,
        isPlayer: false,
        startS: slot.s,
        startLane: slot.lane,
        aiSkill: slot.skill
      });
      racers.push(ai);
    });
  }

  // Place all cars onto road transform immediately
  for (const r of racers) {
    const sp = track.sampleAt(r.pos, r.sampleIdx);
    r.pos.y = sp.pos.y;
    r.carObj.root.position.copy(r.pos);
    r.carObj.root.rotation.set(0, r.heading, 0);
  }

  // Snap chase camera cleanly behind player
  snapChaseCamera();
}

function snapChaseCamera() {
  if (!player) return;
  const backX = -Math.sin(player.heading) * 7.8;
  const backZ = -Math.cos(player.heading) * 7.8;
  camPosSmooth.set(player.pos.x + backX, player.pos.y + 3.05, player.pos.z + backZ);
  camLookSmooth.set(
    player.pos.x + Math.sin(player.heading) * 12,
    player.pos.y + 1.15,
    player.pos.z + Math.cos(player.heading) * 12
  );
  camera.position.copy(camPosSmooth);
  camera.lookAt(camLookSmooth);
}

function resetPlayerOnTrack() {
  if (!player) return;
  const sp = track.getPointAtDistance(player.trackS, 0);
  player.pos.copy(sp.pos);
  player.heading = Math.atan2(sp.tangent.x, sp.tangent.z);
  player.moveHeading = player.heading;
  player.driftAngle = 0;
  player.speed = Math.min(player.speed, 10);
  player.isDrifting = false;
  snapChaseCamera();
}

// --- Flow Transitions ---
function startSession(mode) {
  audio.init();
  gameMode = mode;
  setupGrid(mode === 'race');

  titleOverlay.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  hudElements.forEach((el) => el.classList.remove('hidden'));

  raceTime = 0;
  timeScale = 1.0;
  slowMoTimer = 0;
  shakeIntensity = 0;
  impactCallout.classList.add('hidden');
  driftBanner.classList.add('hidden');

  if (mode === 'race') {
    gameState = 'countdown';
    countdownTimer = 3.2;
    lastCountdownInt = 4;
    centerBanner.classList.remove('hidden');
    track.setStartLights(1);
    document.getElementById('hud-top-left').classList.remove('hidden');
  } else {
    gameState = 'racing';
    centerBanner.classList.add('hidden');
    track.setStartLights(4);
    hudPos.innerHTML = 'FREE';
    hudLap.innerHTML = '∞';
  }
}

function openGarage() {
  gameState = 'title';
  timeScale = 1.0;
  slowMoTimer = 0;
  slowmoVigEl.style.opacity = '0';
  speedLinesEl.style.opacity = '0';
  centerBanner.classList.add('hidden');
  driftBanner.classList.add('hidden');
  impactCallout.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  hudElements.forEach((el) => el.classList.add('hidden'));
  titleOverlay.classList.remove('hidden');
  setupGrid(true);
}

function finishRace() {
  gameState = 'finished';
  timeScale = 1.0;
  const rank = getPlayerRank();
  const suffix = ['ST', 'ND', 'RD', 'TH'][Math.min(3, rank - 1)];
  document.getElementById('finish-rank').textContent = `${rank}${suffix} PLACE`;
  document.getElementById('finish-time').textContent = formatTime(raceTime);
  document.getElementById('finish-pts').textContent = `${player.totalDriftPoints.toLocaleString()} PTS`;
  document.getElementById('finish-topspeed').textContent = `${player.topSpeedKmh} KM/H`;
  document.getElementById('finish-dmg').textContent = `${Math.round(player.damage)}%`;
  finishOverlay.classList.remove('hidden');
  audio.playBeep(true);
}

function getPlayerRank() {
  let rank = 1;
  for (const r of racers) {
    if (!r.isPlayer && r.totalProgress > player.totalProgress) rank++;
  }
  return rank;
}

function triggerHeavyImpact(label, duration = 0.8) {
  slowMoTimer = Math.max(slowMoTimer, duration);
  shakeIntensity = Math.max(shakeIntensity, duration > 0.6 ? 0.55 : 0.28);

  // Flash crimson vignette & show dramatic banner
  damageFlashEl.style.opacity = '0.85';
  setTimeout(() => {
    damageFlashEl.style.opacity = '0';
  }, 190);

  if (duration >= 0.65) {
    impactTitle.textContent = label;
    impactCallout.classList.remove('hidden');
  }
}

function cycleCamera() {
  camMode = (camMode + 1) % 3;
  btnCam.textContent = CAM_LABELS[camMode];
}

function toggleSfxBtn() {
  const on = audio.toggleSfx();
  btnSound.textContent = on ? '🔊 SFX' : '🔇 SFX';
  btnSound.classList.toggle('muted', !on);
}

function toggleMusicBtn() {
  const on = audio.toggleMusic();
  btnMusic.textContent = on ? '🎵 BEAT' : '🎵 OFF';
  btnMusic.classList.toggle('muted', !on);
}

// --- UI Event Listeners ---
document.querySelectorAll('.car-option').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.car-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCarKey = btn.dataset.car;
    setupGrid(true);
  });
});

document.getElementById('btn-start-race').addEventListener('click', () => startSession('race'));
document.getElementById('btn-start-free').addEventListener('click', () => startSession('free'));
document.getElementById('btn-race-again').addEventListener('click', () => startSession(gameMode));
document.getElementById('btn-back-garage').addEventListener('click', openGarage);

btnCam.addEventListener('click', cycleCamera);
btnSound.addEventListener('click', toggleSfxBtn);
btnMusic.addEventListener('click', toggleMusicBtn);
btnMenu.addEventListener('click', openGarage);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

// --- HUD Update ---
function updateHud() {
  if (!player) return;

  const kmh = Math.round(Math.abs(player.speed) * 3.6);
  hudSpeed.textContent = String(kmh).padStart(3, '0');
  hudGear.textContent = player.speed < -0.5 ? 'R' : String(player.gear);

  // RPM segmented LEDs
  const litCount = Math.round(player.rpm * RPM_SEGMENTS);
  for (let i = 0; i < RPM_SEGMENTS; i++) {
    const seg = rpmEls[i];
    const lit = i < litCount;
    seg.className = 'rpm-seg' + (lit ? (i >= 18 ? ' lit red' : i >= 14 ? ' lit warn' : ' lit') : '');
  }

  nitroFill.style.width = `${Math.round(player.nitro)}%`;
  hudPts.textContent = `${player.totalDriftPoints.toLocaleString()} PTS`;
  const dmgInt = Math.round(player.damage);
  hudDmg.textContent = `DMG ${dmgInt}%`;
  hudDmg.classList.toggle('damaged', dmgInt >= 25);
  zoneLabel.textContent = player.zone;

  if (gameMode === 'race') {
    const rank = getPlayerRank();
    hudPos.innerHTML = `${rank}<span class="pill-sub">/${racers.length}</span>`;
    hudLap.innerHTML = `${Math.min(TOTAL_LAPS, player.lap)}<span class="pill-sub">/${TOTAL_LAPS}</span>`;
  }
  hudTime.textContent = formatTime(raceTime);

  // Drift banner
  if (player.isDrifting && player.driftScoreActive > 15) {
    driftBanner.classList.remove('hidden');
    driftMultEl.textContent = `×${player.driftMultiplier}`;
    driftCurrentEl.textContent = `+${Math.round(player.driftScoreActive * player.driftMultiplier).toLocaleString()}`;
  } else {
    driftBanner.classList.add('hidden');
  }

  // High-speed edge streaks & slow-mo vignette
  const speedNorm = THREE.MathUtils.clamp((kmh - 175) / 115, 0, 1);
  speedLinesEl.style.opacity = String(player.nitroActive ? Math.max(0.7, speedNorm) : speedNorm * 0.55);
  slowmoVigEl.style.opacity = slowMoTimer > 0 ? '1' : '0';

  minimap.render(player, racers);
}

// --- Camera Update ---
function updateCamera(rawDt, simDt) {
  if (!player) return;

  if (gameState === 'title') {
    // Cinematic slow showcase orbit around the chosen supercar on Fuji Overlook!
    titleOrbitAngle += rawDt * 0.22;
    const dist = 6.9;
    const tx = player.pos.x + Math.sin(player.heading + Math.PI + Math.sin(titleOrbitAngle) * 0.65) * dist;
    const tz = player.pos.z + Math.cos(player.heading + Math.PI + Math.sin(titleOrbitAngle) * 0.65) * dist;
    camera.position.set(tx, player.pos.y + 2.25, tz);
    camera.lookAt(player.pos.x - 1.2, player.pos.y + 0.9, player.pos.z - 2.0);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 54, rawDt * 4);
    camera.updateProjectionMatrix();
    return;
  }

  const speedRatio = THREE.MathUtils.clamp(Math.abs(player.speed) / 76, 0, 1.3);
  const targetFov =
    camMode === 2
      ? 72 + speedRatio * 14
      : 61 + speedRatio * 14 + (player.nitroActive ? 7 : 0) - (slowMoTimer > 0 ? 7 : 0);
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, rawDt * 6));
  camera.updateProjectionMatrix();

  if (camMode === 2) {
    // Hood / Windshield View
    const fwdX = Math.sin(player.heading);
    const fwdZ = Math.cos(player.heading);
    camera.position.set(player.pos.x + fwdX * 0.45, player.pos.y + 1.34, player.pos.z + fwdZ * 0.45);
    camera.lookAt(player.pos.x + fwdX * 36, player.pos.y + 1.0, player.pos.z + fwdZ * 36);
  } else {
    // Dynamic Chase Cam (swings outside gracefully when drifting + zooms slightly during slow-mo!)
    const camHeading = player.heading - player.driftAngle * 0.55;
    const baseDist = camMode === 1 ? 9.6 : 7.4;
    const baseHeight = camMode === 1 ? 3.55 : 2.75;
    const dist = baseDist + speedRatio * 0.85 - (slowMoTimer > 0 ? 1.2 : 0);
    const height = baseHeight - (slowMoTimer > 0 ? 0.35 : 0);

    const desiredPos = new THREE.Vector3(
      player.pos.x - Math.sin(camHeading) * dist,
      player.pos.y + height,
      player.pos.z - Math.cos(camHeading) * dist
    );
    const desiredLook = new THREE.Vector3(
      player.pos.x + Math.sin(player.heading) * 14,
      player.pos.y + 1.15,
      player.pos.z + Math.cos(player.heading) * 14
    );

    const smooth = Math.min(1, rawDt * (slowMoTimer > 0 ? 5.5 : 10.5));
    camPosSmooth.lerp(desiredPos, smooth);
    camLookSmooth.lerp(desiredLook, smooth);

    // Subtle speed rumble + impact shake
    const speedVib = speedRatio > 0.72 ? (speedRatio - 0.72) * 0.045 : 0;
    const totalShake = shakeIntensity + speedVib;
    const sx = (Math.random() - 0.5) * totalShake;
    const sy = (Math.random() - 0.5) * totalShake * 0.7;

    camera.position.set(camPosSmooth.x + sx, camPosSmooth.y + sy, camPosSmooth.z);
    camera.lookAt(camLookSmooth);
  }

  shakeIntensity = Math.max(0, shakeIntensity - rawDt * 1.45);
  // Keep sky dome & shadow frustum centered on player
  skyDome.position.copy(player.pos);
  sunLight.position.copy(player.pos).addScaledVector(sunDir, 110);
  sunLight.target.position.copy(player.pos);
  sunLight.target.updateMatrixWorld();
}

// --- Main Animation Loop ---
setupGrid(true);

const urlParams = new URLSearchParams(window.location.search);
const isCaptureDemo = urlParams.get('demo') === '1';

function computeDemoInput() {
  if (!player) return { throttle: 0, brake: 0, left: 0, right: 0, drift: false, nitro: false };
  const look = track.getPointAtDistance(player.trackS + 26, Math.sin(raceTime * 0.45) * 2.4);
  const dx = look.pos.x - player.pos.x;
  const dz = look.pos.z - player.pos.z;
  const desired = Math.atan2(dx, dz);
  let diff = desired - player.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  const left = diff > 0.04 ? Math.min(1, diff * 2.2) : 0;
  const right = diff < -0.04 ? Math.min(1, -diff * 2.2) : 0;
  // Stylish Spacebar drift through curves & cyan Nitro bursts on straightaways!
  const drift = player.speed > 34 && (Math.abs(diff) > 0.16 || (raceTime % 9.5 > 4.2 && raceTime % 9.5 < 6.4 && Math.abs(diff) > 0.06));
  const nitro = !drift && player.speed > 26 && player.nitro > 18 && (raceTime % 9.5 > 6.8 || raceTime < 3.6);
  return { throttle: 1, brake: 0, left, right, drift, nitro };
}

function tickFrame(rawDt) {
  // Slow-mo time dilation smoothing
  if (slowMoTimer > 0) {
    slowMoTimer = Math.max(0, slowMoTimer - rawDt);
    timeScale = THREE.MathUtils.lerp(timeScale, 0.26, Math.min(1, rawDt * 14));
    if (slowMoTimer <= 0) {
      impactCallout.classList.add('hidden');
    }
  } else {
    timeScale = THREE.MathUtils.lerp(timeScale, 1.0, Math.min(1, rawDt * 6));
  }

  const simDt = rawDt * timeScale;
  const input = isCaptureDemo ? computeDemoInput() : readInput();

  if (gameState === 'countdown') {
    countdownTimer -= rawDt;
    const curInt = Math.ceil(countdownTimer);
    if (curInt !== lastCountdownInt && curInt >= 1 && curInt <= 3) {
      lastCountdownInt = curInt;
      countdownNum.textContent = String(curInt);
      countdownNum.style.animation = 'none';
      void countdownNum.offsetWidth;
      countdownNum.style.animation = '';
      track.setStartLights(4 - curInt);
      audio.playBeep(false);
    }

    // Let player rev engine on the start line!
    player.rpm = THREE.MathUtils.lerp(player.rpm, input.throttle ? 0.82 : 0.16, rawDt * 8);
    if (countdownTimer <= 0) {
      gameState = 'racing';
      countdownNum.textContent = 'GO!';
      track.setStartLights(4);
      audio.playBeep(true);
      setTimeout(() => {
        if (gameState === 'racing') centerBanner.classList.add('hidden');
      }, 750);
    }

    audio.update({
      rpm: player.rpm,
      speed: 0,
      throttle: input.throttle,
      drifting: false,
      driftAngle: 0,
      nitroActive: false,
      timeScale: 1,
      racing: true,
      dt: rawDt
    });
    updateHud();
  } else if (gameState === 'racing') {
    raceTime += simDt;

    const callbacks = {
      onHeavyImpact: triggerHeavyImpact,
      onLapComplete: (newLap) => {
        if (gameMode === 'race' && newLap > TOTAL_LAPS) {
          finishRace();
        } else {
          audio.playBeep(true);
        }
      }
    };

    stepPlayerCar(player, input, track, particles, audio, callbacks, simDt);
    for (const r of racers) {
      if (!r.isPlayer) {
        stepAiCar(r, player, track, particles, simDt);
      }
    }
    resolveCarCollisions(racers, particles, audio, callbacks);

    audio.update({
      rpm: player.rpm,
      speed: Math.abs(player.speed),
      throttle: input.throttle,
      drifting: player.isDrifting,
      driftAngle: player.driftAngle,
      nitroActive: player.nitroActive,
      timeScale,
      racing: true,
      dt: rawDt
    });
    updateHud();
  } else if (gameState === 'finished') {
    stepAiCar(player, null, track, particles, simDt);
    for (const r of racers) {
      if (!r.isPlayer) stepAiCar(r, player, track, particles, simDt);
    }
    audio.update({
      rpm: 0.25,
      speed: player.speed,
      throttle: 0,
      drifting: false,
      driftAngle: 0,
      nitroActive: false,
      timeScale: 1,
      racing: false,
      dt: rawDt
    });
  }

  particles.update(simDt, camera);
  updateCamera(rawDt, simDt);
  renderer.render(scene, camera);
}

if (isCaptureDemo) {
  // Deterministic 1280x720 autopilot demo capture hook for showcase videos
  renderer.setPixelRatio(1);
  renderer.setSize(1280, 720, false);
  camera.aspect = 1280 / 720;
  camera.updateProjectionMatrix();
  window.__demoApi = {
    startRace: () => {
      titleOverlay.classList.add('hidden');
      finishOverlay.classList.add('hidden');
      hudElements.forEach((el) => el.classList.remove('hidden'));
      document.getElementById('hud-top-right')?.classList.add('hidden');
      setupGrid(true);
      raceTime = 0;
      gameMode = 'race';
      gameState = 'racing';
      centerBanner.classList.add('hidden');
      track.setStartLights(4);
      player.nitro = 85;
      player.speed = 32; // Launch right into thrilling action!
    },
    setCamera: (m) => { camMode = m; },
    step: (dt = 1 / 24) => {
      tickFrame(dt);
      return { kmh: Math.round(Math.abs(player.speed) * 3.6), drift: player.isDrifting, nitro: player.nitroActive };
    }
  };
} else {
  let prevTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    tickFrame(rawDt);
  }
  requestAnimationFrame(animate);
}
