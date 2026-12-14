import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dices,
  Flame,
  Gauge,
  RotateCcw,
  ShieldAlert,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { HighwayStage, stageToTerritory } from '../data/highwayStages';
import { pickRandomSideHustle, ResolvedSideHustle } from '../data/sideHustles';
import { CHARACTER_TRACKS, getRankTitle, getTrackAvatar } from '../data/territories';
import {
  createHighwayEnvironment,
  createHighwayPickupTruck,
  createRoadHazard,
  createRoadPickup,
  createSideHustlePortal,
  createSteelTollgate,
  LANE_XS,
  PickupTruckRig,
  TollgateRig,
} from '../three/highwayModels';
import {
  AnimatedCharacterRig,
  createAnimatedCharacterRig,
} from '../three/zakaDistrictScenery';
import { AvatarGender, Question, RigUpgrades, TrackId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { buildWhatsAppVictoryFlex } from '../utils/storage';

type RunPhase =
  | 'DRIVING'
  | 'SIDE_HUSTLE'
  | 'BRAKING_AT_GATE'
  | 'TOLLGATE_QUIZ'
  | 'GATE_SMASH'
  | 'STAGE_CLEARED'
  | 'GATE_LOCKED';

type PoolKind = 'barricade' | 'spikes' | 'cash' | 'rep' | 'hustle';

interface PooledObject {
  kind: PoolKind;
  mesh: THREE.Group;
  active: boolean;
  lane: 0 | 1 | 2;
  z: number;
  update?: (elapsed: number) => void;
  dispose: () => void;
}

export interface StageBreachOutcome {
  stage: HighwayStage;
  passed: boolean;
  correct: number;
  totalQuestions: number;
  roadCash: number;
  roadRep: number;
  quizCash: number;
  quizRep: number;
  bestStreak: number;
  missedAutopsies: { subject: string; autopsy: string }[];
}

interface HighwayRunner3DProps {
  stage: HighwayStage;
  hasNextStage: boolean;
  selectedTrack: TrackId;
  primaryGender: AvatarGender;
  grade7ClearedCount: number;
  rigUpgrades: RigUpgrades;
  crewName: string;
  totalBankroll: number;
  totalRespect: number;
  totalWantedStars: number;
  ownedCount: number;
  breachQuestions: Question[];
  onCollectCash: (amount: number) => void;
  onCollectRep: (amount: number) => void;
  onHazardHit: () => void;
  onSideHustleDisaster: (cashPenalty: number, reasonAutopsy: string, finalizeBust: boolean) => void;
  onQuizWrongAnswer: (autopsy: string) => void;
  onStageComplete: (outcome: StageBreachOutcome) => void;
  onNextStage: () => void;
  onRetryStage: () => void;
  onExitToGarage: () => void;
}

function detectSoftwareWebGL(): { supported: boolean; isSoftware: boolean } {
  const probe = document.createElement('canvas');
  const gl =
    (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
    (probe.getContext('webgl') as WebGLRenderingContext | null);
  if (!gl) return { supported: false, isSoftware: false };
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererName = debugExt
    ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
    : String(gl.getParameter(gl.RENDERER) || '');
  const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { supported: true, isSoftware };
}

export const HighwayRunner3D: React.FC<HighwayRunner3DProps> = ({
  stage,
  hasNextStage,
  selectedTrack,
  primaryGender,
  grade7ClearedCount,
  rigUpgrades,
  crewName,
  totalBankroll,
  totalRespect,
  totalWantedStars,
  ownedCount,
  breachQuestions,
  onCollectCash,
  onCollectRep,
  onHazardHit,
  onSideHustleDisaster,
  onQuizWrongAnswer,
  onStageComplete,
  onNextStage,
  onRetryStage,
  onExitToGarage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [phase, setPhase] = useState<RunPhase>('DRIVING');
  const [distanceLeft, setDistanceLeft] = useState<number>(stage.distanceMeters);
  const [speedKmh, setSpeedKmh] = useState<number>(Math.round(stage.baseSpeed * 3.1));
  const [nitroCharge, setNitroCharge] = useState<number>(100);
  const [nitroActive, setNitroActive] = useState<boolean>(false);
  const [roadToast, setRoadToast] = useState<{ text: string; tone: 'cash' | 'rep' | 'warn' } | null>(
    null
  );

  // Side Hustle Portal Encounter State
  const [activeHustle, setActiveHustle] = useState<ResolvedSideHustle | null>(null);
  const [hustlePickedIdx, setHustlePickedIdx] = useState<number | null>(null);
  const [hustleOutcome, setHustleOutcome] = useState<'win' | 'disaster' | null>(null);
  const seenHustleIdsRef = useRef<string[]>([]);

  // Tollgate 4-Question Breach Quiz State
  const [qIndex, setQIndex] = useState<number>(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizCorrect, setQuizCorrect] = useState<number>(0);
  const [quizStreak, setQuizStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [quizCash, setQuizCash] = useState<number>(0);
  const [quizRep, setQuizRep] = useState<number>(0);
  const [missedAutopsies, setMissedAutopsies] = useState<{ subject: string; autopsy: string }[]>([]);
  const [activeAutopsy, setActiveAutopsy] = useState<string | null>(null);
  const [roadHaul, setRoadHaul] = useState<{ cash: number; rep: number }>({ cash: 0, rep: 0 });
  const [copiedFlex, setCopiedFlex] = useState<boolean>(false);

  const enterSideHustleRef = useRef<() => void>(() => {});

  const propsRef = useRef({
    stage,
    selectedTrack,
    primaryGender,
    crewName,
    rigUpgrades,
    onCollectCash,
    onCollectRep,
    onHazardHit,
    onSideHustleDisaster,
  });
  propsRef.current = {
    stage,
    selectedTrack,
    primaryGender,
    crewName,
    rigUpgrades,
    onCollectCash,
    onCollectRep,
    onHazardHit,
    onSideHustleDisaster,
  };

  const simRef = useRef({
    phase: 'DRIVING' as RunPhase,
    lane: 1 as 0 | 1 | 2,
    truckX: 0,
    prevTruckX: 0,
    speed: stage.baseSpeed,
    distanceDriven: 0,
    nextSpawnDist: 75,
    wheelAngle: 0,
    nitroCharge: 100,
    nitroTimer: 0,
    slowTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    gateZ: -95,
    smashProgress: 0,
    roadCash: 0,
    roadRep: 0,
    hudTimer: 0,
    nextHustleDist: 145,
  });

  // Reset sim cleanly when stage mounts or key changes
  const phaseRef = useRef<RunPhase>('DRIVING');
  phaseRef.current = phase;

  // Touch swipe tracking
  const swipeRef = useRef<{ pointerId: number | null; startX: number; startY: number; fired: boolean }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    fired: false,
  });

  const sceneRef = useRef<THREE.Scene | null>(null);
  const truckRigRef = useRef<PickupTruckRig | null>(null);
  const heroCharRef = useRef<AnimatedCharacterRig | null>(null);
  const tollgateRigRef = useRef<TollgateRig | null>(null);

  const showToast = (text: string, tone: 'cash' | 'rep' | 'warn') => {
    setRoadToast({ text, tone });
    window.setTimeout(() => {
      setRoadToast((curr) => (curr?.text === text ? null : curr));
    }, 1350);
  };

  const shiftLane = (delta: -1 | 1) => {
    if (simRef.current.phase !== 'DRIVING') return;
    const next = Math.max(0, Math.min(2, simRef.current.lane + delta)) as 0 | 1 | 2;
    if (next !== simRef.current.lane) {
      simRef.current.lane = next;
      soundEngine.playClick();
    }
  };

  const triggerNitro = () => {
    const sim = simRef.current;
    if (sim.phase !== 'DRIVING') return;
    if (sim.nitroTimer > 0 || sim.nitroCharge < 28) return;
    sim.nitroTimer = 1.9;
    sim.nitroCharge = Math.max(0, sim.nitroCharge - 45);
    setNitroCharge(Math.round(sim.nitroCharge));
    setNitroActive(true);
    soundEngine.playNitroBoost();
  };

  // Swap truck livery or animated driver if user changes avatar, school name, or upgrades
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (truckRigRef.current) {
      scene.remove(truckRigRef.current.root);
      truckRigRef.current.dispose();
    }
    const nextTruck = createHighwayPickupTruck(
      selectedTrack,
      rigUpgrades,
      primaryGender,
      crewName
    );
    nextTruck.root.position.set(simRef.current.truckX, 0, 0);
    scene.add(nextTruck.root);
    truckRigRef.current = nextTruck;

    if (heroCharRef.current) {
      scene.remove(heroCharRef.current.root);
      heroCharRef.current.dispose();
    }
    const nextHero = createAnimatedCharacterRig(selectedTrack, 1.05, primaryGender);
    nextHero.root.visible = false;
    scene.add(nextHero.root);
    heroCharRef.current = nextHero;
  }, [selectedTrack, primaryGender, crewName, rigUpgrades]);

  // Keyboard Controls: A/D/Left/Right lanes, W/Up/Space Nitro, 1-4 Tollgate Breach
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();

      if (phaseRef.current === 'DRIVING') {
        if (k === 'a' || k === 'arrowleft') {
          e.preventDefault();
          shiftLane(-1);
        } else if (k === 'd' || k === 'arrowright') {
          e.preventDefault();
          shiftLane(1);
        } else if (k === 'w' || k === 'arrowup' || k === ' ') {
          e.preventDefault();
          triggerNitro();
        }
      } else if (phaseRef.current === 'TOLLGATE_QUIZ') {
        if (k === '1' || k === '2' || k === '3' || k === '4') {
          e.preventDefault();
          const idx = Number(k) - 1;
          handleSelectQuizOption(idx);
        }
      } else if (phaseRef.current === 'SIDE_HUSTLE') {
        if (k === '1' || k === '2' || k === '3' || k === '4') {
          e.preventDefault();
          const idx = Number(k) - 1;
          handleAnswerSideHustle(idx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, selectedOpt, breachQuestions, activeHustle, hustlePickedIdx]);

  // Main Three.js WebGL Mount & 60fps Highway Runner Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftware } = detectSoftwareWebGL();
    if (!supported) {
      setWebglError('WebGL is unavailable on this browser.');
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(340, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftware;
    if (!isSoftware) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics paused. Reload or tap Retry Stage.');
    };
    const onRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    // Scene, Warm Masvingo Golden-Hour Atmosphere & Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x47281b);
    scene.fog = new THREE.FogExp2(0x47281b, 0.0072);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfed7aa, 0x452718, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffcb78, 2.45);
    sun.position.set(24, 24, -48);
    sun.castShadow = !isSoftware;
    if (!isSoftware) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 115;
      const d = 32;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    scene.add(sun);

    // Warm golden-hour sun disc & soft atmospheric glow at horizon (-Z)
    const sunDiscGeo = new THREE.CircleGeometry(17, 24);
    const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, fog: false });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(20, 21, -195);
    const sunHaloGeo = new THREE.RingGeometry(17, 29, 28);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.35,
      fog: false,
    });
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.set(20, 21, -195.2);
    scene.add(sunDisc, sunHalo);

    // Chase Camera
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 250);
    camera.position.set(0, 4.1, 8.6);
    camera.lookAt(0, 1.4, -14);

    // Highway Environment (Red-earth roads, kopjes, maize, rondavels, Jerera market, Danda school)
    const env = createHighwayEnvironment(renderer.capabilities.getMaxAnisotropy());
    scene.add(env.root);

    // Hero Pickup / Rally Racer + Animated 3D Character standing beside rig at Tollgates
    const truckRig = createHighwayPickupTruck(
      propsRef.current.selectedTrack,
      propsRef.current.rigUpgrades,
      propsRef.current.primaryGender,
      propsRef.current.crewName
    );
    scene.add(truckRig.root);
    truckRigRef.current = truckRig;

    const heroChar = createAnimatedCharacterRig(
      propsRef.current.selectedTrack,
      1.05,
      propsRef.current.primaryGender
    );
    heroChar.root.visible = false;
    scene.add(heroChar.root);
    heroCharRef.current = heroChar;

    // Steel Graduation Tollgate (starts hidden far ahead until near stage end)
    const tollgate = createSteelTollgate(
      propsRef.current.stage.stageNumber,
      propsRef.current.stage.gateTitle
    );
    tollgate.root.position.set(0, 0, -140);
    tollgate.root.visible = false;
    scene.add(tollgate.root);
    tollgateRigRef.current = tollgate;

    // Object Pool for zero-GC lane hazards & pickups
    const pool: PooledObject[] = [];
    for (let i = 0; i < 4; i++) {
      const b = createRoadHazard('barricade');
      b.mesh.visible = false;
      scene.add(b.mesh);
      pool.push({ kind: 'barricade', mesh: b.mesh, active: false, lane: 0, z: 20, dispose: b.dispose });

      const s = createRoadHazard('spikes');
      s.mesh.visible = false;
      scene.add(s.mesh);
      pool.push({ kind: 'spikes', mesh: s.mesh, active: false, lane: 0, z: 20, dispose: s.dispose });

      const c = createRoadPickup('cash');
      c.mesh.visible = false;
      scene.add(c.mesh);
      pool.push({ kind: 'cash', mesh: c.mesh, active: false, lane: 0, z: 20, dispose: c.dispose });

      const r = createRoadPickup('rep');
      r.mesh.visible = false;
      scene.add(r.mesh);
      pool.push({ kind: 'rep', mesh: r.mesh, active: false, lane: 0, z: 20, dispose: r.dispose });
    }

    for (let i = 0; i < 2; i++) {
      const h = createSideHustlePortal();
      h.mesh.visible = false;
      scene.add(h.mesh);
      pool.push({
        kind: 'hustle',
        mesh: h.mesh,
        active: false,
        lane: 1,
        z: 20,
        update: h.update,
        dispose: h.dispose,
      });
    }

    const spawnFromPool = (kind: PoolKind, lane: 0 | 1 | 2, z: number) => {
      const item = pool.find((o) => !o.active && o.kind === kind);
      if (!item) return;
      item.active = true;
      item.lane = lane;
      item.z = z;
      item.mesh.position.set(LANE_XS[lane], 0, z);
      item.mesh.visible = true;
    };

    const spawnWave = (spawnZ: number) => {
      const sim = simRef.current;
      const stg = propsRef.current.stage;
      const openLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const hazardCount = Math.random() < (stg.stageNumber >= 3 ? 0.62 : 0.42) ? 2 : 1;
      const lanes: (0 | 1 | 2)[] = [0, 1, 2];
      let placedHazards = 0;

      for (const ln of lanes) {
        if (ln === openLane) continue;
        if (placedHazards < hazardCount) {
          const kind: PoolKind = Math.random() < 0.55 ? 'barricade' : 'spikes';
          spawnFromPool(kind, ln, spawnZ);
          placedHazards++;
        }
      }

      // Occasionally spawn a glowing Purple Side Hustle Portal in the open lane
      const canSpawnHustle =
        sim.distanceDriven >= sim.nextHustleDist &&
        sim.distanceDriven < stg.distanceMeters - 165;
      if (canSpawnHustle && Math.random() < 0.42) {
        spawnFromPool('hustle', openLane, spawnZ - 6);
        sim.nextHustleDist = sim.distanceDriven + 250;
      } else if (Math.random() < 0.72) {
        // Place Cash Crate or REP Orb in the open lane (72% chance)
        const pickupKind: PoolKind = Math.random() < 0.64 ? 'cash' : 'rep';
        spawnFromPool(pickupKind, openLane, spawnZ - 6);
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(340, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const _camPos = new THREE.Vector3(0, 4.1, 8.6);
    const _camLook = new THREE.Vector3(0, 1.4, -14);

    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;
    let swTimerId = 0;
    let disposed = false;

    const glCtx = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (isSoftware && isWebGL2) {
        const sync = glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        glCtx.flush();
        const check = () => {
          if (disposed) {
            if (sync) glCtx.deleteSync(sync);
            return;
          }
          const st = sync ? glCtx.clientWaitSync(sync, 0, 0) : glCtx.ALREADY_SIGNALED;
          if (st === glCtx.TIMEOUT_EXPIRED) {
            swTimerId = window.setTimeout(check, 20);
          } else {
            if (sync) glCtx.deleteSync(sync);
            swTimerId = window.setTimeout(next, 60);
          }
        };
        swTimerId = window.setTimeout(check, 20);
      } else if (isSoftware) {
        swTimerId = window.setTimeout(next, 80);
      } else {
        rafId = window.requestAnimationFrame(next);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const sim = simRef.current;
      const stg = propsRef.current.stage;
      const upg = propsRef.current.rigUpgrades;
      const activeTruck = truckRigRef.current;
      const activeHeroChar = heroCharRef.current;

      if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

      // Smooth 3-lane lateral snap (boosted by Suspension Upgrade)
      const targetX = LANE_XS[sim.lane];
      sim.prevTruckX = sim.truckX;
      const laneDamp = 15 + (upg.suspensionLevel - 1) * 4;
      sim.truckX = THREE.MathUtils.damp(sim.truckX, targetX, laneDamp, dt);
      const latVel = (sim.truckX - sim.prevTruckX) / Math.max(0.001, dt);

      // Speed & Phase Progression (boosted by Engine Upgrade)
      const engineBoost = (upg.engineLevel - 1) * 4.5;
      const nitroRechargeRate = 11 + (upg.engineLevel - 1) * 4;
      let distDelta = 0;
      let targetFov = 58;
      let braking = false;

      if (sim.phase === 'DRIVING') {
        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
          if (sim.nitroTimer === 0) setNitroActive(false);
        } else {
          sim.nitroCharge = Math.min(100, sim.nitroCharge + dt * nitroRechargeRate);
        }

        if (sim.slowTimer > 0) sim.slowTimer = Math.max(0, sim.slowTimer - dt);

        const targetSpeed =
          sim.nitroTimer > 0
            ? stg.nitroSpeed + engineBoost
            : sim.slowTimer > 0
            ? (stg.baseSpeed + engineBoost) * 0.56
            : stg.baseSpeed + engineBoost;
        sim.speed = THREE.MathUtils.damp(sim.speed, targetSpeed, 6, dt);
        distDelta = sim.speed * dt;
        sim.distanceDriven += distDelta;
        targetFov = sim.nitroTimer > 0 ? 69 : 58;

        // Spawn waves up until 90m before tollgate
        if (
          sim.distanceDriven < stg.distanceMeters - 95 &&
          sim.distanceDriven >= sim.nextSpawnDist
        ) {
          spawnWave(-145);
          sim.nextSpawnDist = sim.distanceDriven + stg.hazardInterval;
        }

        // Reveal & glide Tollgate toward truck in final 135m
        const remaining = stg.distanceMeters - sim.distanceDriven;
        if (remaining <= 135) {
          tollgate.root.visible = true;
          sim.gateZ = -remaining - 8.5;
          tollgate.root.position.set(0, 0, sim.gateZ);
        }

        if (remaining <= 0) {
          sim.phase = 'BRAKING_AT_GATE';
          setPhase('BRAKING_AT_GATE');
          setDistanceLeft(0);
          // Clear any lingering lane obstacles
          for (const item of pool) {
            item.active = false;
            item.mesh.visible = false;
          }
        }
      } else if (sim.phase === 'SIDE_HUSTLE') {
        braking = true;
        sim.speed = 0;
        sim.nitroTimer = 0;
        distDelta = 0;
      } else if (sim.phase === 'BRAKING_AT_GATE') {
        braking = true;
        sim.speed = THREE.MathUtils.damp(sim.speed, 0, 7.5, dt);
        distDelta = sim.speed * dt;
        sim.gateZ = Math.min(-7.8, sim.gateZ + distDelta);
        tollgate.root.visible = true;
        tollgate.root.position.set(0, 0, sim.gateZ);

        if (sim.speed < 1.2) {
          sim.speed = 0;
          sim.phase = 'TOLLGATE_QUIZ';
          setPhase('TOLLGATE_QUIZ');
          setSpeedKmh(0);
        }
      } else if (sim.phase === 'TOLLGATE_QUIZ' || sim.phase === 'GATE_LOCKED') {
        braking = true;
        sim.speed = 0;
        sim.nitroTimer = 0;
        tollgate.root.visible = true;
        tollgate.root.position.set(0, 0, -7.8);
      } else if (sim.phase === 'GATE_SMASH') {
        // Epic Nitro blast smashing through opening Steel Tollgate!
        sim.smashProgress = Math.min(1, sim.smashProgress + dt * 0.72);
        sim.nitroTimer = 0.5;
        sim.speed = THREE.MathUtils.damp(sim.speed, stg.nitroSpeed * 1.15, 7, dt);
        distDelta = sim.speed * dt;
        targetFov = 70;
        tollgate.setPassedState(sim.smashProgress);
        sim.gateZ += distDelta;
        tollgate.root.position.set(0, 0, sim.gateZ);

        if (sim.smashProgress >= 1) {
          tollgate.root.visible = false;
          sim.phase = 'STAGE_CLEARED';
          setPhase('STAGE_CLEARED');
        }
      } else if (sim.phase === 'STAGE_CLEARED') {
        sim.nitroTimer = 0;
        sim.speed = THREE.MathUtils.damp(sim.speed, stg.baseSpeed * 0.65, 4, dt);
        distDelta = sim.speed * dt;
      }

      // Move pooled obstacles & collectibles toward +Z and check collisions
      for (const item of pool) {
        if (!item.active) continue;
        item.z += distDelta;
        item.mesh.position.z = item.z;

        if (item.kind === 'cash' || item.kind === 'rep') {
          item.mesh.rotation.y = elapsed * 2.8;
          item.mesh.position.y = Math.sin(elapsed * 4 + item.z * 0.2) * 0.16;
        } else if (item.kind === 'hustle') {
          item.update?.(elapsed);
        }

        // Collision window around Z = 0 (Gold Coins & REP scaled by Solar Roof Booster)
        const solarBonus = upg.solarBoosterLevel - 1;
        if (Math.abs(item.z) < 2.35 && Math.abs(sim.truckX - LANE_XS[item.lane]) < 1.85) {
          if (item.kind === 'hustle' && sim.phase === 'DRIVING') {
            item.active = false;
            item.mesh.visible = false;
            enterSideHustleRef.current();
          } else if (item.kind === 'cash') {
            item.active = false;
            item.mesh.visible = false;
            const gained = 25 + solarBonus * 10;
            sim.roadCash += gained;
            setRoadHaul({ cash: sim.roadCash, rep: sim.roadRep });
            propsRef.current.onCollectCash(gained);
            soundEngine.playCashPickup();
            showToast(`+$${gained} Gold Coins!`, 'cash');
          } else if (item.kind === 'rep') {
            item.active = false;
            item.mesh.visible = false;
            const repGain = 20 + solarBonus * 8;
            sim.roadRep += repGain;
            sim.nitroCharge = Math.min(100, sim.nitroCharge + 35);
            setNitroCharge(Math.round(sim.nitroCharge));
            setRoadHaul({ cash: sim.roadCash, rep: sim.roadRep });
            propsRef.current.onCollectRep(repGain);
            soundEngine.playCashPickup();
            showToast(`+${repGain} REP & Nitro!`, 'rep');
          } else if (
            (item.kind === 'barricade' || item.kind === 'spikes') &&
            sim.invulnTimer <= 0 &&
            sim.phase === 'DRIVING'
          ) {
            item.active = false;
            item.mesh.visible = false;
            sim.invulnTimer = 1.1 + (upg.suspensionLevel - 1) * 0.45;
            sim.slowTimer = 1.05;
            sim.shakeTimer = 0.45;
            soundEngine.playHazardHit();
            propsRef.current.onHazardHit();
            showToast(
              item.kind === 'barricade' ? 'Exam Trap Hit! +1 ★' : 'Scam Spikes Hit! +1 ★',
              'warn'
            );
          }
        } else if (item.z > 14) {
          item.active = false;
          item.mesh.visible = false;
        }
      }

      // Scroll Highway Road & Roadside Scenery
      env.updateScroll(distDelta, elapsed);

      // Update Double-Cab Pickup Visuals, Suspension Bounce, Pitch & Exhaust
      if (activeTruck) {
        activeTruck.root.position.set(sim.truckX, 0, 0);
        const steerAngle = THREE.MathUtils.clamp(-latVel * 0.018, -0.26, 0.26);
        const rollTarget = -steerAngle * 0.72;

        // Suspension pitch: squat nose-up on Nitro boost, dive nose-down on braking
        const pitchTarget = braking
          ? -0.055
          : sim.nitroTimer > 0
          ? 0.045
          : Math.sin(sim.distanceDriven * 0.45) * 0.008;

        // Subtle suspension bounce over Masvingo tarmac bumps
        const speedNorm = Math.min(1.4, sim.speed / Math.max(1, stg.baseSpeed));
        const roadBump =
          (Math.sin(sim.distanceDriven * 0.92) * 0.024 +
            Math.sin(sim.distanceDriven * 2.35) * 0.012) *
          speedNorm;
        const jounce = sim.shakeTimer > 0 ? Math.sin(elapsed * 42) * 0.09 * sim.shakeTimer : 0;

        activeTruck.chassisGroup.position.y = THREE.MathUtils.damp(
          activeTruck.chassisGroup.position.y,
          roadBump + jounce,
          18,
          dt
        );
        activeTruck.chassisGroup.rotation.z = THREE.MathUtils.damp(
          activeTruck.chassisGroup.rotation.z,
          rollTarget,
          14,
          dt
        );
        activeTruck.chassisGroup.rotation.x = THREE.MathUtils.damp(
          activeTruck.chassisGroup.rotation.x,
          pitchTarget,
          10,
          dt
        );
        activeTruck.root.rotation.y = THREE.MathUtils.damp(
          activeTruck.root.rotation.y,
          steerAngle * 0.85,
          14,
          dt
        );

        const blinkHide = sim.invulnTimer > 0 && Math.floor(elapsed * 16) % 2 === 0;
        activeTruck.root.visible = !blinkHide;

        sim.wheelAngle -= distDelta / 0.45;
        for (const w of activeTruck.wheels) {
          w.rotation.x = sim.wheelAngle;
        }
        for (const fp of activeTruck.frontWheelPivots) {
          fp.rotation.y = THREE.MathUtils.damp(fp.rotation.y, steerAngle * 1.6, 16, dt);
        }

        activeTruck.brakeMat.emissiveIntensity = braking ? 3.5 : 0.9;
        const flamesOn = sim.nitroTimer > 0;
        for (const fl of activeTruck.nitroFlames) {
          fl.visible = flamesOn;
          if (flamesOn) {
            const flicker = 0.8 + Math.sin(elapsed * 52) * 0.28;
            fl.scale.set(1, flicker, 1);
          }
        }
        activeTruck.updateExhaust(dt, elapsed, sim.speed, flamesOn);
      }

      // Show animated 3D Hero Driver beside the pickup when stopped at Tollgate!
      if (activeHeroChar) {
        const showBeside = sim.phase === 'TOLLGATE_QUIZ' || sim.phase === 'GATE_LOCKED';
        activeHeroChar.root.visible = showBeside;
        if (showBeside) {
          activeHeroChar.root.position.set(sim.truckX + 1.85, 0, -0.35);
          activeHeroChar.root.rotation.y = 0.35;
          activeHeroChar.updateAnimation(elapsed, sim.phase === 'TOLLGATE_QUIZ' ? 'idle' : 'cheer');
        }
      }

      // Locked Cinematic Chase Camera with Hazard Shake + Nitro Vibration & FOV Warp
      const nitroActiveNow = sim.nitroTimer > 0;
      const hazardShakeX = sim.shakeTimer > 0 ? Math.sin(elapsed * 65) * 0.35 * sim.shakeTimer : 0;
      const hazardShakeY = sim.shakeTimer > 0 ? Math.cos(elapsed * 55) * 0.25 * sim.shakeTimer : 0;
      const nitroShakeX = nitroActiveNow ? Math.sin(elapsed * 58) * 0.045 : 0;
      const nitroShakeY = nitroActiveNow ? Math.cos(elapsed * 49) * 0.035 : 0;

      const camDesiredX = sim.truckX * 0.56 + hazardShakeX + nitroShakeX;
      const camDesiredY =
        (sim.phase === 'TOLLGATE_QUIZ' ? 3.55 : nitroActiveNow ? 3.95 : 4.15) +
        hazardShakeY +
        nitroShakeY;
      const camDesiredZ =
        sim.phase === 'TOLLGATE_QUIZ' ? 7.3 : nitroActiveNow ? 9.15 : 8.55;

      _camPos.x = THREE.MathUtils.damp(_camPos.x, camDesiredX, 10, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, camDesiredY, 8, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, camDesiredZ, 8, dt);
      camera.position.copy(_camPos);

      _camLook.x = THREE.MathUtils.damp(_camLook.x, sim.truckX * 0.65, 10, dt);
      _camLook.y = THREE.MathUtils.damp(
        _camLook.y,
        sim.phase === 'TOLLGATE_QUIZ' ? 2.55 : 1.45,
        8,
        dt
      );
      _camLook.z = -14;
      camera.lookAt(_camLook);

      const desiredFov = nitroActiveNow ? 71 : targetFov;
      if (Math.abs(camera.fov - desiredFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7, dt);
        camera.updateProjectionMatrix();
      }

      // Throttle HUD distance/speed React updates (~10fps)
      sim.hudTimer += dt;
      if (sim.hudTimer >= 0.1) {
        sim.hudTimer = 0;
        if (sim.phase === 'DRIVING') {
          setDistanceLeft(Math.max(0, Math.round(stg.distanceMeters - sim.distanceDriven)));
          setNitroCharge(Math.round(sim.nitroCharge));
        }
        setSpeedKmh(Math.round(sim.speed * 2.8));
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    if (isSoftware) {
      swTimerId = window.setTimeout(tick, 16);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(swTimerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);

      env.dispose();
      tollgate.dispose();
      pool.forEach((p) => p.dispose());
      if (truckRigRef.current) {
        truckRigRef.current.dispose();
        truckRigRef.current = null;
      }
      if (heroCharRef.current) {
        heroCharRef.current.dispose();
        heroCharRef.current = null;
      }
      sunDiscGeo.dispose();
      sunDiscMat.dispose();
      sunHaloGeo.dispose();
      sunHaloMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneRef.current = null;
      tollgateRigRef.current = null;
    };
  }, [stage.id]);

  // Side Hustle Portal Encounter Handler
  enterSideHustleRef.current = () => {
    const sim = simRef.current;
    sim.phase = 'SIDE_HUSTLE';
    sim.speed = 0;
    sim.nitroTimer = 0;
    setNitroActive(false);
    const hustle = pickRandomSideHustle(
      propsRef.current.selectedTrack === 'primary',
      seenHustleIdsRef.current
    );
    seenHustleIdsRef.current = [...seenHustleIdsRef.current, hustle.id];
    soundEngine.playSideHustlePortal();
    setActiveHustle(hustle);
    setHustlePickedIdx(null);
    setHustleOutcome(null);
    setPhase('SIDE_HUSTLE');
  };

  const handleAnswerSideHustle = (idx: number) => {
    if (phaseRef.current !== 'SIDE_HUSTLE' || !activeHustle || hustlePickedIdx !== null) return;
    setHustlePickedIdx(idx);
    const passed = idx === activeHustle.correctIndex;
    setHustleOutcome(passed ? 'win' : 'disaster');

    if (passed) {
      soundEngine.playSideHustleWin();
      simRef.current.roadCash += activeHustle.rewardCash;
      simRef.current.roadRep += activeHustle.rewardRep;
      setRoadHaul({ cash: simRef.current.roadCash, rep: simRef.current.roadRep });
      propsRef.current.onCollectCash(activeHustle.rewardCash);
      propsRef.current.onCollectRep(activeHustle.rewardRep);
      showToast(`2X SIDE HUSTLE! +$${activeHustle.rewardCash}`, 'cash');
    } else {
      soundEngine.playDisasterExplosion();
      simRef.current.shakeTimer = 0.85;
      propsRef.current.onSideHustleDisaster(
        activeHustle.stakeCash,
        activeHustle.trapAutopsy,
        false
      );
      showToast(`${activeHustle.disasterStamp} (-$${activeHustle.stakeCash})`, 'warn');
    }
  };

  const handleResumeAfterSideHustle = () => {
    if (!activeHustle) return;
    if (hustleOutcome === 'disaster' && totalWantedStars >= 5) {
      propsRef.current.onSideHustleDisaster(0, activeHustle.trapAutopsy, true);
      return;
    }
    soundEngine.playClick();
    setActiveHustle(null);
    setHustlePickedIdx(null);
    setHustleOutcome(null);
    simRef.current.invulnTimer = 1.8;
    simRef.current.phase = 'DRIVING';
    setPhase('DRIVING');
  };

  // Tollgate 4-Question Breach Handler
  const activeQuestion = breachQuestions[qIndex] ?? breachQuestions[0];

  const handleSelectQuizOption = (idx: number) => {
    if (phaseRef.current !== 'TOLLGATE_QUIZ' || selectedOpt !== null || !activeQuestion) return;
    setSelectedOpt(idx);

    const isRight = idx === activeQuestion.correctIndex;
    let nextCorrect = quizCorrect;
    let nextStreak = quizStreak;
    let nextBest = bestStreak;
    let nextCash = quizCash;
    let nextRep = quizRep;
    let nextMissed = missedAutopsies;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      const fever = nextStreak >= 3;
      const mult = fever ? 2 : 1;
      nextCash += 35 * mult;
      nextRep += 30 * mult;
      if (nextStreak === 3) {
        soundEngine.playFeverActivated();
      } else {
        soundEngine.playCorrect(fever);
      }
      setQuizCorrect(nextCorrect);
      setQuizStreak(nextStreak);
      setBestStreak(nextBest);
      setQuizCash(nextCash);
      setQuizRep(nextRep);
      setActiveAutopsy(null);
    } else {
      nextStreak = 0;
      setQuizStreak(0);
      soundEngine.playWrongSiren();
      setActiveAutopsy(activeQuestion.trapAutopsy);
      nextMissed = [
        ...missedAutopsies,
        { subject: activeQuestion.subject, autopsy: activeQuestion.trapAutopsy },
      ];
      setMissedAutopsies(nextMissed);
      onQuizWrongAnswer(activeQuestion.trapAutopsy);
    }

    const delayMs = isRight ? 780 : 1850;
    window.setTimeout(() => {
      if (qIndex + 1 < breachQuestions.length) {
        setQIndex((i) => i + 1);
        setSelectedOpt(null);
        setActiveAutopsy(null);
      } else {
        finishBreachQuiz(nextCorrect, nextBest, nextCash, nextRep, nextMissed);
      }
    }, delayMs);
  };

  const finishBreachQuiz = (
    finalCorrect: number,
    finalBest: number,
    finalQuizCash: number,
    finalQuizRep: number,
    finalMissed: { subject: string; autopsy: string }[]
  ) => {
    const passTarget = Math.ceil(breachQuestions.length / 2); // >= 50% (2/4)
    const passed = finalCorrect >= passTarget;
    const solarBonusMult = 1 + (propsRef.current.rigUpgrades.solarBoosterLevel - 1) * 0.15;
    const bonusBountyCash = passed ? Math.round(stage.bountyCash * solarBonusMult) : 0;
    const bonusBountyRep = passed ? Math.round(stage.bountyRep * solarBonusMult) : 0;

    onStageComplete({
      stage,
      passed,
      correct: finalCorrect,
      totalQuestions: breachQuestions.length,
      roadCash: simRef.current.roadCash,
      roadRep: simRef.current.roadRep,
      quizCash: finalQuizCash + bonusBountyCash,
      quizRep: finalQuizRep + bonusBountyRep,
      bestStreak: finalBest,
      missedAutopsies: finalMissed,
    });

    if (passed) {
      soundEngine.playGateSmash();
      soundEngine.playMissionPassed();
      simRef.current.phase = 'GATE_SMASH';
      simRef.current.smashProgress = 0;
      setPhase('GATE_SMASH');
    } else {
      soundEngine.playGateLocked();
      simRef.current.phase = 'GATE_LOCKED';
      setPhase('GATE_LOCKED');
    }
  };

  // Touch Swipe Handlers across 3D Viewport
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'DRIVING') return;
    if (e.target instanceof HTMLElement && e.target.closest('button')) return;
    swipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      fired: false,
    };
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (sw.pointerId !== e.pointerId || sw.fired || phaseRef.current !== 'DRIVING') return;
    const dx = e.clientX - sw.startX;
    const dy = e.clientY - sw.startY;
    if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(dy)) {
      sw.fired = true;
      shiftLane(dx < 0 ? -1 : 1);
    } else if (dy <= -34 && Math.abs(dy) > Math.abs(dx)) {
      sw.fired = true;
      triggerNitro();
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeRef.current.pointerId === e.pointerId) {
      swipeRef.current.pointerId = null;
    }
  };

  const isGrade7 = selectedTrack === 'primary';
  const avatar = getTrackAvatar(selectedTrack, primaryGender);
  const trackObj = CHARACTER_TRACKS.find((t) => t.id === selectedTrack) ?? CHARACTER_TRACKS[0];
  const progressPct = Math.min(
    100,
    Math.round(((stage.distanceMeters - distanceLeft) / stage.distanceMeters) * 100)
  );

  const stageTerritory = stageToTerritory(stage);
  const totalStageCash = roadHaul.cash + quizCash + (phase === 'STAGE_CLEARED' ? stage.bountyCash : 0);
  const totalStageRep = roadHaul.rep + quizRep + (phase === 'STAGE_CLEARED' ? stage.bountyRep : 0);

  const flexText = buildWhatsAppVictoryFlex({
    mode: 'solo',
    territoryName: `${stageTerritory.name} (${stage.gateTitle})`,
    crewName,
    trackName: trackObj.name,
    avatarName: avatar.name,
    cashEarned: totalStageCash,
    repEarned: totalStageRep,
    totalBankroll,
    totalRespect,
    ownedCount,
    correct: quizCorrect,
    totalQuestions: breachQuestions.length,
    bestStreak,
    isGrade7,
    grade7ClearedCount,
  });

  const handleCopyFlex = async () => {
    try {
      await navigator.clipboard.writeText(flexText);
      setCopiedFlex(true);
      window.setTimeout(() => setCopiedFlex(false), 2400);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = flexText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedFlex(true);
      window.setTimeout(() => setCopiedFlex(false), 2400);
    }
  };

  return (
    <section className="space-y-3">
      {/* Top Highway Stage Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131823] px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src={avatar.portrait}
            alt={avatar.name}
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg object-cover object-top border border-amber-400/60 shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-amber-400">{stage.name}</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-300">
                Driver: <strong className="text-white">{avatar.name}</strong> ({avatar.roleLabel})
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-semibold text-sky-300">{crewName}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 w-36 sm:w-52 overflow-hidden rounded-full bg-[#0B0E14] border border-white/10">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-150"
                />
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-slate-300">
                {distanceLeft > 0 ? `${distanceLeft}m to Tollgate` : 'AT TOLLGATE'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onExitToGarage();
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white whitespace-nowrap"
        >
          Change Driver / Stage
        </button>
      </div>

      {/* 3D Highway Viewport (Zero backdrop-filter over WebGL canvas) */}
      <div
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        style={{ touchAction: 'none' }}
        className="relative h-[470px] sm:h-[550px] lg:h-[590px] w-full overflow-hidden rounded-xl border border-white/15 bg-[#1C1210] select-none"
      >
        <div ref={mountRef} className="h-full w-full" />

        {webglError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0E14] p-6 text-center">
            <ShieldAlert className="h-10 w-10 text-amber-400 mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-white">{webglError}</p>
          </div>
        )}

        {/* Top-Left Speedometer & Haul HUD */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-[#0B0E14]/90 px-3 py-1.5 font-mono-num text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-amber-300">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              {speedKmh} km/h
            </span>
            <span className="text-slate-600">|</span>
            <span className="font-bold text-emerald-400">+${roadHaul.cash}</span>
            <span className="font-bold text-sky-400">+{roadHaul.rep} REP</span>
          </div>

          {roadToast && (
            <div
              className={`rounded-lg border px-3 py-1.5 font-mono-num text-xs font-bold shadow-lg ${
                roadToast.tone === 'cash'
                  ? 'border-emerald-400/60 bg-[#07261D]/95 text-emerald-300'
                  : roadToast.tone === 'rep'
                  ? 'border-sky-400/60 bg-[#0B1E2E]/95 text-sky-300'
                  : 'border-red-500/70 bg-[#280D12]/95 text-red-200'
              }`}
            >
              {roadToast.text}
            </div>
          )}
        </div>

        {/* Top-Right Controls Tip */}
        {phase === 'DRIVING' && (
          <div className="pointer-events-none absolute top-3 right-3 hidden sm:block rounded-lg border border-white/15 bg-[#0B0E14]/88 px-3 py-1.5 text-[11px] font-medium text-slate-300">
            A / D or Arrows: Switch Lanes · W / Space: Nitro
          </div>
        )}

        {/* Driving Touch Controls (Bottom Left/Right Lane Snappers + Center-Right Nitro) */}
        {phase === 'DRIVING' && (
          <>
            <div className="absolute bottom-4 left-4 flex items-center gap-2">
              <button
                type="button"
                aria-label="Steer Left Lane"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  shiftLane(-1);
                }}
                className="flex h-14 w-16 items-center justify-center rounded-xl border border-white/25 bg-[#0B0E14]/88 text-white shadow-lg active:scale-95 active:bg-amber-500 active:text-black"
              >
                <ChevronLeft className="h-7 w-7" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Steer Right Lane"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  shiftLane(1);
                }}
                className="flex h-14 w-16 items-center justify-center rounded-xl border border-white/25 bg-[#0B0E14]/88 text-white shadow-lg active:scale-95 active:bg-amber-500 active:text-black"
              >
                <ChevronRight className="h-7 w-7" aria-hidden="true" />
              </button>
            </div>

            <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 hidden md:block rounded-full bg-[#0B0E14]/85 px-3 py-1 text-[11px] font-semibold text-slate-300 border border-white/10">
              Swipe Left / Right or Tap Buttons · Dodge Red Traps · Smash $ Crates
            </div>

            <div className="absolute bottom-4 right-4 flex flex-col items-end gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerNitro();
                }}
                disabled={nitroCharge < 28 && !nitroActive}
                className={`inline-flex h-14 min-w-[116px] items-center justify-center gap-2 rounded-xl border px-4 font-display text-lg font-extrabold tracking-wide shadow-xl transition active:scale-95 ${
                  nitroActive
                    ? 'border-sky-300 bg-sky-400 text-black'
                    : nitroCharge >= 28
                    ? 'border-amber-300 bg-amber-500 text-black hover:bg-amber-400'
                    : 'border-white/15 bg-[#0B0E14]/85 text-slate-500'
                }`}
              >
                <Zap className="h-5 w-5" aria-hidden="true" />
                <span>{nitroActive ? 'NITRO!' : 'NITRO'}</span>
              </button>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#0B0E14]/90 border border-white/15">
                <div
                  style={{ width: `${nitroCharge}%` }}
                  className="h-full bg-sky-400 transition-all duration-100"
                />
              </div>
            </div>
          </>
        )}

        {/* Braking Banner */}
        {phase === 'BRAKING_AT_GATE' && (
          <div className="pointer-events-none absolute inset-x-4 bottom-6 mx-auto max-w-md rounded-xl border border-red-500/70 bg-[#180E12]/95 px-4 py-3 text-center shadow-2xl">
            <div className="font-display text-2xl font-extrabold tracking-wide text-red-400">
              {isGrade7 ? 'GRADE 7 PROMOTION TOLLGATE AHEAD!' : 'TOLLGATE CHECKPOINT AHEAD!'}
            </div>
            <p className="text-xs text-slate-300">
              {isGrade7
                ? `Score ≥50% (Grade C / Units 1–5) to promote ${crewName} toward Grade 7 Graduation!`
                : 'Pass ≥50% (2/4) on the Breach Challenge to smash the gate open.'}
            </p>
          </div>
        )}

        {/* PURPLE SIDE HUSTLE PORTAL ENCOUNTER OVERLAY */}
        {phase === 'SIDE_HUSTLE' && activeHustle && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/82 p-3 sm:p-5 overflow-y-auto">
            <motion.div
              key={hustleOutcome === 'disaster' ? 'hustle-disaster' : 'hustle-normal'}
              animate={
                hustleOutcome === 'disaster'
                  ? { x: [0, -14, 14, -10, 10, -5, 5, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.42 }}
              className={`w-full max-w-2xl rounded-xl border bg-[#131823]/98 p-4 sm:p-6 shadow-2xl space-y-3.5 ${
                hustleOutcome === 'disaster'
                  ? 'border-red-500'
                  : hustleOutcome === 'win'
                  ? 'border-emerald-400'
                  : 'border-purple-400/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-purple-400/60 bg-purple-500/20 text-purple-300">
                    <Dices className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                      Side Hustle Portal · {activeHustle.tagline}
                    </div>
                    <div className="font-display text-xl font-bold tracking-wide text-white">
                      {activeHustle.title}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-num text-xs">
                  <div className="font-bold text-emerald-300">
                    2X WIN: +${activeHustle.rewardCash} · +{activeHustle.rewardRep} REP
                  </div>
                  <div className="font-semibold text-red-300">
                    DISASTER: -${activeHustle.stakeCash} · +2 ★
                  </div>
                </div>
              </div>

              <h3 className="text-sm sm:text-base font-bold leading-snug text-[#F4F1EA]">
                {activeHustle.question}
              </h3>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeHustle.options.map((opt, idx) => {
                  const answered = hustlePickedIdx !== null;
                  const isCorrectOpt = idx === activeHustle.correctIndex;
                  const isPicked = idx === hustlePickedIdx;

                  let btnCls =
                    'border-white/15 bg-[#0B0E14] text-slate-100 hover:border-purple-400/70 hover:bg-[#192030]';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnCls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                    } else if (isPicked) {
                      btnCls = 'border-red-500 bg-red-500/25 text-red-200';
                    } else {
                      btnCls = 'border-white/10 bg-[#0B0E14]/60 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerSideHustle(idx)}
                      className={`flex min-h-[46px] items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs sm:text-sm font-medium transition ${btnCls}`}
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/10 font-mono-num text-[11px] font-bold text-purple-300">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hustleOutcome === 'win' && (
                <div className="rounded-lg border border-emerald-400/60 bg-emerald-950/60 p-3 space-y-1">
                  <div className="flex items-center gap-2 font-display text-xl font-extrabold text-emerald-300">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                    <span>2X PAYOUT SECURED! +${activeHustle.rewardCash} &amp; +{activeHustle.rewardRep} REP</span>
                  </div>
                  <p className="text-xs text-emerald-100">{activeHustle.winStory}</p>
                </div>
              )}

              {hustleOutcome === 'disaster' && (
                <div className="rounded-lg border-2 border-red-500 bg-[#2A0B12] p-3 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-2xl font-extrabold tracking-wider text-red-400">
                      <Skull className="h-5 w-5" aria-hidden="true" />
                      {activeHustle.disasterStamp}
                    </span>
                    <span className="rounded bg-red-500/25 px-2 py-0.5 font-mono-num text-xs font-bold text-red-200">
                      -${activeHustle.stakeCash} · +2 ★ WANTED
                    </span>
                  </div>
                  <p className="text-xs text-red-100">{activeHustle.disasterStory}</p>
                  <p className="text-[11px] text-amber-200">
                    <AlertTriangle className="inline h-3.5 w-3.5 mr-1 -mt-0.5" aria-hidden="true" />
                    {activeHustle.trapAutopsy}
                  </p>
                </div>
              )}

              {hustleOutcome && (
                <button
                  type="button"
                  onClick={handleResumeAfterSideHustle}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-extrabold transition ${
                    hustleOutcome === 'disaster' && totalWantedStars >= 5
                      ? 'bg-red-500 text-white hover:bg-red-400'
                      : 'bg-amber-500 text-black hover:bg-amber-400'
                  }`}
                >
                  <span>
                    {hustleOutcome === 'disaster' && totalWantedStars >= 5
                      ? '5 ★ BUSTED — View Debrief'
                      : 'Hit the Gas & Resume Highway Run'}
                  </span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </motion.div>
          </div>
        )}

        {/* 4-QUESTION TOLLGATE BREACH CHALLENGE OVERLAY */}
        {phase === 'TOLLGATE_QUIZ' && activeQuestion && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/78 p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-xl border border-amber-400/50 bg-[#131823]/98 p-4 sm:p-6 shadow-2xl space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {isGrade7 ? 'Grade 7 Promotion Gate · ' : ''}
                    {stage.gateTitle} · Breach Question {qIndex + 1}/{breachQuestions.length}
                  </div>
                  <div className="text-xs text-slate-400">{activeQuestion.subject}</div>
                </div>
                <div className="flex items-center gap-2 font-mono-num text-xs">
                  {quizStreak >= 3 && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 font-bold text-black">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      FEVER 2x
                    </span>
                  )}
                  <span className="rounded border border-white/15 bg-[#0B0E14] px-2.5 py-1 font-bold text-emerald-400">
                    Hits: {quizCorrect}/{breachQuestions.length}
                  </span>
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-bold leading-snug text-[#F4F1EA]">
                {activeQuestion.question}
              </h3>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeQuestion.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrectOpt = idx === activeQuestion.correctIndex;
                  const isPicked = idx === selectedOpt;

                  let btnCls =
                    'border-white/15 bg-[#0B0E14] text-slate-100 hover:border-amber-400/60 hover:bg-[#192030]';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnCls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                    } else if (isPicked) {
                      btnCls = 'border-red-500 bg-red-500/20 text-red-200';
                    } else {
                      btnCls = 'border-white/10 bg-[#0B0E14]/60 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectQuizOption(idx)}
                      className={`flex min-h-[48px] items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs sm:text-sm font-medium transition ${btnCls}`}
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/10 font-mono-num text-[11px] font-bold text-amber-300">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {activeAutopsy && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/50 bg-[#1B1016] px-3.5 py-2.5 text-xs text-red-100"
                >
                  <span className="font-bold uppercase tracking-wider text-amber-300">
                    Trap Autopsy:{' '}
                  </span>
                  <span>{activeAutopsy}</span>
                </div>
              )}

              <div className="text-[11px] text-slate-400 text-right hidden sm:block">
                Tip: Press keys <span className="font-mono-num text-amber-300">1 – 4</span> to fire answers fast
              </div>
            </div>
          </div>
        )}

        {/* NITRO GATE SMASH CINEMATIC BANNER */}
        {phase === 'GATE_SMASH' && (
          <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-lg text-center">
            <div className="inline-block rounded-xl border-2 border-emerald-400 bg-[#07261D]/95 px-6 py-4 shadow-2xl">
              <div className="font-display text-4xl sm:text-5xl font-extrabold italic tracking-wide text-emerald-300">
                NITRO GATE BREACH!
              </div>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-white">
                {stage.gateTitle} SMASHED OPEN!
              </p>
            </div>
          </div>
        )}

        {/* STAGE CLEARED OR GATE LOCKED OUTCOME OVERLAY */}
        {(phase === 'STAGE_CLEARED' || phase === 'GATE_LOCKED') && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/86 p-3 sm:p-5 overflow-y-auto">
            <div
              className={`w-full max-w-xl rounded-xl border bg-[#131823]/98 p-4 sm:p-6 shadow-2xl space-y-4 ${
                phase === 'STAGE_CLEARED' ? 'border-emerald-400/50' : 'border-red-500/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
                    phase === 'STAGE_CLEARED'
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                      : 'border-red-500/60 bg-red-500/20 text-red-400'
                  }`}
                >
                  {phase === 'STAGE_CLEARED' ? (
                    <Trophy className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h3
                    className={`font-display text-3xl font-extrabold tracking-wide ${
                      phase === 'STAGE_CLEARED' ? 'text-emerald-300' : 'text-red-400'
                    }`}
                  >
                    {phase === 'STAGE_CLEARED'
                      ? isGrade7
                        ? grade7ClearedCount >= 8
                          ? 'GRADE 7 GRADUATED! UNITS 1–5!'
                          : 'GRADE 7 TOLLGATE PROMOTED!'
                        : 'STAGE CLEARED! RESPECT +'
                      : 'GATE LOCKED — RETRY STAGE'}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {phase === 'STAGE_CLEARED'
                      ? isGrade7
                        ? `${crewName} passed Grade C (${quizCorrect}/${breachQuestions.length}) · Grade 7 Gates: ${grade7ClearedCount}/8 · Rank: ${getRankTitle(totalRespect)}`
                        : `${stage.name} breached (${quizCorrect}/${breachQuestions.length} hits) · Rank: ${getRankTitle(
                            totalRespect
                          )}`
                      : `Scored ${quizCorrect}/${breachQuestions.length} — need ≥50% (2/4 Grade C Pass) to smash the ${stage.gateTitle}.`}
                  </p>
                </div>
              </div>

              {/* Haul Metrics */}
              <div className="grid grid-cols-3 gap-2.5 font-mono-num">
                <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-2.5">
                  <div className="text-[10px] text-slate-400">Breach Hits</div>
                  <div className="text-base font-bold text-white">
                    {quizCorrect}/{breachQuestions.length}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-2.5">
                  <div className="text-[10px] text-slate-400">Cash Haul</div>
                  <div className="text-base font-bold text-emerald-400">+${totalStageCash}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-2.5">
                  <div className="text-[10px] text-slate-400">REP Earned</div>
                  <div className="text-base font-bold text-amber-300">+{totalStageRep}</div>
                </div>
              </div>

              {/* Trap Autopsies on any missed questions */}
              {missedAutopsies.length > 0 && (
                <div className="rounded-lg border border-red-500/35 bg-[#1B1016] p-3 space-y-1.5 max-h-28 overflow-y-auto">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Trap Autopsy Recap
                  </div>
                  {missedAutopsies.slice(0, 2).map((m, i) => (
                    <p key={i} className="text-xs text-slate-200 leading-snug">
                      <strong className="text-red-300">{m.subject}:</strong> {m.autopsy}
                    </p>
                  ))}
                </div>
              )}

              {/* 1-Tap Copy WhatsApp Victory Flex */}
              <button
                type="button"
                onClick={() => void handleCopyFlex()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/18 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/28"
              >
                {copiedFlex ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Copied WhatsApp Victory Flex ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy WhatsApp Victory Flex</span>
                  </>
                )}
              </button>

              {/* Stage Progression Actions */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                {phase === 'STAGE_CLEARED' && hasNextStage ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onNextStage();
                    }}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400"
                  >
                    <span>Drive Stage {stage.stageNumber + 1}</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onRetryStage();
                    }}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {phase === 'GATE_LOCKED' ? 'Retry Stage Now' : 'Drive Stage Again'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onExitToGarage();
                  }}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Garage &amp; Stages
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
