import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Copy,
  Dices,
  Flame,
  Gauge,
  Radio,
  RotateCcw,
  ShieldAlert,
  Skull,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { classifyQuestionCategory, ZIMSEC_CATEGORIES } from '../data/dailyMissions';
import { getVehicleSpec } from '../data/fleet';
import { HighwayStage, stageToTerritory } from '../data/highwayStages';
import { pickRandomSideHustle, ResolvedSideHustle } from '../data/sideHustles';
import { CHARACTER_TRACKS, getRankTitle, getTrackAvatar } from '../data/territories';
import {
  createCartoonSkyDome,
  createHighwayEnvironment,
  createHighwayPickupTruck,
  createPhotorealHorizonBackdrop,
  createPhotorealTrafficRig,
  createPhotorealVehicleRig,
  createRoadHazard,
  createRoadPickup,
  createSideHustlePortal,
  createSteelTollgate,
  HighwayEnvironmentRig,
  LANE_XS,
  PhotorealHorizonRig,
  PhotorealTrafficRig,
  PickupTruckRig,
  TollgateRig,
} from '../three/highwayModels';
import {
  AnimatedCharacterRig,
  createAnimatedCharacterRig,
} from '../three/zakaDistrictScenery';
import { AvatarGender, Question, RigUpgrades, TrackId, VehicleId } from '../types/game';
import {
  getFleetVehicleSprite,
  loadPhotorealFleetSprites,
  loadPhotorealHorizonCanvas,
  PhotorealFleetBundle,
  usePhotorealFleet,
  usePhotorealSprites,
} from '../utils/photorealAssets';
import { soundEngine, ZakaFmStation } from '../utils/soundEngine';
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
  selectedVehicle: VehicleId;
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
  onQuestionAnswered?: (question: Question, isCorrect: boolean) => void;
  focusedMissionLabel?: string | null;
  onStageComplete: (outcome: StageBreachOutcome) => void;
  onNextStage: () => void;
  onRetryStage: () => void;
  onExitToGarage: () => void;
  onOpenGarageModal?: () => void;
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
  selectedVehicle,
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
  onQuestionAnswered,
  focusedMissionLabel,
  onStageComplete,
  onNextStage,
  onRetryStage,
  onExitToGarage,
  onOpenGarageModal,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const defaultRainStage = stage.stageNumber === 3 || stage.stageNumber === 6;
  const [webglError, setWebglError] = useState<string | null>(null);
  const [phase, setPhase] = useState<RunPhase>('DRIVING');
  const [distanceLeft, setDistanceLeft] = useState<number>(stage.distanceMeters);
  const [speedKmh, setSpeedKmh] = useState<number>(Math.round(stage.baseSpeed * 2.8));
  const [nitroCharge, setNitroCharge] = useState<number>(100);
  const [nitroActive, setNitroActive] = useState<boolean>(false);
  const [isBraking, setIsBraking] = useState<boolean>(false);
  const [isRaining, setIsRaining] = useState<boolean>(defaultRainStage);
  const [zakaStation, setZakaStation] = useState<ZakaFmStation>(() =>
    soundEngine.getZakaFMStation()
  );
  const [roadToast, setRoadToast] = useState<{ text: string; tone: 'cash' | 'rep' | 'warn' } | null>(
    null
  );
  const photorealSprites = usePhotorealSprites();
  const fleetSprites = usePhotorealFleet();
  const vehicleSpec = getVehicleSpec(selectedVehicle);
  const activeVehicleSprite = getFleetVehicleSprite(fleetSprites, selectedVehicle);

  const isRainingRef = useRef<boolean>(defaultRainStage);
  isRainingRef.current = isRaining;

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
  const [lastQuizResult, setLastQuizResult] = useState<{
    isRight: boolean;
    nextCorrect: number;
    nextBest: number;
    nextCash: number;
    nextRep: number;
    nextMissed: { subject: string; autopsy: string }[];
  } | null>(null);
  const [roadHaul, setRoadHaul] = useState<{ cash: number; rep: number }>({ cash: 0, rep: 0 });
  const [copiedFlex, setCopiedFlex] = useState<boolean>(false);

  const enterSideHustleRef = useRef<() => void>(() => {});

  const propsRef = useRef({
    stage,
    selectedTrack,
    selectedVehicle,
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
    selectedVehicle,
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
    isBraking: false,
    lastOpenLane: 1 as 0 | 1 | 2,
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
  const envRef = useRef<HighwayEnvironmentRig | null>(null);
  const horizonRigRef = useRef<PhotorealHorizonRig | null>(null);
  const fleetBundleRef = useRef<PhotorealFleetBundle | null>(null);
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
    soundEngine.unlock();
    if (simRef.current.phase !== 'DRIVING') return;
    const next = Math.max(0, Math.min(2, simRef.current.lane + delta)) as 0 | 1 | 2;
    if (next !== simRef.current.lane) {
      simRef.current.lane = next;
      soundEngine.playClick();
    }
  };

  const triggerNitro = () => {
    soundEngine.unlock();
    const sim = simRef.current;
    if (sim.phase !== 'DRIVING') return;
    if (sim.nitroTimer > 0 || sim.nitroCharge < 28) return;
    const vSpec = getVehicleSpec(propsRef.current.selectedVehicle);
    sim.isBraking = false;
    setIsBraking(false);
    sim.nitroTimer = 1.9;
    sim.nitroCharge = Math.max(0, sim.nitroCharge - 45 * vSpec.nitroDrainMult);
    setNitroCharge(Math.round(sim.nitroCharge));
    setNitroActive(true);
    soundEngine.playNitroBoost();
  };

  const startBraking = () => {
    soundEngine.unlock();
    const sim = simRef.current;
    if (sim.phase !== 'DRIVING') return;
    if (!sim.isBraking) {
      sim.isBraking = true;
      setIsBraking(true);
      if (sim.nitroTimer > 0) {
        sim.nitroTimer = 0;
        setNitroActive(false);
      }
      if (sim.speed > 14.5) {
        soundEngine.playBrakeDecel();
      }
    }
  };

  const stopBraking = () => {
    if (simRef.current.isBraking) {
      simRef.current.isBraking = false;
      setIsBraking(false);
    }
  };

  const handleToggleWeather = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    setIsRaining((prev) => {
      const next = !prev;
      isRainingRef.current = next;
      envRef.current?.setWeather(next);
      horizonRigRef.current?.setWeather(next);
      soundEngine.setWeather(next ? 'rain' : 'dry');
      return next;
    });
  };

  const handleSelectZakaStation = (station: ZakaFmStation) => {
    soundEngine.unlock();
    soundEngine.playClick();
    const active = soundEngine.setZakaFMStation(station);
    setZakaStation(active);
  };

  // Swap vehicle chassis, livery, or animated driver if user changes vehicle, avatar, school name, or upgrades
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (truckRigRef.current) {
      scene.remove(truckRigRef.current.root);
      truckRigRef.current.dispose();
    }
    const fleetSprite = getFleetVehicleSprite(fleetBundleRef.current, selectedVehicle);
    const nextTruck = fleetSprite
      ? createPhotorealVehicleRig(
          fleetSprite,
          selectedTrack,
          rigUpgrades,
          primaryGender,
          crewName,
          selectedVehicle
        )
      : createHighwayPickupTruck(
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
  }, [selectedTrack, primaryGender, crewName, rigUpgrades, selectedVehicle]);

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
        } else if (k === 's' || k === 'arrowdown') {
          e.preventDefault();
          startBraking();
        }
      } else if (phaseRef.current === 'TOLLGATE_QUIZ') {
        if (selectedOpt === null && (k === '1' || k === '2' || k === '3' || k === '4')) {
          e.preventDefault();
          const idx = Number(k) - 1;
          handleSelectQuizOption(idx);
        } else if (selectedOpt !== null && (k === 'enter' || k === ' ')) {
          e.preventDefault();
          handleAdvanceTollgateQuiz();
        }
      } else if (phaseRef.current === 'SIDE_HUSTLE') {
        if (k === '1' || k === '2' || k === '3' || k === '4') {
          e.preventDefault();
          const idx = Number(k) - 1;
          handleAnswerSideHustle(idx);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 's' || k === 'arrowdown') {
        stopBraking();
      }
    };

    const handleWindowBlur = () => {
      stopBraking();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex, selectedOpt, lastQuizResult, breachQuestions, activeHustle, hustlePickedIdx]);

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
    renderer.toneMappingExposure = 1.05;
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

    const drySkyColor = new THREE.Color(0xc7956d);
    const rainSkyColor = new THREE.Color(0x5d6975);
    const initialRain = propsRef.current.stage.stageNumber === 3 || propsRef.current.stage.stageNumber === 6;
    isRainingRef.current = initialRain;
    setIsRaining(initialRain);

    // Grounded Zimbabwean Golden-Hour Atmosphere & Distance Fog
    const scene = new THREE.Scene();
    scene.background = initialRain ? rainSkyColor.clone() : drySkyColor.clone();
    const expFog = new THREE.FogExp2(
      initialRain ? 0x5d6975 : 0xc7956d,
      initialRain ? 0.0074 : 0.0048
    );
    scene.fog = expFog;
    sceneRef.current = scene;

    const skyDome = createCartoonSkyDome();
    skyDome.mesh.visible = !initialRain;
    scene.add(skyDome.mesh);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x9fb8d1, 0x6b3d24, initialRain ? 0.65 : 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe1b3, initialRain ? 1.45 : 2.8);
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
      sun.shadow.radius = 2.5;
    }
    scene.add(sun);

    // Grounded golden-hour sun disc & atmospheric haze halo at horizon (-Z)
    const sunDiscGeo = new THREE.CircleGeometry(13, 24);
    const sunDiscMat = new THREE.MeshBasicMaterial({
      color: 0xffe8b8,
      fog: false,
      toneMapped: false,
    });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(20, 19, -195);
    sunDisc.visible = !initialRain;

    const sunHaloGeo = new THREE.RingGeometry(13, 26, 28);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xc79369,
      transparent: true,
      opacity: 0.28,
      fog: false,
      toneMapped: false,
    });
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.set(20, 19, -195.2);
    sunHalo.visible = !initialRain;
    scene.add(sunDisc, sunHalo);

    // Chase Camera
    const camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 250);
    camera.position.set(0, 4.1, 8.6);
    camera.lookAt(0, 1.4, -14);

    // Highway Environment (Weathered tarmac, laterite soil, kopjes, msasa canopies, kombi traffic)
    const env = createHighwayEnvironment(renderer.capabilities.getMaxAnisotropy());
    env.setWeather(initialRain);
    envRef.current = env;
    scene.add(env.root);

    // Start continuous driving & bushveld/rain soundscape
    soundEngine.startDrivingAudio();
    soundEngine.setWeather(initialRain ? 'rain' : 'dry');

    // Hero Vehicle + Animated 3D Character standing beside rig at Tollgates
    const initialFleetSprite = getFleetVehicleSprite(
      fleetBundleRef.current,
      propsRef.current.selectedVehicle
    );
    const truckRig = initialFleetSprite
      ? createPhotorealVehicleRig(
          initialFleetSprite,
          propsRef.current.selectedTrack,
          propsRef.current.rigUpgrades,
          propsRef.current.primaryGender,
          propsRef.current.crewName,
          propsRef.current.selectedVehicle
        )
      : createHighwayPickupTruck(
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

    // Traffic Vehicle Pool (Sedan, Zaka Kombi, Rural Cargo Lorry cruising on the highway ahead)
    // Speeds allow braking to 35 km/h (12.5 m/s) to yield cleanly while sedans/kombis pull ahead
    const trafficPool: {
      kind: 'sedan' | 'kombi' | 'lorry';
      rig: PhotorealTrafficRig | null;
      active: boolean;
      lane: 0 | 1 | 2;
      z: number;
      cruiseSpeed: number;
      currentSpeed: number;
    }[] = [
      { kind: 'sedan', rig: null, active: false, lane: 0, z: -150, cruiseSpeed: 16.0, currentSpeed: 16.0 },
      { kind: 'kombi', rig: null, active: false, lane: 2, z: -150, cruiseSpeed: 14.2, currentSpeed: 14.2 },
      { kind: 'lorry', rig: null, active: false, lane: 2, z: -150, cruiseSpeed: 11.2, currentSpeed: 11.2 },
    ];

    const isHazardKind = (k: PoolKind) => k === 'barricade' || k === 'spikes';

    // Check if a lane is occupied near a target Z (accounting for both static hazards and traffic)
    const isLaneBlockedNearZ = (lane: 0 | 1 | 2, targetZ: number, backMargin: number, frontMargin: number) => {
      const staticHit = pool.some(
        (item) =>
          item.active &&
          item.lane === lane &&
          item.z >= targetZ - backMargin &&
          item.z <= targetZ + frontMargin
      );
      if (staticHit) return true;
      const trafficHit = trafficPool.some(
        (t) =>
          t.active &&
          t.lane === lane &&
          t.z >= targetZ - backMargin &&
          t.z <= targetZ + frontMargin
      );
      return trafficHit;
    };

    // Predict whether a static hazard placed at spawnZ in `lane` would catch up to slower traffic
    // in the same lane and clip into it
    const wouldConflictWithTrafficAhead = (lane: 0 | 1 | 2, spawnZ: number) => {
      for (const t of trafficPool) {
        if (!t.active) continue;
        if (t.lane === lane && t.z >= spawnZ - 26 && t.z <= spawnZ + 80) {
          return true;
        }
      }
      return false;
    };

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
      const lanes: (0 | 1 | 2)[] = [0, 1, 2];
      const playerSpeed = Math.max(20, sim.speed);

      // Identify lanes that will intersect active slower traffic while this wave is on screen
      const preBlockedLanes = new Set<0 | 1 | 2>();
      for (const t of trafficPool) {
        if (!t.active) continue;
        if (t.z >= spawnZ - 28 && t.z <= spawnZ + 62) {
          preBlockedLanes.add(t.lane);
        } else if (t.z > spawnZ && t.currentSpeed > 0.5) {
          const timeToMeet = (t.z - spawnZ) / t.currentSpeed;
          const meetZ = spawnZ + playerSpeed * timeToMeet;
          if (meetZ > -148 && meetZ < 12) {
            preBlockedLanes.add(t.lane);
          }
        }
      }

      // Pick a reachable open lane (at most 1 lane away from previous open lane) that stays clear
      const reachableOpen = lanes.filter((ln) => Math.abs(ln - sim.lastOpenLane) <= 1);
      const clearOpenCandidates = reachableOpen.filter(
        (ln) => !preBlockedLanes.has(ln) && !isLaneBlockedNearZ(ln, spawnZ, 24, 34)
      );
      const openPool =
        clearOpenCandidates.length > 0
          ? clearOpenCandidates
          : lanes.filter((ln) => !preBlockedLanes.has(ln) && !isLaneBlockedNearZ(ln, spawnZ, 24, 34));
      const fallbackPool =
        openPool.length > 0 ? openPool : lanes.filter((ln) => !isLaneBlockedNearZ(ln, spawnZ, 20, 24));
      const openLane =
        fallbackPool.length > 0
          ? fallbackPool[Math.floor(Math.random() * fallbackPool.length)]
          : reachableOpen[Math.floor(Math.random() * reachableOpen.length)];
      sim.lastOpenLane = openLane;

      const maxHazards = Math.random() < (stg.stageNumber >= 3 ? 0.52 : 0.36) ? 2 : 1;
      let placedBlocking = preBlockedLanes.has(openLane) ? 1 : 0;
      for (const b of preBlockedLanes) {
        if (b !== openLane) placedBlocking++;
      }

      // Optionally spawn 1 moving Sedan, Kombi, or Cargo Lorry in a non-open lane
      let trafficLane: 0 | 1 | 2 | null = null;
      if (
        sim.distanceDriven < stg.distanceMeters - 145 &&
        placedBlocking < 2 &&
        Math.random() < 0.56
      ) {
        const inactiveTraffic = trafficPool.filter((t) => !t.active && t.rig !== null);
        if (inactiveTraffic.length > 0) {
          const picked = inactiveTraffic[Math.floor(Math.random() * inactiveTraffic.length)];
          const candidateLanes = lanes.filter(
            (ln) =>
              ln !== openLane &&
              !preBlockedLanes.has(ln) &&
              !isLaneBlockedNearZ(ln, spawnZ, 28, 36)
          );
          if (candidateLanes.length > 0 && picked.rig) {
            const laneChoice = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
            picked.active = true;
            picked.lane = laneChoice;
            picked.z = spawnZ;
            picked.currentSpeed = picked.cruiseSpeed;
            picked.rig.mesh.position.set(LANE_XS[laneChoice], 0, spawnZ);
            picked.rig.mesh.visible = true;
            trafficLane = laneChoice;
            placedBlocking++;
          }
        }
      }

      // Fill up to 2 total blocked lanes (ALWAYS leaving >= 1 unobstructed lane, including openLane)
      for (const ln of lanes) {
        if (ln === openLane || ln === trafficLane || preBlockedLanes.has(ln)) continue;
        if (placedBlocking >= 2 || placedBlocking >= maxHazards) break;
        if (isLaneBlockedNearZ(ln, spawnZ, 24, 30)) continue;
        if (wouldConflictWithTrafficAhead(ln, spawnZ)) continue;

        // Guarantee at least one completely clear lane across [spawnZ - 26, spawnZ + 26]
        const otherClearLaneExists = lanes.some(
          (other) =>
            other !== ln &&
            other !== trafficLane &&
            !preBlockedLanes.has(other) &&
            !isLaneBlockedNearZ(other, spawnZ, 26, 26)
        );
        if (!otherClearLaneExists) continue;

        const kind: PoolKind = Math.random() < 0.55 ? 'barricade' : 'spikes';
        spawnFromPool(kind, ln, spawnZ);
        placedBlocking++;
      }

      // Spawn Side Hustle Portal or Cash/REP pickup strictly in the guaranteed clear openLane
      const canSpawnHustle =
        sim.distanceDriven >= sim.nextHustleDist &&
        sim.distanceDriven < stg.distanceMeters - 165;
      if (canSpawnHustle && Math.random() < 0.42 && !isLaneBlockedNearZ(openLane, spawnZ - 8, 12, 12)) {
        spawnFromPool('hustle', openLane, spawnZ - 8);
        sim.nextHustleDist = sim.distanceDriven + 250;
      } else if (Math.random() < 0.72 && !isLaneBlockedNearZ(openLane, spawnZ - 8, 12, 12)) {
        const pickupKind: PoolKind = Math.random() < 0.64 ? 'cash' : 'rep';
        spawnFromPool(pickupKind, openLane, spawnZ - 8);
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
    let appliedRain = initialRain;

    // Load offline bundled photorealistic Zaka horizon (Image A) + keyed 4x4 rear-chase sprite (Image B Top-Left)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    loadPhotorealHorizonCanvas()
      .then((horizonCanvas) => {
        if (disposed) return;
        const horizonRig = createPhotorealHorizonBackdrop(horizonCanvas, maxAniso);
        horizonRig.setWeather(isRainingRef.current);
        scene.add(horizonRig.mesh);
        horizonRigRef.current = horizonRig;
        skyDome.mesh.visible = false;
        sunDisc.visible = false;
        sunHalo.visible = false;
      })
      .catch(() => {
        // Fallback smoothly to procedural skyDome if decode fails
      });

    loadPhotorealFleetSprites()
      .then((fleet) => {
        if (disposed) return;
        fleetBundleRef.current = fleet;
        if (truckRigRef.current) {
          scene.remove(truckRigRef.current.root);
          truckRigRef.current.dispose();
        }
        const activeSprite = getFleetVehicleSprite(fleet, propsRef.current.selectedVehicle);
        const photoTruck = createPhotorealVehicleRig(
          activeSprite ?? fleet.pickup,
          propsRef.current.selectedTrack,
          propsRef.current.rigUpgrades,
          propsRef.current.primaryGender,
          propsRef.current.crewName,
          propsRef.current.selectedVehicle
        );
        photoTruck.root.position.set(simRef.current.truckX, 0, 0);
        scene.add(photoTruck.root);
        truckRigRef.current = photoTruck;

        // Populate highway traffic vehicles (Sedan, Kombi, Rural Cargo Lorry)
        for (const slot of trafficPool) {
          if (slot.rig) {
            scene.remove(slot.rig.mesh);
            slot.rig.dispose();
          }
          const trafficRig = createPhotorealTrafficRig(fleet[slot.kind], slot.kind);
          trafficRig.mesh.visible = false;
          scene.add(trafficRig.mesh);
          slot.rig = trafficRig;
        }
      })
      .catch(() => {
        // Fallback smoothly to procedural PBR pickup if decode fails
      });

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
      const vSpec = getVehicleSpec(propsRef.current.selectedVehicle);
      const activeTruck = truckRigRef.current;
      const activeHeroChar = heroCharRef.current;
      const rainNow = isRainingRef.current;

      if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

      // Smooth 3-lane lateral snap (tuned per fleet vehicle + Suspension Upgrade + wet-road grip)
      const targetX = LANE_XS[sim.lane];
      sim.prevTruckX = sim.truckX;
      const wetHandleMult = rainNow ? 0.88 + 0.12 * vSpec.rainGripBonus : 1;
      const laneDamp = Math.max(7.5, (15 + vSpec.laneDampBonus + (upg.suspensionLevel - 1) * 4) * wetHandleMult);
      sim.truckX = THREE.MathUtils.damp(sim.truckX, targetX, laneDamp, dt);
      const latVel = (sim.truckX - sim.prevTruckX) / Math.max(0.001, dt);

      // Speed & Phase Progression (boosted by Vehicle Spec + Engine Upgrade + Wet Grip)
      const engineBoost = vSpec.speedBonus + (upg.engineLevel - 1) * 4.5;
      const nitroRechargeRate = 11 + (upg.engineLevel - 1) * 4;
      const rainSpeedMult = rainNow ? 1 - 0.14 * (1 - vSpec.rainGripBonus) : 1;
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

        // Controlled 35 km/h cruising pace when holding Brake (35 / 2.8 = 12.5 m/s)
        const BRAKE_TARGET_SPEED = 12.5;
        const baseCruiseTarget =
          (sim.nitroTimer > 0
            ? stg.nitroSpeed + engineBoost
            : sim.slowTimer > 0
            ? (stg.baseSpeed + engineBoost) * 0.56
            : stg.baseSpeed + engineBoost) * rainSpeedMult;
        const targetSpeed = sim.isBraking ? BRAKE_TARGET_SPEED : baseCruiseTarget;
        braking = sim.isBraking;
        sim.speed = THREE.MathUtils.damp(sim.speed, targetSpeed, sim.isBraking ? 7.5 : 4.5, dt);
        distDelta = sim.speed * dt;
        sim.distanceDriven += distDelta;
        targetFov = sim.nitroTimer > 0 ? 69 : sim.isBraking ? 53 : 58;

        // Speed-scaled minimum longitudinal safe gap between consecutive waves
        const minReactionSec = Math.max(0.78, 1.12 - (stg.stageNumber - 1) * 0.045);
        const minWaveGap = Math.max(stg.hazardInterval, sim.speed * minReactionSec, 30);
        const spawnZ = -148;
        const nearestActiveBehindSpawn = (() => {
          let minZ = Infinity;
          for (const item of pool) {
            if (item.active && isHazardKind(item.kind) && item.z < minZ) minZ = item.z;
          }
          for (const t of trafficPool) {
            if (t.active && t.z < minZ) minZ = t.z;
          }
          return minZ;
        })();
        const corridorClear = nearestActiveBehindSpawn >= spawnZ + minWaveGap;

        // Spawn waves up until 95m before tollgate, enforcing safe longitudinal separation
        if (
          sim.distanceDriven < stg.distanceMeters - 95 &&
          sim.distanceDriven >= sim.nextSpawnDist &&
          corridorClear
        ) {
          spawnWave(spawnZ);
          sim.nextSpawnDist = sim.distanceDriven + minWaveGap;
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
          sim.isBraking = false;
          setIsBraking(false);
          setPhase('BRAKING_AT_GATE');
          setDistanceLeft(0);
          // Clear any lingering lane obstacles & traffic
          for (const item of pool) {
            item.active = false;
            item.mesh.visible = false;
          }
          for (const t of trafficPool) {
            t.active = false;
            if (t.rig) t.rig.mesh.visible = false;
          }
        }
      } else if (sim.phase === 'SIDE_HUSTLE') {
        braking = true;
        sim.isBraking = false;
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
            const gained = Math.round((25 + solarBonus * 10) * vSpec.cashMult);
            sim.roadCash += gained;
            setRoadHaul({ cash: sim.roadCash, rep: sim.roadRep });
            propsRef.current.onCollectCash(gained);
            soundEngine.playCashPickup();
            showToast(`+$${gained} Gold Coins!`, 'cash');
          } else if (item.kind === 'rep') {
            item.active = false;
            item.mesh.visible = false;
            const repGain = Math.round((20 + solarBonus * 8) * vSpec.repMult);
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
            sim.invulnTimer = 1.1 + vSpec.shieldDurationBonus + (upg.suspensionLevel - 1) * 0.45;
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

      // Move realistic highway traffic vehicles with safe car-following & static-hazard avoidance
      for (const slot of trafficPool) {
        if (!slot.active || !slot.rig) continue;

        let desiredTrafficSpeed = slot.cruiseSpeed;

        // 1) Maintain safe following distance behind any slower traffic vehicle ahead in same lane
        for (const ahead of trafficPool) {
          if (ahead === slot || !ahead.active || ahead.lane !== slot.lane) continue;
          const gap = slot.z - ahead.z; // positive when `ahead` is further down the road (-Z)
          if (gap > 0 && gap < 22) {
            desiredTrafficSpeed = Math.min(desiredTrafficSpeed, ahead.currentSpeed);
            if (gap < 15) {
              desiredTrafficSpeed = Math.min(desiredTrafficSpeed, Math.max(0, ahead.currentSpeed - 3));
            }
          }
        }

        // 2) Never clip through static road spikes or barricades ahead in the same lane
        let hazardAheadDist = Infinity;
        for (const item of pool) {
          if (!item.active || !isHazardKind(item.kind) || item.lane !== slot.lane) continue;
          const gap = slot.z - item.z;
          if (gap > -4 && gap < 24 && gap < hazardAheadDist) {
            hazardAheadDist = gap;
          }
        }
        if (hazardAheadDist < 24) {
          // Try changing into an adjacent clear lane (while never sealing all 3 lanes!)
          const adjLanes = ([0, 1, 2] as (0 | 1 | 2)[]).filter(
            (ln) => Math.abs(ln - slot.lane) === 1
          );
          const openEscape = adjLanes.find((ln) => {
            if (isLaneBlockedNearZ(ln, slot.z, 18, 18)) return false;
            // Ensure moving into `ln` still leaves at least one unobstructed lane in this Z band
            const thirdLane = ([0, 1, 2] as (0 | 1 | 2)[]).find(
              (other) => other !== ln && other !== slot.lane
            );
            return thirdLane !== undefined && !isLaneBlockedNearZ(thirdLane, slot.z, 18, 18);
          });
          if (openEscape !== undefined) {
            slot.lane = openEscape;
          } else {
            // Smoothly brake/yield behind the static hazard so it never clips through spikes
            desiredTrafficSpeed = 0;
          }
        }

        slot.currentSpeed = THREE.MathUtils.damp(slot.currentSpeed, desiredTrafficSpeed, 6, dt);
        slot.z += distDelta - slot.currentSpeed * dt;
        const targetTrafficX = LANE_XS[slot.lane];
        slot.rig.mesh.position.x = THREE.MathUtils.damp(slot.rig.mesh.position.x, targetTrafficX, 10, dt);
        slot.rig.mesh.position.z = slot.z;
        slot.rig.update(dt, elapsed, slot.currentSpeed);

        if (
          Math.abs(slot.z) < 2.3 &&
          Math.abs(sim.truckX - slot.rig.mesh.position.x) < 1.75 &&
          sim.invulnTimer <= 0 &&
          sim.phase === 'DRIVING'
        ) {
          slot.active = false;
          slot.rig.mesh.visible = false;
          sim.invulnTimer = 1.1 + vSpec.shieldDurationBonus + (upg.suspensionLevel - 1) * 0.45;
          sim.slowTimer = 1.05;
          sim.shakeTimer = 0.48;
          soundEngine.playHazardHit();
          propsRef.current.onHazardHit();
          showToast('Traffic Fender Bender! +1 ★', 'warn');
        } else if (slot.z > 15 || slot.z < -180) {
          slot.active = false;
          slot.rig.mesh.visible = false;
        }
      }

      // Sync live weather lighting & fog if toggled by user
      if (rainNow !== appliedRain) {
        appliedRain = rainNow;
        env.setWeather(rainNow);
        horizonRigRef.current?.setWeather(rainNow);
        const showProceduralSky = !rainNow && !horizonRigRef.current;
        skyDome.mesh.visible = showProceduralSky;
        sunDisc.visible = showProceduralSky;
        sunHalo.visible = showProceduralSky;
        if (rainNow) {
          scene.background = rainSkyColor;
          expFog.color.copy(rainSkyColor);
          expFog.density = 0.0074;
          sun.intensity = 1.45;
          hemi.intensity = 0.65;
        } else {
          scene.background = drySkyColor;
          expFog.color.copy(drySkyColor);
          expFog.density = 0.0048;
          sun.intensity = 2.8;
          hemi.intensity = 0.85;
        }
      }

      // Scroll Highway Road & Roadside Scenery
      env.updateScroll(distDelta, elapsed);

      // Update continuous engine rumble, road hum & weather audio
      soundEngine.updateDrivingAudio(
        Math.round(sim.speed * 2.8),
        braking,
        sim.nitroTimer > 0,
        rainNow
      );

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

        activeTruck.brakeMat.emissiveIntensity = braking ? 4.4 : 0.9;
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
      soundEngine.stopDrivingAudio();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);

      skyDome.dispose();
      env.dispose();
      tollgate.dispose();
      pool.forEach((p) => p.dispose());
      trafficPool.forEach((t) => t.rig?.dispose());
      if (horizonRigRef.current) {
        scene.remove(horizonRigRef.current.mesh);
        horizonRigRef.current.dispose();
        horizonRigRef.current = null;
      }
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
      envRef.current = null;
      tollgateRigRef.current = null;
    };
  }, [stage.id]);

  // Side Hustle Portal Encounter Handler
  enterSideHustleRef.current = () => {
    const sim = simRef.current;
    sim.phase = 'SIDE_HUSTLE';
    sim.isBraking = false;
    setIsBraking(false);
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
    onQuestionAnswered?.(activeQuestion, isRight);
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
    } else {
      nextStreak = 0;
      setQuizStreak(0);
      soundEngine.playWrongSiren();
      nextMissed = [
        ...missedAutopsies,
        { subject: activeQuestion.subject, autopsy: activeQuestion.trapAutopsy },
      ];
      setMissedAutopsies(nextMissed);
      onQuizWrongAnswer(activeQuestion.trapAutopsy);
    }

    // Always display brief explanation banner after selecting an answer (right or wrong)
    setActiveAutopsy(activeQuestion.trapAutopsy);
    setLastQuizResult({
      isRight,
      nextCorrect,
      nextBest,
      nextCash,
      nextRep,
      nextMissed,
    });
  };

  const handleAdvanceTollgateQuiz = () => {
    if (!lastQuizResult) return;
    soundEngine.playClick();
    if (qIndex + 1 < breachQuestions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
      setActiveAutopsy(null);
      setLastQuizResult(null);
    } else {
      finishBreachQuiz(
        lastQuizResult.nextCorrect,
        lastQuizResult.nextBest,
        lastQuizResult.nextCash,
        lastQuizResult.nextRep,
        lastQuizResult.nextMissed
      );
    }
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
    const vSpec = getVehicleSpec(propsRef.current.selectedVehicle);
    const solarBonusMult = 1 + (propsRef.current.rigUpgrades.solarBoosterLevel - 1) * 0.15;
    const bonusBountyCash = passed
      ? Math.round(stage.bountyCash * solarBonusMult * vSpec.cashMult)
      : 0;
    const bonusBountyRep = passed
      ? Math.round(stage.bountyRep * solarBonusMult * vSpec.repMult)
      : 0;
    const adjustedQuizCash = Math.round(finalQuizCash * vSpec.cashMult);
    const adjustedQuizRep = Math.round(finalQuizRep * vSpec.repMult);

    onStageComplete({
      stage,
      passed,
      correct: finalCorrect,
      totalQuestions: breachQuestions.length,
      roadCash: simRef.current.roadCash,
      roadRep: simRef.current.roadRep,
      quizCash: adjustedQuizCash + bonusBountyCash,
      quizRep: adjustedQuizRep + bonusBountyRep,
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
                <span className="font-semibold text-amber-300">{vehicleSpec.name}</span>
                {focusedMissionLabel && (
                  <>
                    <span className="text-slate-500">·</span>
                    <span className="font-semibold text-emerald-300">
                      Daily: {focusedMissionLabel}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="relative h-2.5 w-36 sm:w-52 rounded-full bg-[#0B0E14] border border-white/15">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-150"
                  />
                  {(selectedVehicle === 'pickup' ? photorealSprites?.side : activeVehicleSprite) && (
                    <img
                      src={
                        (selectedVehicle === 'pickup'
                          ? photorealSprites?.side?.dataUrl
                          : activeVehicleSprite?.dataUrl) ?? ''
                      }
                      alt={`${vehicleSpec.name} progress indicator`}
                      style={{ left: `calc(${progressPct}% - 14px)` }}
                      className="pointer-events-none absolute -top-3.5 h-5 w-auto drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)] transition-all duration-150"
                    />
                  )}
                </div>
                <span className="font-mono-num text-[11px] font-semibold text-slate-300">
                  {distanceLeft > 0 ? `${distanceLeft}m to Tollgate` : 'AT TOLLGATE'}
                </span>
              </div>
            </div>
          </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* In-Cab Zaka FM Radio Selector: Off | Zimdancehall | Amapiano */}
          <div
            role="group"
            aria-label="Zaka FM In-Cab Radio"
            className="inline-flex items-center rounded-lg border border-white/15 bg-[#0B0E14] p-0.5 text-[11px] font-semibold"
          >
            <span className="inline-flex items-center gap-1 px-2 text-amber-400">
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Zaka FM</span>
            </span>
            {(
              [
                { id: 'off', label: 'Off' },
                { id: 'zimdancehall', label: 'Zimdancehall' },
                { id: 'amapiano', label: 'Amapiano' },
              ] as const
            ).map((st) => {
              const active = zakaStation === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectZakaStation(st.id)}
                  className={`min-h-[32px] rounded-md px-2 py-1 transition whitespace-nowrap ${
                    active
                      ? st.id === 'off'
                        ? 'bg-slate-700 text-white'
                        : 'bg-amber-500 text-black font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* Clear Bushveld / Rainy Storm Weather Toggle */}
          <button
            type="button"
            onClick={handleToggleWeather}
            aria-label={isRaining ? 'Switch to clear weather' : 'Switch to rainy weather'}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              isRaining
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                : 'border-white/15 bg-[#0B0E14] text-amber-200 hover:border-amber-400/50 hover:text-white'
            }`}
          >
            {isRaining ? (
              <>
                <CloudRain className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <span>Rain</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Clear</span>
              </>
            )}
          </button>

          {onOpenGarageModal && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenGarageModal();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 whitespace-nowrap"
            >
              <Car className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Garage / Switch Ride</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onExitToGarage();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white whitespace-nowrap"
          >
            Stages &amp; Lobby
          </button>
        </div>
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
          <div className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-[#0B0E14]/90 px-3 py-1.5 font-mono-num text-xs">
            {(selectedVehicle === 'pickup' ? photorealSprites?.side : activeVehicleSprite) && (
              <div className="relative flex flex-col items-center shrink-0">
                <img
                  src={
                    (selectedVehicle === 'pickup'
                      ? photorealSprites?.side?.dataUrl
                      : activeVehicleSprite?.dataUrl) ?? ''
                  }
                  alt={vehicleSpec.name}
                  className="h-5 w-auto object-contain"
                />
                <span className="h-0.5 w-7 rounded-full bg-black/80 blur-[1px] -mt-0.5" />
              </div>
            )}
            <span className="inline-flex items-center gap-1 font-bold text-amber-300">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              {speedKmh} km/h
            </span>
            <span className="hidden sm:inline text-[10px] font-bold text-amber-200/80">
              {vehicleSpec.badgeText}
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
            A / D or Arrows: Switch Lanes · S / Down: Brake · W / Space: Nitro
          </div>
        )}

        {/* Driving Touch Controls (Left: Brake + Lane Snappers | Right: Nitro opposite Brake) */}
        {phase === 'DRIVING' && (
          <>
            <div className="absolute bottom-4 left-4 flex flex-col items-start gap-2">
              <button
                type="button"
                aria-label="Brake and Give Way"
                aria-pressed={isBraking}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  startBraking();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  stopBraking();
                }}
                onPointerCancel={(e) => {
                  e.stopPropagation();
                  stopBraking();
                }}
                onLostPointerCapture={() => stopBraking()}
                className={`inline-flex h-12 sm:h-14 min-w-[116px] items-center justify-center gap-2 rounded-xl border px-4 font-display text-lg font-extrabold tracking-wide shadow-xl transition active:scale-95 ${
                  isBraking
                    ? 'border-red-300 bg-red-600 text-white shadow-red-600/40'
                    : 'border-red-500/60 bg-[#250C10]/92 text-red-200 hover:bg-red-600/80 hover:text-white'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isBraking ? 'bg-white' : 'bg-red-500'
                  }`}
                  aria-hidden="true"
                />
                <span>{isBraking ? 'BRAKING' : 'BRAKE'}</span>
              </button>

              <div className="flex items-center gap-2">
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
            </div>

            <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 hidden md:block rounded-full bg-[#0B0E14]/85 px-3 py-1 text-[11px] font-semibold text-slate-300 border border-white/10">
              Hold BRAKE to Give Way · Switch Lanes · Smash $ Crates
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
        {phase === 'TOLLGATE_QUIZ' && activeQuestion && (() => {
          const catMeta = ZIMSEC_CATEGORIES[classifyQuestionCategory(activeQuestion)];
          return (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/78 p-3 sm:p-5 overflow-y-auto">
              <div className="w-full max-w-2xl rounded-xl border border-amber-400/50 bg-[#131823]/98 p-4 sm:p-6 shadow-2xl space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      {isGrade7 ? 'Grade 7 Promotion Gate · ' : ''}
                      {stage.gateTitle} · Breach Question {qIndex + 1}/{breachQuestions.length}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{
                          borderColor: `${catMeta.accentHex}66`,
                          backgroundColor: `${catMeta.accentHex}1F`,
                          color: catMeta.accentHex,
                        }}
                        className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
                      >
                        {catMeta.label}
                      </span>
                      <span className="text-xs text-slate-400">{activeQuestion.subject}</span>
                    </div>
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
                    const letter = ['A', 'B', 'C', 'D'][idx];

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
                          {letter}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {activeAutopsy && lastQuizResult && (
                  <div className="space-y-3">
                    <div
                      role="alert"
                      className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                        lastQuizResult.isRight
                          ? 'border-emerald-500/50 bg-[#0D211B] text-emerald-100'
                          : 'border-red-500/50 bg-[#1B1016] text-red-100'
                      }`}
                    >
                      <span
                        className={`font-bold uppercase tracking-wider ${
                          lastQuizResult.isRight ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {lastQuizResult.isRight ? 'Correct · Explanation: ' : 'Explanation: '}
                      </span>
                      <span>{activeAutopsy}</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleAdvanceTollgateQuiz}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-black transition hover:bg-amber-400 active:scale-[0.99]"
                    >
                      <span>
                        {qIndex + 1 < breachQuestions.length
                          ? 'Next Question'
                          : 'Finish Tollgate Breach'}
                      </span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <div className="text-[11px] text-slate-400 text-right hidden sm:block">
                  {selectedOpt === null ? (
                    <>
                      Tip: Press keys <span className="font-mono-num text-amber-300">1 – 4</span> to pick an answer
                    </>
                  ) : (
                    <>
                      Tip: Press <span className="font-mono-num text-amber-300">Enter</span> to continue
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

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
