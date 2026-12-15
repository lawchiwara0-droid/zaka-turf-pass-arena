import * as THREE from 'three';
import { getVehicleSpec } from '../data/fleet';
import { getTrackAvatar } from '../data/territories';
import { AvatarGender, RigUpgrades, TrackId, VehicleId } from '../types/game';
import { CroppedPickupSprite } from '../utils/photorealAssets';
import {
  createDistrictLandmarkCluster,
  DistrictLandmarkRig,
  LandmarkKind,
} from './zakaDistrictScenery';

export const LANE_XS = [-4.2, 0, 4.2] as const;

export interface PickupTruckRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  brakeMat: THREE.MeshStandardMaterial;
  beaconLeftMat: THREE.MeshStandardMaterial;
  beaconRightMat: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Mesh[];
  updateExhaust: (dt: number, elapsed: number, speed: number, nitroOn: boolean) => void;
  dispose: () => void;
}

export interface TollgateRig {
  root: THREE.Group;
  barrierLeft: THREE.Group;
  barrierRight: THREE.Group;
  laserGroup: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  setPassedState: (smashT: number) => void;
  resetState: () => void;
  dispose: () => void;
}

export interface HighwayEnvironmentRig {
  root: THREE.Group;
  roadTexture: THREE.CanvasTexture;
  setWeather: (isRaining: boolean) => void;
  updateScroll: (distanceDelta: number, totalElapsed: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function makeTex(
  canvas: HTMLCanvasElement,
  repX = 1,
  repY = 1,
  aniso = 4,
  isLinearData = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isLinearData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function createTireTreadBump(): THREE.CanvasTexture {
  const [bc, bctx] = makeCanvas(128, 256);
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, 128, 256);
  // Deep directional 4x4 off-road tread chevrons
  for (let y = 0; y < 256; y += 16) {
    bctx.fillStyle = '#e5e5e5';
    bctx.fillRect(10, y, 42, 10);
    bctx.fillRect(76, y + 6, 42, 10);
    bctx.fillRect(54, y + 2, 20, 8);
  }
  return makeTex(bc, 1, 6, 4, true);
}

function createHeadlightPoolTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  const g = ctx.createRadialGradient(64, 170, 6, 64, 128, 120);
  g.addColorStop(0, 'rgba(255, 245, 214, 0.52)');
  g.addColorStop(0.45, 'rgba(255, 236, 185, 0.22)');
  g.addColorStop(1, 'rgba(255, 236, 185, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createBadgeTexture(label: string, bgHex: string, textHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = textHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = textHex;
  ctx.font = '800 34px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 128, 49);
  return makeTex(c, 1, 1, 4);
}

function createDoorDecalTexture(
  schoolName: string,
  badgeHex: string,
  isPrimary: boolean
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 144);
  ctx.fillStyle = '#0B0E14';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = badgeHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 132);
  ctx.fillStyle = badgeHex;
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isPrimary ? 'GRADE 7 · ZAKA PRIMARY' : 'ZAKA DISTRICT CREW', 256, 40);
  ctx.fillStyle = '#F8FAFC';
  const label = (schoolName || 'ZAKA SCHOOLS HUB').toUpperCase().slice(0, 24);
  ctx.font = '800 40px "Barlow Condensed", sans-serif';
  ctx.fillText(label, 256, 98);
  return makeTex(c, 1, 1, 4);
}

export function createHighwayPickupTruck(
  track: TrackId,
  upgrades: RigUpgrades = { engineLevel: 1, suspensionLevel: 1, solarBoosterLevel: 1 },
  primaryGender: AvatarGender = 'female',
  schoolName = "St. Anthony's High"
): PickupTruckRig {
  const avatar = getTrackAvatar(track, primaryGender);
  const isRallyRacer = track === 'primary';
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };
  const tex = <T extends THREE.Texture>(t: T) => {
    disposables.push(t);
    return t;
  };

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(2.85, 5.45)),
    mat(
      new THREE.MeshBasicMaterial({
        color: 0x05070a,
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Grounded Photorealistic PBR Automotive Materials
  const mutedPaintColor = new THREE.Color(avatar.outfitColor).lerp(new THREE.Color(0x1f2937), 0.14);
  const mutedTrimColor = new THREE.Color(avatar.trimColor).lerp(new THREE.Color(0x1f2937), 0.12);
  const tireBumpTex = tex(createTireTreadBump());
  const paintMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: mutedPaintColor,
      roughness: 0.18,
      metalness: 0.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.25,
    })
  );
  const isMatteTrim = track === 'hustler';
  const isChromeTrim = track === 'educator';
  const trimMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: mutedTrimColor,
      roughness: isMatteTrim ? 0.76 : isChromeTrim ? 0.12 : 0.2,
      metalness: isMatteTrim ? 0.18 : isChromeTrim ? 0.95 : 0.5,
      clearcoat: isMatteTrim ? 0.1 : 0.96,
      clearcoatRoughness: isMatteTrim ? 0.45 : 0.08,
    })
  );
  const chromeMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      roughness: 0.12,
      metalness: 0.96,
      envMapIntensity: 1.45,
    })
  );
  const steelMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      roughness: 0.52,
      metalness: 0.74,
    })
  );
  const polymerMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x14171c,
      roughness: 0.78,
      metalness: 0.1,
    })
  );
  const glassMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x07121d,
      transparent: true,
      opacity: 0.76,
      metalness: 0.25,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.85,
      depthWrite: false,
    })
  );
  const tireMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x16181c,
      bumpMap: tireBumpTex,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const caliperMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.35, metalness: 0.55 })
  );
  const headlightMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef3c7,
      emissiveIntensity: 3.0,
    })
  );
  const brakeMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
    })
  );
  const beaconLeftMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
    })
  );
  const beaconRightMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.4,
    })
  );

  // ==========================================================
  // 1. SCULPTED BODYWORK (JUNIOR RALLY RACER vs DOUBLE-CAB PICKUP)
  // ==========================================================
  if (isRallyRacer) {
    // Sleek Junior Rally Racer Hatchback/Coupe Silhouette
    const rallyShape = new THREE.Shape();
    rallyShape.moveTo(-2.18, 0.44);
    rallyShape.lineTo(-2.26, 0.84); // low front rally splitter nose
    rallyShape.lineTo(-1.05, 1.08); // aerodynamic sloped rally hood
    rallyShape.lineTo(1.75, 1.08); // sporty hatchback beltline
    rallyShape.lineTo(2.14, 0.72); // sloped rally rear deck
    rallyShape.lineTo(2.12, 0.44);
    rallyShape.closePath();

    const rallyGeo = geo(
      new THREE.ExtrudeGeometry(rallyShape, {
        depth: 1.88,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
      })
    );
    rallyGeo.translate(0, 0, -0.94);
    rallyGeo.rotateY(-Math.PI / 2);
    const rallyBody = new THREE.Mesh(rallyGeo, paintMat);
    chassisGroup.add(rallyBody);

    // Rally Greenhouse & Fastback Rear Hatch
    const cabinFloor = new THREE.Mesh(geo(new THREE.BoxGeometry(1.74, 0.08, 1.56)), polymerMat);
    cabinFloor.position.set(0, 0.96, 0.08);
    const roofCap = new THREE.Mesh(geo(new THREE.BoxGeometry(1.76, 0.09, 1.48)), trimMat);
    roofCap.position.set(0, 1.68, 0.2);
    chassisGroup.add(cabinFloor, roofCap);

    const aPillarGeo = geo(new THREE.BoxGeometry(0.1, 0.76, 0.11));
    const bPillarGeo = geo(new THREE.BoxGeometry(0.09, 0.62, 0.11));
    const cPillarGeo = geo(new THREE.BoxGeometry(0.12, 0.72, 0.14));
    for (const sx of [-0.86, 0.86]) {
      const aPillar = new THREE.Mesh(aPillarGeo, paintMat);
      aPillar.position.set(sx, 1.38, -0.76);
      aPillar.rotation.x = 0.68;
      const bPillar = new THREE.Mesh(bPillarGeo, polymerMat);
      bPillar.position.set(sx * 1.01, 1.38, 0.1);
      const cPillar = new THREE.Mesh(cPillarGeo, paintMat);
      cPillar.position.set(sx, 1.36, 1.06);
      cPillar.rotation.x = -0.58;
      chassisGroup.add(aPillar, bPillar, cPillar);
    }

    // Sporty Front Rally Splitter & Rear Diffuser
    const splitter = new THREE.Mesh(geo(new THREE.BoxGeometry(2.12, 0.09, 0.42)), trimMat);
    splitter.position.set(0, 0.37, -2.26);
    const sideSkirtL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.14, 0.1, 2.0)), trimMat);
    sideSkirtL.position.set(-1.02, 0.38, 0);
    const sideSkirtR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.14, 0.1, 2.0)), trimMat);
    sideSkirtR.position.set(1.02, 0.38, 0);
    const diffuser = new THREE.Mesh(geo(new THREE.BoxGeometry(1.9, 0.16, 0.25)), polymerMat);
    diffuser.position.set(0, 0.4, 2.18);

    // Wide Rear Rally Wing Spoiler on Twin Uprights
    const wingBlade = new THREE.Mesh(geo(new THREE.BoxGeometry(2.04, 0.08, 0.42)), trimMat);
    wingBlade.position.set(0, 1.66, 1.88);
    wingBlade.rotation.x = 0.14;
    const wingFinL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.06, 0.22, 0.46)), paintMat);
    wingFinL.position.set(-1.02, 1.66, 1.88);
    const wingFinR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.06, 0.22, 0.46)), paintMat);
    wingFinR.position.set(1.02, 1.66, 1.88);
    const wingPostL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.07, 0.52, 0.18)), polymerMat);
    wingPostL.position.set(-0.62, 1.38, 1.82);
    const wingPostR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.07, 0.52, 0.18)), polymerMat);
    wingPostR.position.set(0.62, 1.38, 1.82);

    chassisGroup.add(
      splitter,
      sideSkirtL,
      sideSkirtR,
      diffuser,
      wingBlade,
      wingFinL,
      wingFinR,
      wingPostL,
      wingPostR
    );
  } else {
    // Sculpted lower body + sloped aerodynamic hood profile (up to window beltline y = 1.16)
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-2.22, 0.5);
    cabShape.lineTo(-2.28, 0.96); // front nose fascia
    cabShape.lineTo(-1.02, 1.16); // sloped aerodynamic hood
    cabShape.lineTo(0.84, 1.16); // double-cab beltline
    cabShape.lineTo(0.84, 0.5);
    cabShape.closePath();

    const cabGeo = geo(
      new THREE.ExtrudeGeometry(cabShape, {
        depth: 1.92,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
      })
    );
    cabGeo.translate(0, 0, -0.96);
    cabGeo.rotateY(-Math.PI / 2);
    const sculptedCab = new THREE.Mesh(cabGeo, paintMat);
    chassisGroup.add(sculptedCab);

    // Hollow Cabin Greenhouse: Roof Cap + Sloped A-Pillars + B/C-Pillars + Dark Cabin Floor
    const cabinFloor = new THREE.Mesh(geo(new THREE.BoxGeometry(1.78, 0.08, 1.48)), polymerMat);
    cabinFloor.position.set(0, 1.02, 0.06);
    const roofCap = new THREE.Mesh(geo(new THREE.BoxGeometry(1.86, 0.1, 1.42)), paintMat);
    roofCap.position.set(0, 1.78, 0.12);
    chassisGroup.add(cabinFloor, roofCap);

    const aPillarGeo = geo(new THREE.BoxGeometry(0.11, 0.78, 0.12));
    const bPillarGeo = geo(new THREE.BoxGeometry(0.1, 0.64, 0.12));
    const cPillarGeo = geo(new THREE.BoxGeometry(0.12, 0.66, 0.16));
    for (const sx of [-0.9, 0.9]) {
      const aPillar = new THREE.Mesh(aPillarGeo, paintMat);
      aPillar.position.set(sx, 1.47, -0.79);
      aPillar.rotation.x = 0.62;
      const bPillar = new THREE.Mesh(bPillarGeo, polymerMat);
      bPillar.position.set(sx * 1.02, 1.46, 0.08);
      const cPillar = new THREE.Mesh(cPillarGeo, paintMat);
      cPillar.position.set(sx, 1.47, 0.76);
      chassisGroup.add(aPillar, bPillar, cPillar);
    }

    // Underbody steel ladder chassis & side step bars
    const frameRail = new THREE.Mesh(geo(new THREE.BoxGeometry(1.56, 0.22, 4.56)), steelMat);
    frameRail.position.set(0, 0.44, 0.05);
    const stepL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.07, 1.75)), steelMat);
    stepL.position.set(-1.08, 0.42, 0.02);
    const stepR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.07, 1.75)), steelMat);
    stepR.position.set(1.08, 0.42, 0.02);
    chassisGroup.add(frameRail, stepL, stepR);

    // Recessed Rear Pickup Cargo Bed (Inner dark liner + Painted outer walls + Tailgate)
    const bedFloor = new THREE.Mesh(geo(new THREE.BoxGeometry(1.78, 0.26, 1.6)), polymerMat);
    bedFloor.position.set(0, 0.62, 1.62);
    const bedFrontWall = new THREE.Mesh(geo(new THREE.BoxGeometry(1.78, 0.54, 0.1)), polymerMat);
    bedFrontWall.position.set(0, 0.92, 0.88);
    const bedSideL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.64, 1.68)), paintMat);
    bedSideL.position.set(-0.96, 0.88, 1.62);
    const bedSideR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.64, 1.68)), paintMat);
    bedSideR.position.set(0.96, 0.88, 1.62);
    const tailgate = new THREE.Mesh(geo(new THREE.BoxGeometry(1.78, 0.62, 0.14)), paintMat);
    tailgate.position.set(0, 0.88, 2.39);
    const tailgateHandle = new THREE.Mesh(geo(new THREE.BoxGeometry(0.32, 0.08, 0.06)), chromeMat);
    tailgateHandle.position.set(0, 1.09, 2.47);
    chassisGroup.add(bedFloor, bedFrontWall, bedSideL, bedSideR, tailgate, tailgateHandle);
  }

  // Flared Front & Rear Wheel Arches (sculpted half-torus / arch polymer flares)
  const archGeo = geo(new THREE.TorusGeometry(0.56, 0.11, 8, 16, Math.PI));
  const archCoords: [number, number][] = [
    [-1.02, -1.48],
    [1.02, -1.48],
    [-1.02, 1.48],
    [1.02, 1.48],
  ];
  for (const [ax, az] of archCoords) {
    const arch = new THREE.Mesh(archGeo, isRallyRacer ? trimMat : polymerMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(ax, 0.48, az);
    chassisGroup.add(arch);
  }

  // Livery Hood & Side Racing Stripes + School Name Door Decals + Tailgate Plate
  const hoodStripe = new THREE.Mesh(geo(new THREE.BoxGeometry(0.62, 0.04, 1.24)), trimMat);
  hoodStripe.position.set(0, isRallyRacer ? 1.04 : 1.11, -1.62);
  hoodStripe.rotation.x = 0.15;
  const sideStripeL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.04, 0.12, 4.32)), trimMat);
  sideStripeL.position.set(-1.04, 0.76, 0.04);
  const sideStripeR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.04, 0.12, 4.32)), trimMat);
  sideStripeR.position.set(1.04, 0.76, 0.04);
  chassisGroup.add(hoodStripe, sideStripeL, sideStripeR);

  // School Name Painted on Both Vehicle Doors (Left & Right Doors)
  const doorTex = tex(createDoorDecalTexture(schoolName, avatar.badgeHex, isRallyRacer));
  const doorDecalMat = mat(
    new THREE.MeshBasicMaterial({
      map: doorTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const doorDecalGeo = geo(new THREE.PlaneGeometry(1.18, 0.34));
  const doorDecalL = new THREE.Mesh(doorDecalGeo, doorDecalMat);
  doorDecalL.position.set(-1.03, 0.89, -0.15);
  doorDecalL.rotation.y = -Math.PI / 2;
  const doorDecalR = new THREE.Mesh(doorDecalGeo, doorDecalMat);
  doorDecalR.position.set(1.03, 0.89, -0.15);
  doorDecalR.rotation.y = Math.PI / 2;
  chassisGroup.add(doorDecalL, doorDecalR);

  const plateTex = tex(createBadgeTexture(avatar.name, '#0B0E14', avatar.badgeHex));
  const plateMat = mat(new THREE.MeshBasicMaterial({ map: plateTex }));
  const plateMesh = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.16, 0.34)), plateMat);
  plateMesh.position.set(0, isRallyRacer ? 0.74 : 0.84, isRallyRacer ? 2.18 : 2.47);
  chassisGroup.add(plateMesh);

  // ==========================================================
  // 2. SEMI-REFLECTIVE TINTED GLASS & VISIBLE CABIN SILHOUETTES
  // ==========================================================
  const driverSkinMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.7 })
  );
  const driverOutfitMat = mat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(avatar.outfitColor), roughness: 0.65 })
  );
  const driverAccentMat = mat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(avatar.badgeHex), roughness: 0.5 })
  );
  const driverHatMat = mat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(avatar.headwearColor), roughness: 0.62 })
  );
  const hairDarkMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x1e130d, roughness: 0.85 })
  );

  // Driver (Right-hand drive Zaka pickup at x = +0.38) & Co-Driver (x = -0.38)
  const buildOccupant = (xPos: number, isDriver: boolean) => {
    const g = new THREE.Group();
    g.position.set(xPos, 1.06, 0.08);
    const isFemale = avatar.gender === 'female';

    const occupantFemale = isDriver ? isFemale : isRallyRacer ? !isFemale : isFemale;
    const seat = new THREE.Mesh(geo(new THREE.BoxGeometry(0.46, 0.56, 0.14)), polymerMat);
    seat.position.set(0, 0.24, 0.24);

    // Tapered female vs broader male torso silhouette visible through windshield & rear glass
    const torsoWidth = occupantFemale ? 0.33 : 0.42;
    const torso = new THREE.Mesh(
      geo(new THREE.BoxGeometry(torsoWidth, 0.42, 0.22)),
      isDriver || isRallyRacer ? driverOutfitMat : polymerMat
    );
    torso.position.set(0, 0.22, 0.04);

    const collar = new THREE.Mesh(
      geo(new THREE.BoxGeometry(occupantFemale ? 0.18 : 0.22, 0.08, 0.24)),
      isDriver || isRallyRacer ? driverAccentMat : polymerMat
    );
    collar.position.set(0, 0.4, 0.03);

    const head = new THREE.Mesh(geo(new THREE.SphereGeometry(0.145, 14, 14)), driverSkinMat);
    head.position.set(0, 0.54, 0.04);
    g.add(seat, torso, collar, head);

    // Pixar-style cartoon eyes facing forward (-Z) inside cabin
    const eyeScleraMat = mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
    const eyePupilMat = mat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
    const eyeScleraGeo = geo(new THREE.SphereGeometry(0.028, 8, 8));
    const eyePupilGeo = geo(new THREE.SphereGeometry(0.016, 8, 8));
    for (const ex of [-0.05, 0.05]) {
      const sc = new THREE.Mesh(eyeScleraGeo, eyeScleraMat);
      sc.position.set(ex, 0.555, -0.092);
      sc.scale.set(1, 1.12, 0.6);
      const pu = new THREE.Mesh(eyePupilGeo, eyePupilMat);
      pu.position.set(ex, 0.555, -0.106);
      g.add(sc, pu);
    }

    if (isDriver) {
      if (track === 'primary') {
        const tie = new THREE.Mesh(geo(new THREE.BoxGeometry(0.07, 0.2, 0.04)), driverHatMat);
        tie.position.set(0, 0.28, -0.08);
        g.add(tie);
        if (isFemale) {
          // Tadiwa (Girl): Braids + twin sky-blue ribbons
          const hairCap = new THREE.Mesh(
            geo(new THREE.SphereGeometry(0.155, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
            hairDarkMat
          );
          hairCap.position.set(0, 0.56, 0.05);
          const ribGeo = geo(new THREE.BoxGeometry(0.08, 0.07, 0.07));
          const rL = new THREE.Mesh(ribGeo, driverOutfitMat);
          rL.position.set(-0.14, 0.61, 0.04);
          const rR = new THREE.Mesh(ribGeo, driverOutfitMat);
          rR.position.set(0.14, 0.61, 0.04);
          g.add(hairCap, rL, rR);
        } else {
          // Anesu (Boy): Short neat hair
          const hair = new THREE.Mesh(
            geo(new THREE.CylinderGeometry(0.145, 0.15, 0.08, 10)),
            hairDarkMat
          );
          hair.position.set(0, 0.64, 0.04);
          g.add(hair);
        }
      } else if (track === 'olevel') {
        // Chipo (Female): Twin sculpted braided hair puffs + hairband
        const hairCap = new THREE.Mesh(
          geo(new THREE.SphereGeometry(0.155, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
          driverHatMat
        );
        hairCap.position.set(0, 0.56, 0.05);
        const puffGeo = geo(new THREE.SphereGeometry(0.085, 8, 8));
        const puffL = new THREE.Mesh(puffGeo, driverHatMat);
        puffL.position.set(-0.14, 0.61, 0.07);
        const puffR = new THREE.Mesh(puffGeo, driverHatMat);
        puffR.position.set(0.14, 0.61, 0.07);
        g.add(hairCap, puffL, puffR);
      } else if (track === 'hustler') {
        // Rumbi (Female): Visor cap + high rear ponytail silhouette
        const crown = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.14, 0.155, 0.1, 10)),
          driverHatMat
        );
        crown.position.set(0, 0.65, 0.04);
        const visor = new THREE.Mesh(geo(new THREE.BoxGeometry(0.24, 0.025, 0.14)), driverHatMat);
        visor.position.set(0, 0.61, -0.1);
        visor.rotation.x = 0.15;
        const ponytail = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.045, 0.06, 0.2, 8)),
          hairDarkMat
        );
        ponytail.position.set(0, 0.54, 0.18);
        ponytail.rotation.x = -0.5;
        g.add(crown, visor, ponytail);
      } else if (track === 'educator') {
        // Sir Ncube (Male): Short tapered hair + silver eyeglasses glint
        const hair = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.145, 0.15, 0.09, 10)),
          driverHatMat
        );
        hair.position.set(0, 0.64, 0.04);
        const glasses = new THREE.Mesh(geo(new THREE.BoxGeometry(0.24, 0.045, 0.04)), chromeMat);
        glasses.position.set(0, 0.55, -0.1);
        g.add(hair, glasses);
      } else {
        // Baba Farai (Male): Dignified wide-brim fedora hat
        const brim = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 14)),
          driverHatMat
        );
        brim.position.set(0, 0.64, 0.03);
        const crown = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.13, 0.15, 0.12, 12)),
          driverHatMat
        );
        crown.position.set(0, 0.71, 0.04);
        const hatBand = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.148, 0.152, 0.03, 12)),
          driverAccentMat
        );
        hatBand.position.set(0, 0.67, 0.04);
        g.add(brim, crown, hatBand);
      }
    } else {
      // Co-driver clean matching silhouette (for primary track: Anesu & Tadiwa ride together!)
      if (occupantFemale) {
        const coHair = new THREE.Mesh(
          geo(new THREE.SphereGeometry(0.155, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
          hairDarkMat
        );
        coHair.position.set(0, 0.56, 0.05);
        const coBun = new THREE.Mesh(geo(new THREE.SphereGeometry(0.075, 8, 8)), isRallyRacer ? driverOutfitMat : hairDarkMat);
        coBun.position.set(0, 0.62, 0.16);
        g.add(coHair, coBun);
      } else {
        const coCap = new THREE.Mesh(
          geo(new THREE.CylinderGeometry(0.145, 0.155, 0.09, 10)),
          hairDarkMat
        );
        coCap.position.set(0, 0.65, 0.04);
        g.add(coCap);
      }
    }

    return g;
  };
  const steeringWheel = new THREE.Mesh(
    geo(new THREE.TorusGeometry(0.16, 0.025, 6, 14)),
    polymerMat
  );
  steeringWheel.position.set(0.38, isRallyRacer ? 1.24 : 1.32, -0.34);
  steeringWheel.rotation.x = 0.45;
  chassisGroup.add(buildOccupant(0.38, true), buildOccupant(-0.38, false), steeringWheel);

  // Semi-reflective tinted windows (renderOrder = 2 so cabin figures show through cleanly)
  const windshield = new THREE.Mesh(geo(new THREE.BoxGeometry(1.66, 0.7, 0.04)), glassMat);
  windshield.position.set(0, isRallyRacer ? 1.38 : 1.47, -0.78);
  windshield.rotation.x = isRallyRacer ? 0.68 : 0.62;
  windshield.renderOrder = 2;

  const rearGlass = new THREE.Mesh(geo(new THREE.BoxGeometry(1.64, 0.56, 0.04)), glassMat);
  rearGlass.position.set(0, isRallyRacer ? 1.38 : 1.47, isRallyRacer ? 1.15 : 0.8);
  if (isRallyRacer) rearGlass.rotation.x = -0.58;
  rearGlass.renderOrder = 2;

  const sideGlassL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.04, 0.56, 1.28)), glassMat);
  sideGlassL.position.set(isRallyRacer ? -0.88 : -0.92, isRallyRacer ? 1.38 : 1.47, 0.08);
  sideGlassL.renderOrder = 2;
  const sideGlassR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.04, 0.56, 1.28)), glassMat);
  sideGlassR.position.set(isRallyRacer ? 0.88 : 0.92, isRallyRacer ? 1.38 : 1.47, 0.08);
  sideGlassR.renderOrder = 2;
  chassisGroup.add(windshield, rearGlass, sideGlassL, sideGlassR);

  // Wing Side Mirrors
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(geo(new THREE.BoxGeometry(0.22, 0.06, 0.08)), polymerMat);
    stalk.position.set(sx * 1.07, 1.3, -0.58);
    const housing = new THREE.Mesh(geo(new THREE.BoxGeometry(0.22, 0.16, 0.13)), paintMat);
    housing.position.set(sx * 1.18, 1.34, -0.58);
    const mirrorFace = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.18, 0.12)), chromeMat);
    mirrorFace.position.set(sx * 1.18, 1.34, -0.51);
    chassisGroup.add(stalk, housing, mirrorFace);
  }

  // ==========================================================
  // 3. RECESSED CHROME SLAT GRILLE, STEEL BULL-BAR, ROLL-BAR & RACK
  // ==========================================================
  // Recessed dark grille pocket (-Z) + 4 individual chrome slats + central badge
  const grilleRecess = new THREE.Mesh(geo(new THREE.BoxGeometry(1.18, 0.34, 0.08)), polymerMat);
  grilleRecess.position.set(0, 0.78, -2.28);
  chassisGroup.add(grilleRecess);

  const slatGeo = geo(new THREE.BoxGeometry(1.1, 0.032, 0.05));
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(slatGeo, chromeMat);
    slat.position.set(0, 0.67 + i * 0.072, -2.31);
    chassisGroup.add(slat);
  }
  const grilleEmblem = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.1, 0.06)), trimMat);
  grilleEmblem.position.set(0, 0.78, -2.32);
  chassisGroup.add(grilleEmblem);

  // Front Steel Bull-Bar + Skid Plate
  const frontBumper = new THREE.Mesh(geo(new THREE.BoxGeometry(2.14, 0.24, 0.22)), steelMat);
  frontBumper.position.set(0, 0.48, -2.34);
  const bullHoop = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.05, 0.05, 1.48, 8)), chromeMat);
  bullHoop.rotation.z = Math.PI / 2;
  bullHoop.position.set(0, 0.88, -2.44);
  const bullPostGeo = geo(new THREE.CylinderGeometry(0.05, 0.05, 0.44, 8));
  const bullL = new THREE.Mesh(bullPostGeo, chromeMat);
  bullL.position.set(-0.68, 0.68, -2.44);
  const bullR = new THREE.Mesh(bullPostGeo, chromeMat);
  bullR.position.set(0.68, 0.68, -2.44);
  const skidPlate = new THREE.Mesh(geo(new THREE.BoxGeometry(1.1, 0.06, 0.42)), steelMat);
  skidPlate.position.set(0, 0.33, -2.22);
  skidPlate.rotation.x = 0.45;
  chassisGroup.add(frontBumper, bullHoop, bullL, bullR, skidPlate);

  // Chrome Rear Bumper
  const rearBumper = new THREE.Mesh(geo(new THREE.BoxGeometry(2.14, 0.22, 0.2)), chromeMat);
  rearBumper.position.set(0, 0.46, 2.46);
  chassisGroup.add(rearBumper);

  if (!isRallyRacer) {
    // Tubular Bed Roll-Bar behind cab + Roof Cargo Rack + Amber Lightbar Beacons
    const rollCross = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.055, 0.055, 1.78, 10)), chromeMat);
    rollCross.rotation.z = Math.PI / 2;
    rollCross.position.set(0, 1.84, 0.98);
    const rollPostGeo = geo(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8));
    for (const sx of [-0.84, 0.84]) {
      const post = new THREE.Mesh(rollPostGeo, chromeMat);
      post.position.set(sx, 1.5, 0.98);
      const brace = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8)), chromeMat);
      brace.position.set(sx, 1.48, 1.38);
      brace.rotation.x = 0.75;
      chassisGroup.add(post, brace);
    }
    chassisGroup.add(rollCross);

    // Roof Cargo Rack + Twin Amber Lightbar Beacons
    const rackFrame = new THREE.Mesh(geo(new THREE.BoxGeometry(1.48, 0.07, 1.18)), steelMat);
    rackFrame.position.set(0, 1.88, 0.08);
    const lightBarBase = new THREE.Mesh(geo(new THREE.BoxGeometry(1.14, 0.08, 0.22)), polymerMat);
    lightBarBase.position.set(0, 1.93, -0.35);
    const beaconL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.38, 0.11, 0.18)), beaconLeftMat);
    beaconL.position.set(-0.32, 1.98, -0.35);
    const beaconR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.38, 0.11, 0.18)), beaconRightMat);
    beaconR.position.set(0.32, 1.98, -0.35);
    chassisGroup.add(rackFrame, lightBarBase, beaconL, beaconR);
  } else {
    // Rally Roof Air Intake Scoop + Compact Rally Light Beacons
    const roofScoop = new THREE.Mesh(geo(new THREE.BoxGeometry(0.48, 0.16, 0.56)), paintMat);
    roofScoop.position.set(0, 1.77, -0.05);
    const scoopLip = new THREE.Mesh(geo(new THREE.BoxGeometry(0.38, 0.09, 0.08)), polymerMat);
    scoopLip.position.set(0, 1.77, -0.33);
    const beaconL = new THREE.Mesh(geo(new THREE.BoxGeometry(0.28, 0.08, 0.14)), beaconLeftMat);
    beaconL.position.set(-0.46, 1.75, -0.22);
    const beaconR = new THREE.Mesh(geo(new THREE.BoxGeometry(0.28, 0.08, 0.14)), beaconRightMat);
    beaconR.position.set(0.46, 1.75, -0.22);
    chassisGroup.add(roofScoop, scoopLip, beaconL, beaconR);
  }

  // Track-specific Rear Bed & Roof Cargo + Purchased Rig Upgrades
  if (track === 'primary') {
    // Rally fog light round pods mounted on front bumper
    const fogGeo = geo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateX(Math.PI / 2));
    for (const sx of [-0.35, 0.35]) {
      const fog = new THREE.Mesh(fogGeo, headlightMat);
      fog.position.set(sx, 0.56, -2.35);
      chassisGroup.add(fog);
    }
  } else if (track === 'olevel') {
    const trunkMat = mat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
    const trunk = new THREE.Mesh(geo(new THREE.BoxGeometry(1.26, 0.44, 0.95)), trunkMat);
    trunk.position.set(0, 0.96, 1.66);
    chassisGroup.add(trunk);
  } else if (track === 'hustler') {
    const solarMat = mat(
      new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, roughness: 0.18, metalness: 0.85, clearcoat: 1 })
    );
    const solar = new THREE.Mesh(geo(new THREE.BoxGeometry(1.36, 0.07, 0.94)), solarMat);
    solar.position.set(0, 1.95, 0.14);
    solar.rotation.x = 0.08;
    const crate = new THREE.Mesh(geo(new THREE.BoxGeometry(1.2, 0.46, 0.92)), trimMat);
    crate.position.set(0, 0.96, 1.66);
    chassisGroup.add(solar, crate);
  } else if (track === 'educator') {
    const bookCrate = new THREE.Mesh(geo(new THREE.BoxGeometry(1.34, 0.46, 0.94)), trimMat);
    bookCrate.position.set(0, 0.96, 1.66);
    chassisGroup.add(bookCrate);
  } else {
    const basketMat = mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.88 }));
    const b1 = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.38, 0.3, 0.5, 10)), basketMat);
    b1.position.set(-0.38, 0.98, 1.64);
    const b2 = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.38, 0.3, 0.5, 10)), trimMat);
    b2.position.set(0.38, 0.98, 1.72);
    chassisGroup.add(b1, b2);
  }

  // Upgrade Level 2+ Visuals: Hood Turbo Scoop, Roof Spotlights, Solar Roof Array
  const roofMountY = isRallyRacer ? 1.76 : 1.95;
  if (upgrades.engineLevel >= 2) {
    const scoop = new THREE.Mesh(geo(new THREE.BoxGeometry(0.56, 0.12, 0.52)), chromeMat);
    scoop.position.set(0, isRallyRacer ? 1.11 : 1.15, -1.48);
    scoop.rotation.x = 0.14;
    if (!isRallyRacer) {
      const snorkel = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.055, 0.06, 0.92, 8)), polymerMat);
      snorkel.position.set(0.98, 1.46, -0.78);
      chassisGroup.add(snorkel);
    }
    chassisGroup.add(scoop);
  }
  if (upgrades.suspensionLevel >= 2) {
    const spotBar = new THREE.Mesh(geo(new THREE.BoxGeometry(1.32, 0.12, 0.16)), chromeMat);
    spotBar.position.set(0, roofMountY + 0.02, -0.52);
    const spotLensMat = mat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 })
    );
    const spotGeo = geo(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10).rotateX(Math.PI / 2));
    for (const sx of [-0.44, -0.15, 0.15, 0.44]) {
      const lamp = new THREE.Mesh(spotGeo, spotLensMat);
      lamp.position.set(sx, roofMountY + 0.02, -0.61);
      chassisGroup.add(lamp);
    }
    chassisGroup.add(spotBar);
  }
  if (upgrades.solarBoosterLevel >= 2 && track !== 'hustler') {
    const upgSolarMat = mat(
      new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, roughness: 0.16, metalness: 0.88, clearcoat: 1 })
    );
    const upgSolar = new THREE.Mesh(geo(new THREE.BoxGeometry(1.3, 0.07, 0.86)), upgSolarMat);
    upgSolar.position.set(0, roofMountY, 0.34);
    chassisGroup.add(upgSolar);
  }

  // ==========================================================
  // 4. LED PROJECTOR HEADLIGHTS, TAILLIGHTS & TWIN EXHAUST + SMOKE
  // ==========================================================
  const hlLensGeo = geo(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12));
  hlLensGeo.rotateX(Math.PI / 2);
  const hlBezelGeo = geo(new THREE.BoxGeometry(0.38, 0.22, 0.08));
  for (const sx of [-0.76, 0.76]) {
    const bezel = new THREE.Mesh(hlBezelGeo, chromeMat);
    bezel.position.set(sx, 0.8, -2.28);
    const lens = new THREE.Mesh(hlLensGeo, headlightMat);
    lens.position.set(sx, 0.8, -2.31);
    chassisGroup.add(bezel, lens);
  }

  // Functional Headlights: Real PBR SpotLight + Projected Asphalt Light Pools + Subtle Volumetric Beams
  const headSpot = new THREE.SpotLight(0xfff1d6, 3.6, 38, Math.PI / 5.5, 0.62, 1.3);
  headSpot.position.set(0, 0.85, -2.35);
  headSpot.target.position.set(0, 0.0, -14.5);
  chassisGroup.add(headSpot, headSpot.target);

  const poolTex = tex(createHeadlightPoolTexture());
  const poolMat = mat(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const poolGeo = geo(new THREE.PlaneGeometry(2.6, 13.5));
  for (const sx of [-0.76, 0.76]) {
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(sx, 0.04, -8.8);
    pool.renderOrder = 3;
    chassisGroup.add(pool);
  }

  const beamMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    })
  );
  const beamGeo = geo(new THREE.ConeGeometry(2.1, 11.5, 16, 1, true));
  beamGeo.rotateX(Math.PI / 2);
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.position.set(-0.76, 0.44, -8.1);
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.position.set(0.76, 0.44, -8.1);
  chassisGroup.add(beamL, beamR);

  // Multi-Layer Glowing LED Taillight Housings (+Z)
  const tlHousingGeo = geo(new THREE.BoxGeometry(0.24, 0.48, 0.06));
  const tlGeo = geo(new THREE.BoxGeometry(0.17, 0.34, 0.09));
  const amberTurnMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
    })
  );
  const tlTurnGeo = geo(new THREE.BoxGeometry(0.17, 0.08, 0.09));
  for (const sx of [-0.88, 0.88]) {
    const housing = new THREE.Mesh(tlHousingGeo, polymerMat);
    housing.position.set(sx, 0.88, 2.43);
    const tl = new THREE.Mesh(tlGeo, brakeMat);
    tl.position.set(sx, 0.92, 2.46);
    const turn = new THREE.Mesh(tlTurnGeo, amberTurnMat);
    turn.position.set(sx, 0.71, 2.46);
    chassisGroup.add(housing, tl, turn);
  }

  // Twin Chrome Exhaust Pipes + Blue-Gold Nitro Flame Jets
  const pipeGeo = geo(new THREE.CylinderGeometry(0.08, 0.09, 0.36, 10));
  pipeGeo.rotateX(Math.PI / 2);
  const flameOuterMat = mat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
  );
  const flameCoreMat = mat(
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 })
  );
  const flameOuterGeo = geo(new THREE.ConeGeometry(0.24, 1.55, 10));
  flameOuterGeo.rotateX(Math.PI / 2);
  const flameCoreGeo = geo(new THREE.ConeGeometry(0.13, 1.0, 8));
  flameCoreGeo.rotateX(Math.PI / 2);

  const nitroFlames: THREE.Mesh[] = [];
  for (const sx of [-0.6, 0.6]) {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.position.set(sx, 0.35, 2.42);
    const outerJet = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outerJet.position.set(sx, 0.35, 3.22);
    outerJet.visible = false;
    const coreJet = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    coreJet.position.set(sx, 0.35, 2.95);
    coreJet.visible = false;
    chassisGroup.add(pipe, outerJet, coreJet);
    nitroFlames.push(outerJet, coreJet);
  }

  // Pooled Exhaust Smoke + Dusty Laterite Tire Trail Puffs (Zero-GC)
  const smokeGeo = geo(new THREE.DodecahedronGeometry(0.16, 0));
  const smokeMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const dustMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0x996544,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  const smokePuffs: {
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    side: number;
  }[] = [];
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    puff.visible = false;
    root.add(puff);
    smokePuffs.push({
      mesh: puff,
      life: (i / 12) * 0.65,
      maxLife: 0.65,
      side: i % 2 === 0 ? -0.6 : 0.6,
    });
  }

  const dustPuffs: {
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    side: number;
  }[] = [];
  for (let i = 0; i < 10; i++) {
    const dust = new THREE.Mesh(smokeGeo, dustMat);
    dust.visible = false;
    root.add(dust);
    dustPuffs.push({
      mesh: dust,
      life: (i / 10) * 0.55,
      maxLife: 0.55,
      side: i % 2 === 0 ? -1.02 : 1.02,
    });
  }

  // ==========================================================
  // 5. DEEP-TREAD TIRES, 5-SPOKE ALLOY RIMS & BRAKE CALIPERS
  // ==========================================================
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const tireGeo = geo(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 18));
  tireGeo.rotateZ(Math.PI / 2);
  const treadLugGeo = geo(new THREE.BoxGeometry(0.32, 0.045, 0.09));
  const rimLipGeo = geo(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 14));
  rimLipGeo.rotateZ(Math.PI / 2);
  const spokeGeo = geo(new THREE.BoxGeometry(0.36, 0.48, 0.055));
  const rotorGeo = geo(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12));
  rotorGeo.rotateZ(Math.PI / 2);
  const caliperGeo = geo(new THREE.BoxGeometry(0.12, 0.16, 0.12));

  const wheelCoords: [number, number, boolean][] = [
    [-1.02, -1.48, true],
    [1.02, -1.48, true],
    [-1.02, 1.48, false],
    [1.02, 1.48, false],
  ];

  for (const [wx, wz, isFront] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.45, wz);

    // Fixed steering knuckle brake rotor + red caliper inside wheel well
    const rotor = new THREE.Mesh(rotorGeo, steelMat);
    rotor.position.x = wx < 0 ? 0.05 : -0.05;
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(wx < 0 ? 0.04 : -0.04, 0.14, 0.12);
    pivot.add(rotor, caliper);

    // Spinning tire + 5-spoke alloy rim group
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    spinGroup.add(tire);

    // 8 radial deep-tread lugs around tire circumference
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * Math.PI * 2;
      const lug = new THREE.Mesh(treadLugGeo, tireMat);
      lug.position.set(0, Math.cos(a) * 0.445, Math.sin(a) * 0.445);
      lug.rotation.x = -a;
      spinGroup.add(lug);
    }

    // Metallic rim barrel + 5 alloy spokes + center hub cap
    const rimBarrel = new THREE.Mesh(rimLipGeo, steelMat);
    const hubCap = new THREE.Mesh(
      geo(new THREE.CylinderGeometry(0.09, 0.09, 0.37, 10)).rotateZ(Math.PI / 2),
      chromeMat
    );
    spinGroup.add(rimBarrel, hubCap);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (s / 5) * Math.PI;
      spinGroup.add(spoke);
    }

    pivot.add(spinGroup);
    root.add(pivot);
    wheels.push(spinGroup);
    if (isFront) frontWheelPivots.push(pivot);
  }

  enableShadows(root, true, true);

  return {
    root,
    chassisGroup,
    wheels,
    frontWheelPivots,
    brakeMat,
    beaconLeftMat,
    beaconRightMat,
    nitroFlames,
    updateExhaust: (dt: number, elapsed: number, speed: number, nitroOn: boolean) => {
      // Alternate amber roof lightbar beacons
      const pulseA = 0.45 + 0.55 * Math.sin(elapsed * 11);
      const pulseB = 0.45 + 0.55 * Math.cos(elapsed * 11);
      beaconLeftMat.emissiveIntensity = 0.4 + pulseA * 1.9;
      beaconRightMat.emissiveIntensity = 0.4 + pulseB * 1.9;

      // Update exhaust smoke + rear-tire dust / nitro trail puffs
      const activeSpeed = Math.max(6, speed);
      for (let i = 0; i < smokePuffs.length; i++) {
        const p = smokePuffs[i];
        p.life += dt * (nitroOn ? 1.85 : 1.0);
        if (p.life >= p.maxLife) {
          p.life -= p.maxLife;
        }
        const t = p.life / p.maxLife;
        p.mesh.visible = speed > 1 || nitroOn;
        if (p.mesh.visible) {
          const driftBack = 2.6 + t * (nitroOn ? 4.4 : 2.3) + activeSpeed * 0.02 * t;
          p.mesh.position.set(
            p.side + Math.sin(elapsed * 8 + i) * 0.08 * t,
            0.35 + t * 0.45,
            driftBack
          );
          const scale = (nitroOn ? 1.25 : 0.75) * (0.55 + t * 1.65);
          p.mesh.scale.setScalar(scale);
          p.mesh.rotation.y = elapsed * 2 + i;
        }
      }

      for (let i = 0; i < dustPuffs.length; i++) {
        const d = dustPuffs[i];
        d.life += dt * (nitroOn ? 2.1 : 1.25);
        if (d.life >= d.maxLife) {
          d.life -= d.maxLife;
        }
        const t = d.life / d.maxLife;
        d.mesh.visible = speed > 3 || nitroOn;
        if (d.mesh.visible) {
          const driftBack = 1.9 + t * (nitroOn ? 3.8 : 2.2) + activeSpeed * 0.015 * t;
          d.mesh.position.set(
            d.side + Math.sign(d.side) * t * 0.25 + Math.cos(elapsed * 10 + i) * 0.06,
            0.14 + t * 0.32,
            driftBack
          );
          const scale = (nitroOn ? 1.35 : 0.85) * (0.45 + t * 1.45);
          d.mesh.scale.setScalar(scale);
          d.mesh.rotation.z = elapsed * 2.5 + i;
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export interface PhotorealHorizonRig {
  mesh: THREE.Mesh;
  setWeather: (isRaining: boolean) => void;
  dispose: () => void;
}

export function createPhotorealHorizonBackdrop(
  horizonCanvas: HTMLCanvasElement,
  aniso = 4
): PhotorealHorizonRig {
  const tex = new THREE.CanvasTexture(horizonCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;

  const aspect = horizonCanvas.width / Math.max(1, horizonCanvas.height);
  const height = 84;
  const width = height * aspect;
  const geo = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(0xffffff),
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 24, -142);
  mesh.renderOrder = -5;

  return {
    mesh,
    setWeather: (isRaining: boolean) => {
      mat.color.setHex(isRaining ? 0x8d99a6 : 0xffffff);
      mat.opacity = isRaining ? 0.72 : 1.0;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export function createPhotorealPickupRig(
  rearSprite: CroppedPickupSprite,
  track: TrackId,
  upgrades: RigUpgrades = { engineLevel: 1, suspensionLevel: 1, solarBoosterLevel: 1 },
  primaryGender: AvatarGender = 'female',
  schoolName = "St. Anthony's High",
  vehicleId: VehicleId = 'pickup'
): PickupTruckRig {
  const avatar = getTrackAvatar(track, primaryGender);
  const spec = getVehicleSpec(vehicleId);
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };
  const tex = <T extends THREE.Texture>(t: T) => {
    disposables.push(t);
    return t;
  };

  // 1. Realistic Soft Ground Contact Shadow beneath tires & chassis (stays on tarmac during bounce)
  const [sc, sctx] = makeCanvas(256, 256);
  const sg = sctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  sg.addColorStop(0, 'rgba(6, 7, 10, 0.74)');
  sg.addColorStop(0.55, 'rgba(8, 9, 12, 0.44)');
  sg.addColorStop(1, 'rgba(8, 9, 12, 0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 256, 256);
  const shadowTex = tex(makeTex(sc, 1, 1, 4));
  const groundShadow = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(spec.shadowWidth, 2.75)),
    mat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    )
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(0, 0.025, 0.05);
  root.add(groundShadow);

  // 2. Cropped & Studio-Keyed Rear-Chase Vehicle Sprite
  const spriteTex = new THREE.CanvasTexture(rearSprite.canvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  spriteTex.anisotropy = 4;
  spriteTex.needsUpdate = true;
  tex(spriteTex);

  const truckW = spec.spriteWidth;
  const truckH = truckW * (rearSprite.height / Math.max(1, rearSprite.width));
  const truckMat = mat(
    new THREE.MeshBasicMaterial({
      map: spriteTex,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: true,
      toneMapped: true,
    })
  );
  const truckMesh = new THREE.Mesh(geo(new THREE.PlaneGeometry(truckW, truckH)), truckMat);
  truckMesh.position.set(0, truckH * 0.5 + 0.02, 0);
  chassisGroup.add(truckMesh);

  // Subtle school crew rear plate centered cleanly on the vehicle's rear plate recess
  const plateTex = tex(createBadgeTexture(schoolName.slice(0, 14) || avatar.name, '#0B0E14', avatar.badgeHex));
  const plateMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(0.42, 0.12)),
    mat(new THREE.MeshBasicMaterial({ map: plateTex }))
  );
  plateMesh.position.set(truckW * spec.plateXRatio, truckH * spec.plateYRatio, 0.022);
  chassisGroup.add(plateMesh);

  // 3. Spinning Tire Tread Illusion over left & right rear tires
  const [tc, tctx] = makeCanvas(64, 128);
  tctx.fillStyle = 'rgba(18, 20, 24, 0.72)';
  tctx.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 16) {
    tctx.fillStyle = 'rgba(54, 58, 66, 0.85)';
    tctx.fillRect(4, y, 24, 6);
    tctx.fillRect(36, y + 7, 24, 6);
    tctx.fillStyle = 'rgba(8, 10, 12, 0.9)';
    tctx.fillRect(4, y + 8, 56, 5);
  }
  const treadTex = tex(makeTex(tc, 1, 2, 4));
  const treadMat = mat(
    new THREE.MeshBasicMaterial({
      map: treadTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  const treadGeo = geo(new THREE.PlaneGeometry(vehicleId === 'lorry' ? 0.36 : 0.3, 0.24));
  for (const sx of [-1, 1]) {
    const tread = new THREE.Mesh(treadGeo, treadMat);
    tread.position.set(sx * truckW * spec.tireXRatio, truckH * spec.tireYRatio, 0.024);
    chassisGroup.add(tread);
  }

  // 4. Glowing Red Brake Lights + Additive Brake Flare Halos
  const brakeMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xff2a2a,
      emissive: 0xff1a1a,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  const [gc, gctx] = makeCanvas(128, 128);
  const gg = gctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  gg.addColorStop(0, 'rgba(255, 45, 35, 0.92)');
  gg.addColorStop(0.42, 'rgba(239, 32, 32, 0.45)');
  gg.addColorStop(1, 'rgba(239, 32, 32, 0)');
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 128, 128);
  const brakeGlowTex = tex(makeTex(gc, 1, 1, 4));
  const brakeGlowMat = mat(
    new THREE.MeshBasicMaterial({
      map: brakeGlowTex,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const brakeLensGeo = geo(new THREE.PlaneGeometry(0.11, 0.22));
  const brakeHaloGeo = geo(new THREE.PlaneGeometry(0.5, 0.62));
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(brakeLensGeo, brakeMat);
    lens.position.set(sx * truckW * spec.brakeXRatio, truckH * spec.brakeYRatio, 0.025);
    const halo = new THREE.Mesh(brakeHaloGeo, brakeGlowMat);
    halo.position.set(sx * truckW * spec.brakeXRatio, truckH * spec.brakeYRatio, 0.032);
    chassisGroup.add(lens, halo);
  }

  // Optional upgrade roof beacons (Lv 2+ Suspension adds subtle amber roof strobes)
  const beaconLeftMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
    })
  );
  const beaconRightMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.4,
    })
  );
  if (upgrades.suspensionLevel >= 2) {
    const bGeo = geo(new THREE.BoxGeometry(0.22, 0.06, 0.08));
    const bL = new THREE.Mesh(bGeo, beaconLeftMat);
    bL.position.set(-0.34, truckH * 0.97, 0.03);
    const bR = new THREE.Mesh(bGeo, beaconRightMat);
    bR.position.set(0.34, truckH * 0.97, 0.03);
    chassisGroup.add(bL, bR);
  }

  // 5. Twin Blue-Gold Nitro Flame Jets behind rear bumper
  const flameOuterMat = mat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
  );
  const flameCoreMat = mat(
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 })
  );
  const flameOuterGeo = geo(new THREE.ConeGeometry(0.22, 1.45, 10));
  flameOuterGeo.rotateX(Math.PI / 2);
  const flameCoreGeo = geo(new THREE.ConeGeometry(0.12, 0.95, 8));
  flameCoreGeo.rotateX(Math.PI / 2);

  const nitroFlames: THREE.Mesh[] = [];
  for (const sx of [-0.62, 0.62]) {
    const outerJet = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outerJet.position.set(sx, 0.34, 0.9);
    outerJet.visible = false;
    const coreJet = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    coreJet.position.set(sx, 0.34, 0.62);
    coreJet.visible = false;
    chassisGroup.add(outerJet, coreJet);
    nitroFlames.push(outerJet, coreJet);
  }

  // 6. Dusty Red-Ochre Masvingo Particles & Light Exhaust behind Rear Tires (Zero-GC)
  const dustGeo = geo(new THREE.DodecahedronGeometry(0.17, 0));
  const dustMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xb25c34,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const smokeMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );

  const dustPuffs: { mesh: THREE.Mesh; life: number; maxLife: number; side: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const dust = new THREE.Mesh(dustGeo, dustMat);
    dust.visible = false;
    root.add(dust);
    dustPuffs.push({
      mesh: dust,
      life: (i / 14) * 0.62,
      maxLife: 0.62,
      side: i % 2 === 0 ? -0.9 : 0.9,
    });
  }

  const smokePuffs: { mesh: THREE.Mesh; life: number; maxLife: number; side: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(dustGeo, smokeMat);
    puff.visible = false;
    root.add(puff);
    smokePuffs.push({
      mesh: puff,
      life: (i / 8) * 0.55,
      maxLife: 0.55,
      side: i % 2 === 0 ? -0.58 : 0.58,
    });
  }

  return {
    root,
    chassisGroup,
    wheels: [],
    frontWheelPivots: [],
    brakeMat,
    beaconLeftMat,
    beaconRightMat,
    nitroFlames,
    updateExhaust: (dt: number, elapsed: number, speed: number, nitroOn: boolean) => {
      // Spin tire tread texture continuously proportional to road speed
      treadTex.offset.y -= Math.max(0, speed) * dt * 0.32;

      // Sync red brake glow halo with brakeMat.emissiveIntensity set by HighwayRunner3D
      const braking = brakeMat.emissiveIntensity > 2.0;
      brakeMat.opacity = braking ? 0.92 : 0.34;
      brakeGlowMat.opacity = braking ? 0.85 : 0.25;

      // Alternate amber roof beacons
      const pulseA = 0.45 + 0.55 * Math.sin(elapsed * 11);
      const pulseB = 0.45 + 0.55 * Math.cos(elapsed * 11);
      beaconLeftMat.emissiveIntensity = 0.4 + pulseA * 1.9;
      beaconRightMat.emissiveIntensity = 0.4 + pulseB * 1.9;

      // Dusty red-ochre particles kicking up behind rear tires
      const activeSpeed = Math.max(4, speed);
      for (let i = 0; i < dustPuffs.length; i++) {
        const d = dustPuffs[i];
        d.life += dt * (nitroOn ? 2.2 : 1.35);
        if (d.life >= d.maxLife) d.life -= d.maxLife;
        const t = d.life / d.maxLife;
        d.mesh.visible = speed > 2 || nitroOn;
        if (d.mesh.visible) {
          d.mesh.position.set(
            d.side + Math.sign(d.side) * t * 0.34 + Math.cos(elapsed * 12 + i) * 0.08,
            0.12 + t * 0.42,
            0.22 + t * (nitroOn ? 3.5 : 2.15) + activeSpeed * 0.014 * t
          );
          const scale = (nitroOn ? 1.45 : 0.9) * (0.45 + t * 1.5);
          d.mesh.scale.setScalar(scale);
          d.mesh.rotation.z = elapsed * 3 + i;
        }
      }

      for (let i = 0; i < smokePuffs.length; i++) {
        const p = smokePuffs[i];
        p.life += dt * (nitroOn ? 1.9 : 1.0);
        if (p.life >= p.maxLife) p.life -= p.maxLife;
        const t = p.life / p.maxLife;
        p.mesh.visible = speed > 1 || nitroOn;
        if (p.mesh.visible) {
          p.mesh.position.set(
            p.side + Math.sin(elapsed * 9 + i) * 0.07 * t,
            0.3 + t * 0.38,
            0.35 + t * (nitroOn ? 3.8 : 2.0) + activeSpeed * 0.016 * t
          );
          const scale = (nitroOn ? 1.1 : 0.65) * (0.45 + t * 1.3);
          p.mesh.scale.setScalar(scale);
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export const createPhotorealVehicleRig = createPhotorealPickupRig;

export interface PhotorealTrafficRig {
  mesh: THREE.Group;
  update: (dt: number, elapsed: number, roadSpeed: number) => void;
  dispose: () => void;
}

export function createPhotorealTrafficRig(
  sprite: CroppedPickupSprite,
  vehicleId: 'sedan' | 'kombi' | 'lorry'
): PhotorealTrafficRig {
  const spec = getVehicleSpec(vehicleId);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };
  const tex = <T extends THREE.Texture>(t: T) => {
    disposables.push(t);
    return t;
  };

  // Soft ground shadow
  const [sc, sctx] = makeCanvas(128, 128);
  const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  sg.addColorStop(0, 'rgba(6, 7, 10, 0.72)');
  sg.addColorStop(0.6, 'rgba(8, 9, 12, 0.36)');
  sg.addColorStop(1, 'rgba(8, 9, 12, 0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = tex(makeTex(sc, 1, 1, 2));
  const shadow = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(spec.shadowWidth, 2.5)),
    mat(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.024, 0.04);
  root.add(shadow);

  const spriteTex = new THREE.CanvasTexture(sprite.canvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  spriteTex.anisotropy = 4;
  spriteTex.needsUpdate = true;
  tex(spriteTex);

  const w = spec.spriteWidth;
  const h = w * (sprite.height / Math.max(1, sprite.width));
  const spriteMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(w, h)),
    mat(
      new THREE.MeshBasicMaterial({
        map: spriteTex,
        transparent: true,
        alphaTest: 0.08,
        depthWrite: true,
        toneMapped: true,
      })
    )
  );
  spriteMesh.position.set(0, h * 0.5 + 0.02, 0);
  body.add(spriteMesh);

  // Taillight glow points
  const [gc, gctx] = makeCanvas(64, 64);
  const gg = gctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gg.addColorStop(0, 'rgba(255, 50, 35, 0.85)');
  gg.addColorStop(1, 'rgba(239, 32, 32, 0)');
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 64, 64);
  const glowTex = tex(makeTex(gc, 1, 1, 2));
  const glowMat = mat(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const glowGeo = geo(new THREE.PlaneGeometry(0.42, 0.46));
  for (const sx of [-1, 1]) {
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(sx * w * spec.brakeXRatio, h * spec.brakeYRatio, 0.028);
    body.add(glow);
  }

  return {
    mesh: root,
    update: (_dt: number, elapsed: number, roadSpeed: number) => {
      body.position.y = Math.sin(elapsed * 11 + roadSpeed * 0.2) * 0.015;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function createRoadHazard(kind: 'barricade' | 'spikes'): {
  mesh: THREE.Group;
  dispose: () => void;
} {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  if (kind === 'barricade') {
    const baseMat = mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    const [c, ctx] = makeCanvas(256, 64);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#DC2626' : '#F8FAFC';
      ctx.fillRect(x, 0, 32, 64);
    }
    const stripeTex = makeTex(c);
    disposables.push(stripeTex);

    const concrete = new THREE.Mesh(geo(new THREE.BoxGeometry(3.0, 0.62, 0.85)), baseMat);
    concrete.position.y = 0.31;
    const board = new THREE.Mesh(
      geo(new THREE.BoxGeometry(3.15, 0.65, 0.2)),
      mat(new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 }))
    );
    board.position.y = 1.02;
    const beacon = new THREE.Mesh(
      geo(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10)),
      mat(
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xef4444,
          emissiveIntensity: 1.8,
        })
      )
    );
    beacon.position.set(0, 1.48, 0);
    root.add(concrete, board, beacon);
  } else {
    // Scam Spikes strip
    const plateMat = mat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.7 })
    );
    const spikeMat = mat(
      new THREE.MeshStandardMaterial({
        color: 0xf87171,
        emissive: 0xdc2626,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    const plate = new THREE.Mesh(geo(new THREE.BoxGeometry(3.2, 0.14, 0.9)), plateMat);
    plate.position.y = 0.07;
    root.add(plate);
    const spikeGeo = geo(new THREE.ConeGeometry(0.16, 0.72, 6));
    for (let sx = -1.25; sx <= 1.26; sx += 0.5) {
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.set(sx, 0.46, 0);
      root.add(spike);
    }
  }

  enableShadows(root, true, true);
  return {
    mesh: root,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function createRoadPickup(kind: 'cash' | 'rep'): {
  mesh: THREE.Group;
  dispose: () => void;
} {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  if (kind === 'cash') {
    const tex = createBadgeTexture('$25', '#10B981', '#FDE047');
    disposables.push(tex);
    const crate = new THREE.Mesh(
      geo(new THREE.BoxGeometry(1.35, 1.35, 1.35)),
      mat(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.3,
          metalness: 0.45,
          emissive: 0x059669,
          emissiveIntensity: 0.3,
        })
      )
    );
    crate.position.y = 0.95;
    const rim = new THREE.Mesh(
      geo(new THREE.TorusGeometry(1.1, 0.08, 8, 20)),
      mat(new THREE.MeshBasicMaterial({ color: 0xfde047 }))
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.15;
    root.add(crate, rim);
  } else {
    const core = new THREE.Mesh(
      geo(new THREE.OctahedronGeometry(0.75, 0)),
      mat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.1,
          roughness: 0.15,
          metalness: 0.85,
        })
      )
    );
    core.position.y = 1.1;
    const halo = new THREE.Mesh(
      geo(new THREE.TorusGeometry(1.0, 0.1, 8, 24)),
      mat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
    );
    halo.position.y = 1.1;
    halo.rotation.x = 0.5;
    root.add(core, halo);
  }

  return {
    mesh: root,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export interface SideHustlePortalRig {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  disc: THREE.Mesh;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function createSideHustlePortal(): SideHustlePortalRig {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  const violetGlowMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.7,
    })
  );
  const darkBaseMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x1e1035, roughness: 0.65, metalness: 0.45 })
  );

  // Flush tarmac anchor pad
  const pad = new THREE.Mesh(geo(new THREE.CylinderGeometry(1.55, 1.65, 0.08, 22)), darkBaseMat);
  pad.position.y = 0.04;
  root.add(pad);

  // Dual glowing purple side pylons
  const pylonGeo = geo(new THREE.CylinderGeometry(0.14, 0.19, 3.1, 10));
  const pylonL = new THREE.Mesh(pylonGeo, violetGlowMat);
  pylonL.position.set(-1.52, 1.55, 0);
  const pylonR = new THREE.Mesh(pylonGeo, violetGlowMat);
  pylonR.position.set(1.52, 1.55, 0);
  root.add(pylonL, pylonR);

  // Glowing rotating outer torus portal ring
  const ring = new THREE.Mesh(
    geo(new THREE.TorusGeometry(1.38, 0.14, 12, 28)),
    violetGlowMat
  );
  ring.position.set(0, 1.88, 0);
  root.add(ring);

  // Translucent neon violet portal energy disc
  const discMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const disc = new THREE.Mesh(geo(new THREE.CircleGeometry(1.24, 24)), discMat);
  disc.position.set(0, 1.88, 0);
  root.add(disc);

  // Overhead "SIDE HUSTLE · 2X" CanvasTexture sign facing oncoming camera (+Z)
  const signTex = createBadgeTexture('SIDE HUSTLE 2X', '#2E1065', '#FDE047');
  disposables.push(signTex);
  const signMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(3.2, 0.92)),
    mat(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }))
  );
  signMesh.position.set(0, 3.72, 0.05);
  root.add(signMesh);

  return {
    mesh: root,
    ring,
    disc,
    update: (elapsed: number) => {
      ring.rotation.z = elapsed * 2.2;
      const pulse = 0.38 + 0.18 * Math.sin(elapsed * 6);
      discMat.opacity = pulse;
      signMesh.position.y = 3.72 + Math.sin(elapsed * 4) * 0.08;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function createSteelTollgate(stageNumber: number, gateTitle: string): TollgateRig {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  const steelMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.72 })
  );
  const boothMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.2 })
  );
  const beaconMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    })
  );

  // Toll Booths & Steel Towers on Left and Right Shoulders
  const boothGeo = geo(new THREE.BoxGeometry(2.8, 3.6, 4.2));
  const boothL = new THREE.Mesh(boothGeo, boothMat);
  boothL.position.set(-8.6, 1.8, 0);
  const boothR = new THREE.Mesh(boothGeo, boothMat);
  boothR.position.set(8.6, 1.8, 0);
  root.add(boothL, boothR);

  const towerGeo = geo(new THREE.BoxGeometry(1.4, 7.6, 1.4));
  const towerL = new THREE.Mesh(towerGeo, steelMat);
  towerL.position.set(-7.6, 3.8, 0);
  const towerR = new THREE.Mesh(towerGeo, steelMat);
  towerR.position.set(7.6, 3.8, 0);
  root.add(towerL, towerR);

  // Overhead Gantry Truss
  const gantry = new THREE.Mesh(geo(new THREE.BoxGeometry(18.0, 1.5, 1.8)), steelMat);
  gantry.position.set(0, 7.2, 0);
  root.add(gantry);

  // Illuminated Tollgate Sign facing oncoming camera (+Z)
  const [sc, sctx] = makeCanvas(512, 128);
  sctx.fillStyle = '#0B0E14';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#F59E0B';
  sctx.lineWidth = 8;
  sctx.strokeRect(6, 6, 500, 116);
  sctx.fillStyle = '#F4F1EA';
  sctx.font = '800 34px "Barlow Condensed", sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText(gateTitle, 256, 48);
  sctx.fillStyle = '#EF4444';
  sctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  sctx.fillText(`STAGE ${stageNumber} · PASS >= 50% TO BREACH`, 256, 94);
  const signTex = makeTex(sc);
  disposables.push(signTex);

  const signMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(13.8, 3.1)),
    mat(new THREE.MeshBasicMaterial({ map: signTex }))
  );
  signMesh.position.set(0, 7.2, 0.95);
  root.add(signMesh);

  // Status Beacon Lamps on Towers
  const beaconGeo = geo(new THREE.SphereGeometry(0.42, 10, 10));
  const beaconL = new THREE.Mesh(beaconGeo, beaconMat);
  beaconL.position.set(-7.6, 8.0, 0);
  const beaconR = new THREE.Mesh(beaconGeo, beaconMat);
  beaconR.position.set(7.6, 8.0, 0);
  root.add(beaconL, beaconR);

  // Hinged Armored Steel Barrier Arms
  const armMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.5 })
  );
  const armTrimMat = mat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));

  const barrierLeft = new THREE.Group();
  barrierLeft.position.set(-6.9, 1.35, 0.4);
  const armL = new THREE.Mesh(geo(new THREE.BoxGeometry(6.9, 0.34, 0.28)), armMat);
  armL.position.x = 3.45;
  const stripeL = new THREE.Mesh(geo(new THREE.BoxGeometry(6.9, 0.12, 0.32)), armTrimMat);
  stripeL.position.x = 3.45;
  barrierLeft.add(armL, stripeL);

  const barrierRight = new THREE.Group();
  barrierRight.position.set(6.9, 1.35, 0.4);
  const armR = new THREE.Mesh(geo(new THREE.BoxGeometry(6.9, 0.34, 0.28)), armMat);
  armR.position.x = -3.45;
  const stripeR = new THREE.Mesh(geo(new THREE.BoxGeometry(6.9, 0.12, 0.32)), armTrimMat);
  stripeR.position.x = -3.45;
  barrierRight.add(armR, stripeR);
  root.add(barrierLeft, barrierRight);

  // Glowing Red Laser Barrier Beams
  const laserGroup = new THREE.Group();
  const laserMat = mat(
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.8 })
  );
  for (const ly of [0.85, 2.15, 3.3]) {
    const bar = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.08, 0.08, 13.8, 8)), laserMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, ly, 0);
    laserGroup.add(bar);
  }
  root.add(laserGroup);

  enableShadows(root, true, true);

  return {
    root,
    barrierLeft,
    barrierRight,
    laserGroup,
    beaconMat,
    setPassedState: (smashT: number) => {
      laserGroup.visible = false;
      beaconMat.color.setHex(0x10b981);
      beaconMat.emissive.setHex(0x10b981);
      const lift = Math.min(1, smashT * 1.45) * 1.35;
      barrierLeft.rotation.z = lift;
      barrierRight.rotation.z = -lift;
    },
    resetState: () => {
      laserGroup.visible = true;
      beaconMat.color.setHex(0xef4444);
      beaconMat.emissive.setHex(0xef4444);
      barrierLeft.rotation.z = 0;
      barrierRight.rotation.z = 0;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function createCommuterKombi(routeLabel = 'ZAKA – MASVINGO'): {
  root: THREE.Group;
  wheels: THREE.Group[];
  dispose: () => void;
} {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  const tireBump = createTireTreadBump();
  const routeTex = createBadgeTexture(routeLabel, '#162133', '#E2C067');
  const poolTex = createHeadlightPoolTexture();
  disposables.push(tireBump, routeTex, poolTex);

  const shadow = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(2.6, 5.4)),
    mat(new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0.5, depthWrite: false }))
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const bodyPaintMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: 0xded9ce,
      roughness: 0.2,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.25,
    })
  );
  const stripeMat = mat(
    new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.25, metalness: 0.4, clearcoat: 0.9 })
  );
  const chromeMat = mat(new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.14, metalness: 0.95 }));
  const polymerMat = mat(new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.8, metalness: 0.1 }));
  const glassMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x07121d,
      transparent: true,
      opacity: 0.82,
      metalness: 0.28,
      roughness: 0.05,
      clearcoat: 1.0,
      envMapIntensity: 1.85,
    })
  );
  const tireMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x16181c,
      bumpMap: tireBump,
      bumpScale: 0.04,
      roughness: 0.88,
    })
  );
  const hlMat = mat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef3c7, emissiveIntensity: 2.6 }));
  const tlMat = mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 1.15 }));

  // Sculpted HiAce/Quantum Commuter Van Profile
  const kombiShape = new THREE.Shape();
  kombiShape.moveTo(-2.35, 0.44);
  kombiShape.lineTo(-2.45, 1.06); // flat commuter nose
  kombiShape.lineTo(-1.85, 2.08); // raked cab windshield
  kombiShape.lineTo(2.15, 2.08); // long roof
  kombiShape.lineTo(2.35, 1.15); // tailgate slope
  kombiShape.lineTo(2.3, 0.44);
  kombiShape.closePath();

  const bodyGeo = geo(
    new THREE.ExtrudeGeometry(kombiShape, {
      depth: 1.84,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    })
  );
  bodyGeo.translate(0, 0, -0.92);
  bodyGeo.rotateY(-Math.PI / 2);
  root.add(new THREE.Mesh(bodyGeo, bodyPaintMat));

  // Side livery stripe + dark tinted commuter windows + destination board
  const stripeGeo = geo(new THREE.BoxGeometry(1.98, 0.2, 4.65));
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0, 0.96, -0.04);
  root.add(stripe);

  const sideWinGeo = geo(new THREE.BoxGeometry(2.0, 0.62, 3.65));
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  sideWin.position.set(0, 1.56, 0.24);
  const frontWin = new THREE.Mesh(geo(new THREE.BoxGeometry(1.66, 0.72, 0.06)), glassMat);
  frontWin.position.set(0, 1.62, -2.14);
  frontWin.rotation.x = 0.52;
  const rearWin = new THREE.Mesh(geo(new THREE.BoxGeometry(1.58, 0.6, 0.06)), glassMat);
  rearWin.position.set(0, 1.58, 2.34);
  rearWin.rotation.x = -0.18;
  root.add(sideWin, frontWin, rearWin);

  // Destination sign on upper brow + roof luggage rack with tarped bags
  const destMesh = new THREE.Mesh(
    geo(new THREE.PlaneGeometry(1.36, 0.24)),
    mat(new THREE.MeshBasicMaterial({ map: routeTex }))
  );
  destMesh.position.set(0, 2.0, -2.02);
  const rack = new THREE.Mesh(geo(new THREE.BoxGeometry(1.48, 0.1, 2.6)), polymerMat);
  rack.position.set(0, 2.18, 0.45);
  const tarpLoad = new THREE.Mesh(
    geo(new THREE.BoxGeometry(1.26, 0.34, 1.9)),
    mat(new THREE.MeshStandardMaterial({ color: 0x3b4e38, roughness: 0.92 }))
  );
  tarpLoad.position.set(0, 2.38, 0.45);
  root.add(destMesh, rack, tarpLoad);

  // Chrome bumpers, wheel arches, headlights (+ ground light pools) & red taillights
  const frontBump = new THREE.Mesh(geo(new THREE.BoxGeometry(2.04, 0.22, 0.18)), chromeMat);
  frontBump.position.set(0, 0.48, -2.48);
  const rearBump = new THREE.Mesh(geo(new THREE.BoxGeometry(2.04, 0.22, 0.18)), chromeMat);
  rearBump.position.set(0, 0.48, 2.38);
  root.add(frontBump, rearBump);

  const archGeo = geo(new THREE.TorusGeometry(0.46, 0.09, 8, 14, Math.PI));
  for (const [ax, az] of [
    [-0.98, -1.52],
    [0.98, -1.52],
    [-0.98, 1.48],
    [0.98, 1.48],
  ]) {
    const arch = new THREE.Mesh(archGeo, polymerMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(ax, 0.42, az);
    root.add(arch);
  }

  const poolMat = mat(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const poolGeo = geo(new THREE.PlaneGeometry(1.9, 9.5));
  for (const sx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(geo(new THREE.BoxGeometry(0.28, 0.16, 0.08)), hlMat);
    hl.position.set(sx, 0.78, -2.46);
    const tl = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.44, 0.08)), tlMat);
    tl.position.set(sx * 1.15, 0.92, 2.36);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(sx, 0.04, -7.2);
    root.add(hl, tl, pool);
  }

  // Wheels with treaded rubber & steel hubcaps
  const wheels: THREE.Group[] = [];
  const wGeo = geo(new THREE.CylinderGeometry(0.39, 0.39, 0.28, 16).rotateZ(Math.PI / 2));
  const hubGeo = geo(new THREE.CylinderGeometry(0.23, 0.23, 0.3, 12).rotateZ(Math.PI / 2));
  for (const [wx, wz] of [
    [-0.94, -1.52],
    [0.94, -1.52],
    [-0.94, 1.48],
    [0.94, 1.48],
  ]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.39, wz);
    wg.add(new THREE.Mesh(wGeo, tireMat), new THREE.Mesh(hubGeo, chromeMat));
    root.add(wg);
    wheels.push(wg);
  }

  enableShadows(root, true, true);
  return {
    root,
    wheels,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function createCartoonSkyDome(): { mesh: THREE.Mesh; dispose: () => void } {
  const [sc, ctx] = makeCanvas(512, 512);
  // Natural grounded Zimbabwean golden-hour atmospheric gradient (no oversaturated cartoon hues)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0.0, '#304966'); // deep atmospheric slate-blue zenith
  skyGrad.addColorStop(0.24, '#4e6d8c'); // muted cerulean
  skyGrad.addColorStop(0.43, '#8ea0ad'); // distant savanna mist
  skyGrad.addColorStop(0.51, '#ccb197'); // dusty warm peach-amber transition
  skyGrad.addColorStop(0.57, '#c79369'); // golden-hour horizon haze
  skyGrad.addColorStop(0.78, '#9e6c45');
  skyGrad.addColorStop(1.0, '#6e462a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle realistic high-altitude cirrus & stratus cloud wisps
  for (let i = 0; i < 18; i++) {
    const cx = (i * 83) % 512;
    const cy = 155 + ((i * 29) % 68);
    const w = 55 + (i % 4) * 28;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w);
    g.addColorStop(0, 'rgba(235, 224, 210, 0.24)');
    g.addColorStop(1, 'rgba(235, 224, 210, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - w, cy - 16, w * 2, 32);
  }

  const skyTex = new THREE.CanvasTexture(sc);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  skyTex.needsUpdate = true;

  const skyGeo = new THREE.SphereGeometry(235, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.renderOrder = -1;

  return {
    mesh,
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
      skyTex.dispose();
    },
  };
}

function createDisplacedGraniteGeo(radius: number, seed: number): THREE.BufferGeometry {
  // Higher subdivision (detail = 2) with multi-octave rocky displacement & smooth normals
  const g = new THREE.IcosahedronGeometry(radius, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const qx = Math.round(x * 1000);
    const qy = Math.round(y * 1000);
    const qz = Math.round(z * 1000);
    const h1 = Math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + seed * 19.3) * 43758.5453;
    const h2 = Math.sin(qx * 39.346 + qy * 11.135 + qz * 83.155 + seed * 7.1) * 24634.6345;
    const f1 = h1 - Math.floor(h1);
    const f2 = h2 - Math.floor(h2);
    const amp = 0.8 + f1 * 0.28 + f2 * 0.14;
    const ySquash = y < 0 ? 0.74 : 0.98;
    pos.setXYZ(i, x * amp, y * amp * ySquash, z * amp);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

export function createHighwayEnvironment(maxAniso: number): HighwayEnvironmentRig {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };
  const aniso = Math.min(8, Math.max(1, maxAniso));

  // 1. High-Detail Procedural PBR Asphalt (Albedo + Bump + Roughness Maps)
  const [rc, rctx] = makeCanvas(512, 512);
  const [rbc, rbctx] = makeCanvas(512, 512);
  const [rrc, rrctx] = makeCanvas(512, 512);

  rctx.fillStyle = '#1e2126';
  rctx.fillRect(0, 0, 512, 512);
  rbctx.fillStyle = '#808080';
  rbctx.fillRect(0, 0, 512, 512);
  // Default matte tarmac roughness (~0.84 -> #d6d6d6)
  rrctx.fillStyle = '#d6d6d6';
  rrctx.fillRect(0, 0, 512, 512);

  // Polished tire-wear wheel tracks (lower roughness #787878 so low-angle sun glints naturally off worn asphalt!)
  for (const laneCenter of [98, 256, 414]) {
    for (const trackOff of [-22, 22]) {
      const grad = rctx.createLinearGradient(laneCenter + trackOff - 16, 0, laneCenter + trackOff + 16, 0);
      grad.addColorStop(0, 'rgba(12, 14, 18, 0)');
      grad.addColorStop(0.5, 'rgba(12, 14, 18, 0.28)');
      grad.addColorStop(1, 'rgba(12, 14, 18, 0)');
      rctx.fillStyle = grad;
      rctx.fillRect(laneCenter + trackOff - 16, 0, 32, 512);

      const rGrad = rrctx.createLinearGradient(laneCenter + trackOff - 16, 0, laneCenter + trackOff + 16, 0);
      rGrad.addColorStop(0, 'rgba(115, 115, 115, 0)');
      rGrad.addColorStop(0.5, 'rgba(110, 110, 110, 0.85)');
      rGrad.addColorStop(1, 'rgba(115, 115, 115, 0)');
      rrctx.fillStyle = rGrad;
      rrctx.fillRect(laneCenter + trackOff - 16, 0, 32, 512);
    }
  }

  // Fine asphalt mineral aggregate noise (Albedo + Bump + Roughness variation)
  for (let i = 0; i < 2600; i++) {
    const x = (i * 89) % 512;
    const y = (i * 157) % 512;
    rctx.fillStyle =
      i % 4 === 0
        ? 'rgba(180, 185, 192, 0.06)'
        : i % 2 === 0
        ? 'rgba(110, 118, 128, 0.05)'
        : 'rgba(8, 10, 14, 0.2)';
    rctx.fillRect(x, y, 2, 2);

    rbctx.fillStyle = i % 2 === 0 ? 'rgba(225,225,225,0.4)' : 'rgba(35,35,35,0.4)';
    rbctx.fillRect(x, y, 2, 2);

    rrctx.fillStyle = i % 3 === 0 ? 'rgba(245,245,245,0.22)' : 'rgba(130,130,130,0.2)';
    rrctx.fillRect(x, y, 3, 3);
  }

  // Cracked & dusty weathered tarmac shoulder edges
  for (let y = 0; y < 512; y += 6) {
    const edgeL = 10 + ((y * 13) % 8);
    const edgeR = 502 - ((y * 17) % 8);
    rctx.fillStyle = 'rgba(112, 62, 36, 0.55)';
    rctx.fillRect(0, y, edgeL, 6);
    rctx.fillRect(edgeR, y, 512 - edgeR, 6);
    rbctx.fillStyle = '#383838';
    rbctx.fillRect(edgeL - 2, y, 3, 6);
    rbctx.fillRect(edgeR - 1, y, 3, 6);
  }

  // Faded off-white edge lines & weathered dashed lane dividers
  rctx.fillStyle = '#C9CCD1';
  rctx.fillRect(16, 0, 8, 512);
  rctx.fillRect(488, 0, 8, 512);
  for (let y = 16; y < 512; y += 128) {
    rctx.fillStyle = '#D4B46A';
    rctx.fillRect(172, y, 8, 66);
    rctx.fillRect(332, y, 8, 66);
  }

  const roadTexture = makeTex(rc, 1, 18, aniso, false);
  const roadBump = makeTex(rbc, 1, 18, aniso, true);
  const roadRoughness = makeTex(rrc, 1, 18, aniso, true);
  disposables.push(roadTexture, roadBump, roadRoughness);

  // Widened 16.4m asphalt corridor (playable 3 lanes + right-shoulder Kombi passing strip)
  const roadMat = mat(
    new THREE.MeshStandardMaterial({
      map: roadTexture,
      bumpMap: roadBump,
      bumpScale: 0.035,
      roughnessMap: roadRoughness,
      roughness: 0.86,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const road = new THREE.Mesh(geo(new THREE.PlaneGeometry(15.2, 260)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0.6, 0.02, -90);
  road.receiveShadow = true;
  root.add(road);

  // 2. Dusty Red-Brown Laterite Savanna Terrain (Albedo + Bump + Roughness)
  const [gc, gctx] = makeCanvas(256, 256);
  const [gbc, gbctx] = makeCanvas(256, 256);
  const earthGrad = gctx.createLinearGradient(0, 0, 256, 256);
  earthGrad.addColorStop(0, '#723b23');
  earthGrad.addColorStop(0.5, '#7e4328');
  earthGrad.addColorStop(1, '#64321c');
  gctx.fillStyle = earthGrad;
  gctx.fillRect(0, 0, 256, 256);
  gbctx.fillStyle = '#808080';
  gbctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1100; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 139) % 256;
    gctx.fillStyle =
      i % 3 === 0
        ? 'rgba(148, 86, 52, 0.32)'
        : i % 2 === 0
        ? 'rgba(52, 22, 10, 0.34)'
        : 'rgba(116, 62, 34, 0.28)';
    gctx.fillRect(gx, gy, 2, 2);

    gbctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.45)' : 'rgba(35,35,35,0.45)';
    gbctx.fillRect(gx, gy, 2, 2);
  }
  const savannaTex = makeTex(gc, 24, 28, aniso, false);
  const savannaBump = makeTex(gbc, 24, 28, aniso, true);
  const shoulderTex = makeTex(gc, 1, 26, aniso, false);
  const shoulderBump = makeTex(gbc, 1, 26, aniso, true);
  disposables.push(savannaTex, savannaBump, shoulderTex, shoulderBump);

  const savannaMat = mat(
    new THREE.MeshStandardMaterial({
      map: savannaTex,
      bumpMap: savannaBump,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const ground = new THREE.Mesh(geo(new THREE.PlaneGeometry(260, 290)), savannaMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -90);
  ground.receiveShadow = true;
  root.add(ground);

  const shoulderMat = mat(
    new THREE.MeshStandardMaterial({
      map: shoulderTex,
      bumpMap: shoulderBump,
      bumpScale: 0.07,
      roughness: 0.93,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const shoulderGeo = geo(new THREE.PlaneGeometry(4.4, 260));
  const shL = new THREE.Mesh(shoulderGeo, shoulderMat);
  shL.rotation.x = -Math.PI / 2;
  shL.position.set(-9.2, 0.012, -90);
  shL.receiveShadow = true;
  const shR = new THREE.Mesh(shoulderGeo, shoulderMat);
  shR.rotation.x = -Math.PI / 2;
  shR.position.set(10.4, 0.012, -90);
  shR.receiveShadow = true;
  root.add(shL, shR);

  // 3. Pooled Living Zaka Landmarks
  const landmarkKinds: LandmarkKind[] = [
    'homestead',
    'maize_plot',
    'jerera_market',
    'danda_school',
    'homestead',
    'maize_plot',
    'jerera_market',
    'danda_school',
  ];
  const landmarkSpan = 240;
  const landmarks: { rig: DistrictLandmarkRig; z: number }[] = landmarkKinds.map((kind, i) => {
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const z = 10 - i * (landmarkSpan / landmarkKinds.length);
    const rig = createDistrictLandmarkCluster(kind, side);
    rig.root.position.set(side * 21.2, 0, z);
    root.add(rig.root);
    return { rig, z };
  });

  // 4. Cruising Zimbabwean Commuter Kombi along right shoulder lay-by
  const kombi = createCommuterKombi('ZAKA – MASVINGO');
  let kombiZ = -38;
  kombi.root.position.set(6.9, 0, kombiZ);
  root.add(kombi.root);

  // 5. Scrolling Roadside Props, Organic Granite Kopjes, Multi-Branched Msasas & Dry Savanna Grass Blades
  const sceneryItems: {
    z: number;
    x: number;
    kind: 'lamp' | 'msasa' | 'baobab' | 'kopje' | 'stud' | 'grass';
    side: number;
  }[] = [];
  const totalSpan = 240;
  for (let i = 0; i < 24; i++) {
    const z = 25 - (i * totalSpan) / 24;
    sceneryItems.push({ z, x: -2.1, kind: 'stud', side: -1 });
    sceneryItems.push({ z, x: 2.1, kind: 'stud', side: 1 });
  }
  for (let i = 0; i < 12; i++) {
    const z = 25 - (i * totalSpan) / 12;
    sceneryItems.push({ z, x: -8.6, kind: 'lamp', side: -1 });
    sceneryItems.push({ z, x: 9.8, kind: 'lamp', side: 1 });
  }
  for (let i = 0; i < 20; i++) {
    const z = 25 - (i * totalSpan) / 20;
    const isBaobab = i % 4 === 0;
    sceneryItems.push({
      z,
      x: -14.8 - (i % 3) * 4.5,
      kind: isBaobab ? 'baobab' : 'msasa',
      side: -1,
    });
    sceneryItems.push({
      z: z - 6,
      x: 15.6 + ((i + 1) % 3) * 4.5,
      kind: i % 4 === 2 ? 'baobab' : 'msasa',
      side: 1,
    });
  }
  for (let i = 0; i < 14; i++) {
    const z = 20 - (i * totalSpan) / 14;
    sceneryItems.push({ z, x: -46 - (i % 3) * 11, kind: 'kopje', side: -1 });
    sceneryItems.push({ z: z - 8, x: 48 + ((i + 1) % 3) * 11, kind: 'kopje', side: 1 });
  }
  // 220 scattered dry golden grass blade tufts along both highway shoulders
  for (let i = 0; i < 220; i++) {
    const z = 25 - (i * totalSpan) / 220;
    const side = i % 2 === 0 ? -1 : 1;
    const offset = ((i * 37) % 100) / 100;
    const x = side < 0 ? -7.6 - offset * 7.5 : 9.0 + offset * 7.5;
    sceneryItems.push({ z, x, kind: 'grass', side });
  }

  // Rough Bark Albedo + Bump Map
  const [bc, bctx] = makeCanvas(128, 256);
  const [bbc, bbctx] = makeCanvas(128, 256);
  bctx.fillStyle = '#4e3524';
  bctx.fillRect(0, 0, 128, 256);
  bbctx.fillStyle = '#808080';
  bbctx.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x += 6) {
    bctx.fillStyle = x % 12 === 0 ? '#3a2518' : '#634733';
    bctx.fillRect(x, 0, 3, 256);
    bbctx.fillStyle = x % 12 === 0 ? '#2b2b2b' : '#cfcfcf';
    bbctx.fillRect(x, 0, 3, 256);
  }
  for (let i = 0; i < 100; i++) {
    const x = (i * 43) % 120;
    const y = (i * 79) % 240;
    bctx.fillStyle = 'rgba(20, 12, 8, 0.38)';
    bctx.fillRect(x, y, 3, 18);
    bbctx.fillStyle = '#181818';
    bbctx.fillRect(x, y, 3, 18);
  }
  const barkTex = makeTex(bc, 1, 2, aniso, false);
  const barkBump = makeTex(bbc, 1, 2, aniso, true);
  disposables.push(barkTex, barkBump);

  // Granite Albedo with Mineral Veins & Lichen Patches + Rocky Bump Map
  const [kc, kctx] = makeCanvas(256, 256);
  const [kbc, kbctx] = makeCanvas(256, 256);
  kctx.fillStyle = '#746c63';
  kctx.fillRect(0, 0, 256, 256);
  kbctx.fillStyle = '#808080';
  kbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = (i * 71) % 256;
    const y = (i * 131) % 256;
    kctx.fillStyle = i % 3 === 0 ? 'rgba(130, 122, 112, 0.32)' : 'rgba(54, 48, 42, 0.32)';
    kctx.fillRect(x, y, 4, 4);
    kbctx.fillStyle = i % 2 === 0 ? 'rgba(225,225,225,0.45)' : 'rgba(35,35,35,0.45)';
    kbctx.fillRect(x, y, 4, 4);
  }
  // Natural Zimbabwean crustose lichen patches (pale sage & rust-ochre)
  for (let i = 0; i < 24; i++) {
    const lx = (i * 89 + 20) % 230;
    const ly = (i * 147 + 20) % 230;
    const r = 8 + (i % 9);
    kctx.fillStyle = i % 2 === 0 ? 'rgba(138, 140, 92, 0.42)' : 'rgba(164, 108, 62, 0.36)';
    kctx.beginPath();
    kctx.arc(lx, ly, r, 0, Math.PI * 2);
    kctx.fill();
  }
  const graniteTex = makeTex(kc, 2, 2, aniso, false);
  const graniteBump = makeTex(kbc, 2, 2, aniso, true);
  disposables.push(graniteTex, graniteBump);

  // Fine-Leaved Olive/Sage Msasa Canopy Alpha-Cutout Texture (zero solid blobs!)
  const [fc, fctx] = makeCanvas(256, 256);
  fctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const dist = Math.sqrt((i + 1) / 280) * 108;
    const cx = 128 + Math.cos(angle) * dist;
    const cy = 128 + Math.sin(angle) * dist;
    fctx.save();
    fctx.translate(cx, cy);
    fctx.rotate(angle + (i % 5) * 0.4);
    fctx.fillStyle =
      i % 4 === 0 ? '#5c6c3b' : i % 3 === 0 ? '#4d5d32' : i % 2 === 0 ? '#697242' : '#7b6838';
    fctx.beginPath();
    fctx.ellipse(0, 0, 12 + (i % 6), 5 + (i % 3), 0, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
  }
  const foliageTex = makeTex(fc, 1, 1, aniso, false);
  disposables.push(foliageTex);

  const studGeo = geo(new THREE.BoxGeometry(0.16, 0.04, 0.2));
  const poleGeo = geo(new THREE.CylinderGeometry(0.1, 0.15, 5.6, 8));
  const bulbGeo = geo(new THREE.BoxGeometry(1.0, 0.18, 0.4));
  const msasaTrunkGeo = geo(new THREE.CylinderGeometry(0.19, 0.42, 3.6, 8));
  const msasaBranchGeo = geo(new THREE.CylinderGeometry(0.08, 0.15, 2.35, 6));
  const leafClusterGeo = geo(new THREE.PlaneGeometry(3.4, 2.6));
  const baobabTrunkGeo = geo(new THREE.CylinderGeometry(0.85, 1.5, 5.2, 12));
  const kopjeBaseGeo = geo(createDisplacedGraniteGeo(1, 3.1));
  const kopjeCapGeo = geo(createDisplacedGraniteGeo(0.68, 7.7));

  // Crossed tapered grass blade cluster geometry
  const bladeA = new THREE.ConeGeometry(0.18, 0.68, 3);
  bladeA.translate(0, 0.34, 0);
  const grassGeo = geo(bladeA);

  const studMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b46a,
      emissive: 0xb58632,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.75,
    })
  );
  const poleMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.65, roughness: 0.52 })
  );
  const bulbMat = mat(new THREE.MeshBasicMaterial({ color: 0xffe4a3 }));
  const msasaTrunkMat = mat(
    new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkBump,
      bumpScale: 0.09,
      roughness: 0.94,
    })
  );
  const baobabTrunkMat = mat(
    new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkBump,
      bumpScale: 0.09,
      color: 0xb59e8d,
      roughness: 0.95,
    })
  );
  const foliageMat = mat(
    new THREE.MeshStandardMaterial({
      map: foliageTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const kopjeMat = mat(
    new THREE.MeshStandardMaterial({
      map: graniteTex,
      bumpMap: graniteBump,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.03,
    })
  );
  const grassMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 })
  );

  // Subtle falling rain streaks for wet-weather mode
  const rainItems: { x: number; y: number; z: number; speed: number }[] = [];
  for (let i = 0; i < 240; i++) {
    rainItems.push({
      x: ((i * 53) % 44) - 22,
      y: ((i * 29) % 18) + 0.5,
      z: ((i * 97) % 65) - 52,
      speed: 24 + (i % 7) * 2.5,
    });
  }
  const rainGeo = geo(new THREE.BoxGeometry(0.03, 0.75, 0.03));
  const rainMat = mat(
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.42, depthWrite: false })
  );
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, rainItems.length);
  rainInst.visible = false;
  rainInst.frustumCulled = false;
  root.add(rainInst);

  const studs = sceneryItems.filter((s) => s.kind === 'stud');
  const lamps = sceneryItems.filter((s) => s.kind === 'lamp');
  const msasas = sceneryItems.filter((s) => s.kind === 'msasa');
  const baobabs = sceneryItems.filter((s) => s.kind === 'baobab');
  const kopjes = sceneryItems.filter((s) => s.kind === 'kopje');
  const grasses = sceneryItems.filter((s) => s.kind === 'grass');

  const studInst = new THREE.InstancedMesh(studGeo, studMat, studs.length);
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lamps.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lamps.length);
  const msasaTrunkInst = new THREE.InstancedMesh(msasaTrunkGeo, msasaTrunkMat, msasas.length);
  const msasaBranchInst = new THREE.InstancedMesh(msasaBranchGeo, msasaTrunkMat, msasas.length * 3);
  const msasaLeafInst = new THREE.InstancedMesh(leafClusterGeo, foliageMat, msasas.length * 5);
  const baobabTrunkInst = new THREE.InstancedMesh(baobabTrunkGeo, baobabTrunkMat, baobabs.length);
  const baobabLeafInst = new THREE.InstancedMesh(leafClusterGeo, foliageMat, baobabs.length * 6);
  const kopjeBaseInst = new THREE.InstancedMesh(kopjeBaseGeo, kopjeMat, kopjes.length);
  const kopjeCapInst = new THREE.InstancedMesh(kopjeCapGeo, kopjeMat, kopjes.length);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grasses.length);

  for (const inst of [
    poleInst,
    msasaTrunkInst,
    msasaBranchInst,
    msasaLeafInst,
    baobabTrunkInst,
    baobabLeafInst,
    kopjeBaseInst,
    kopjeCapInst,
  ]) {
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
  }
  grassInst.receiveShadow = true;
  grassInst.frustumCulled = false;
  studInst.frustumCulled = false;
  bulbInst.frustumCulled = false;

  const tmpColor = new THREE.Color();
  const oliveFoliagePalette = [0x586b3a, 0x677542, 0x4e5f34, 0x776e3c, 0x5f6b3e];
  for (let i = 0; i < msasas.length * 5; i++) {
    tmpColor.setHex(oliveFoliagePalette[i % oliveFoliagePalette.length]);
    msasaLeafInst.setColorAt(i, tmpColor);
  }
  if (msasaLeafInst.instanceColor) msasaLeafInst.instanceColor.needsUpdate = true;

  for (let i = 0; i < baobabs.length * 6; i++) {
    tmpColor.setHex(oliveFoliagePalette[(i + 2) % oliveFoliagePalette.length]);
    baobabLeafInst.setColorAt(i, tmpColor);
  }
  if (baobabLeafInst.instanceColor) baobabLeafInst.instanceColor.needsUpdate = true;

  kopjes.forEach((_, i) => {
    const rockTones = [0x787066, 0x6b6258, 0x857c70, 0x5f574e];
    tmpColor.setHex(rockTones[i % rockTones.length]);
    kopjeBaseInst.setColorAt(i, tmpColor);
    tmpColor.setHex(rockTones[(i + 1) % rockTones.length]);
    kopjeCapInst.setColorAt(i, tmpColor);
  });
  if (kopjeBaseInst.instanceColor) kopjeBaseInst.instanceColor.needsUpdate = true;
  if (kopjeCapInst.instanceColor) kopjeCapInst.instanceColor.needsUpdate = true;

  grasses.forEach((_, i) => {
    const grassTones = [0x9e8446, 0x87723c, 0xaa8d4b, 0x6e6a3a];
    tmpColor.setHex(grassTones[i % grassTones.length]);
    grassInst.setColorAt(i, tmpColor);
  });
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;

  root.add(
    studInst,
    poleInst,
    bulbInst,
    msasaTrunkInst,
    msasaBranchInst,
    msasaLeafInst,
    baobabTrunkInst,
    baobabLeafInst,
    kopjeBaseInst,
    kopjeCapInst,
    grassInst
  );

  let isRainingState = false;
  const dummy = new THREE.Object3D();
  const syncInstances = (windTime = 0) => {
    const sway = Math.sin(windTime * 1.65) * 0.045;

    studs.forEach((st, i) => {
      dummy.position.set(st.x, 0.03, st.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      studInst.setMatrixAt(i, dummy.matrix);
    });
    studInst.instanceMatrix.needsUpdate = true;

    lamps.forEach((l, i) => {
      dummy.position.set(l.x, 2.8, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x - l.side * 0.55, 5.55, l.z);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(i, dummy.matrix);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;

    msasas.forEach((t, i) => {
      const s = 0.85 + (i % 4) * 0.14;
      dummy.position.set(t.x, 1.8 * s, t.z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      msasaTrunkInst.setMatrixAt(i, dummy.matrix);

      // 3 angled woody secondary branches splitting out into the flat-topped msasa canopy
      for (let b = 0; b < 3; b++) {
        const bAngle = i * 0.7 + (b * Math.PI * 2) / 3;
        dummy.position.set(
          t.x + Math.cos(bAngle) * 0.62 * s,
          3.55 * s,
          t.z + Math.sin(bAngle) * 0.62 * s
        );
        dummy.rotation.set(Math.sin(bAngle) * 0.62, bAngle, -Math.cos(bAngle) * 0.62);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        msasaBranchInst.setMatrixAt(i * 3 + b, dummy.matrix);
      }

      // 5 intersecting fine-leaved canopy sprays with gentle Masvingo breeze sway
      const leafOffsets: [number, number, number, number, number][] = [
        [0, 4.35, 0, 1.55, 0.0],
        [-1.15, 4.15, 0.55, 1.25, 0.6],
        [1.15, 4.2, -0.55, 1.25, 1.3],
        [0.45, 4.55, 0.95, 1.15, 2.1],
        [-0.45, 4.45, -0.95, 1.15, 2.8],
      ];
      leafOffsets.forEach(([ox, oy, oz, sc, ry], lIdx) => {
        const localSway = Math.sin(windTime * 1.8 + i + lIdx) * 0.045;
        dummy.position.set(t.x + ox * s, oy * s, t.z + oz * s);
        dummy.rotation.set(Math.PI * 0.42 + localSway, ry + i * 0.4, localSway);
        dummy.scale.set(s * sc, s * sc, s * sc);
        dummy.updateMatrix();
        msasaLeafInst.setMatrixAt(i * 5 + lIdx, dummy.matrix);
      });
    });
    msasaTrunkInst.instanceMatrix.needsUpdate = true;
    msasaBranchInst.instanceMatrix.needsUpdate = true;
    msasaLeafInst.instanceMatrix.needsUpdate = true;

    baobabs.forEach((b, i) => {
      const s = 0.9 + (i % 3) * 0.18;
      dummy.position.set(b.x, 2.6 * s, b.z);
      dummy.rotation.set(0, i * 1.2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      baobabTrunkInst.setMatrixAt(i, dummy.matrix);

      for (let l = 0; l < 6; l++) {
        const a = (l / 6) * Math.PI * 2 + i;
        const r = l === 0 ? 0.2 : 1.55 * s;
        const localSway = Math.sin(windTime * 1.5 + i + l) * 0.04;
        dummy.position.set(
          b.x + Math.cos(a) * r,
          (5.8 + (l % 2) * 0.55) * s,
          b.z + Math.sin(a) * r
        );
        dummy.rotation.set(Math.PI * 0.36 + localSway, a, localSway);
        dummy.scale.set(s * 1.35, s * 1.35, s * 1.35);
        dummy.updateMatrix();
        baobabLeafInst.setMatrixAt(i * 6 + l, dummy.matrix);
      }
    });
    baobabTrunkInst.instanceMatrix.needsUpdate = true;
    baobabLeafInst.instanceMatrix.needsUpdate = true;

    kopjes.forEach((k, i) => {
      const s = 6.2 + (i % 3) * 3.4;
      dummy.position.set(k.x, s * 0.38, k.z);
      dummy.rotation.set(0.12, i * 0.9, 0.06);
      dummy.scale.set(s * 1.32, s * 0.88, s * 1.18);
      dummy.updateMatrix();
      kopjeBaseInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(k.x + (i % 2 === 0 ? 1.1 : -1.1), s * 1.06, k.z - 0.4);
      dummy.rotation.set(-0.18, i * 1.4 + 0.5, i % 2 === 0 ? 0.22 : -0.19);
      dummy.scale.set(s * 0.92, s * 0.68, s * 0.86);
      dummy.updateMatrix();
      kopjeCapInst.setMatrixAt(i, dummy.matrix);
    });
    kopjeBaseInst.instanceMatrix.needsUpdate = true;
    kopjeCapInst.instanceMatrix.needsUpdate = true;

    grasses.forEach((g, i) => {
      const s = 0.75 + (i % 4) * 0.22;
      dummy.position.set(g.x, 0.0, g.z);
      dummy.rotation.set(sway + Math.sin(windTime * 2.4 + i) * 0.06, i * 1.1, sway * 0.6);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
    });
    grassInst.instanceMatrix.needsUpdate = true;
  };
  syncInstances(0);

  let prevElapsed = 0;

  return {
    root,
    roadTexture,
    setWeather: (isRaining: boolean) => {
      isRainingState = isRaining;
      rainInst.visible = isRaining;
      // Wet glossy tarmac reflection during storm rain vs sun-baked dry matte road
      roadMat.roughness = isRaining ? 0.26 : 0.86;
      roadMat.metalness = isRaining ? 0.22 : 0.08;
    },
    updateScroll: (distanceDelta: number, totalElapsed: number) => {
      const dt = Math.min(0.05, Math.max(0, totalElapsed - prevElapsed));
      prevElapsed = totalElapsed;

      roadTexture.offset.y += (distanceDelta * 18) / 260;
      roadBump.offset.y = roadTexture.offset.y;
      roadRoughness.offset.y = roadTexture.offset.y;
      savannaTex.offset.y += (distanceDelta * 28) / 290;
      savannaBump.offset.y = savannaTex.offset.y;
      shoulderTex.offset.y += (distanceDelta * 26) / 260;
      shoulderBump.offset.y = shoulderTex.offset.y;

      // Cruise the Commuter Kombi smoothly ahead/passing along the right passing shoulder
      const kombiRelativeSpeed = 12; // moves slower than player truck so you overtake it naturally
      kombiZ += distanceDelta - kombiRelativeSpeed * dt;
      if (kombiZ > 28) kombiZ = -195;
      if (kombiZ < -205) kombiZ = 24;
      kombi.root.position.z = kombiZ;
      for (const kw of kombi.wheels) {
        kw.rotation.x -= (kombiRelativeSpeed * dt) / 0.39;
      }

      for (const lm of landmarks) {
        if (distanceDelta > 0) {
          lm.z += distanceDelta;
          if (lm.z > 34) {
            lm.z -= landmarkSpan;
          }
          lm.rig.root.position.z = lm.z;
        }
        lm.rig.update(totalElapsed);
      }

      if (distanceDelta > 0) {
        for (const item of sceneryItems) {
          item.z += distanceDelta;
          if (item.z > 28) {
            item.z -= totalSpan;
          }
        }
      }
      syncInstances(totalElapsed);

      if (isRainingState) {
        for (let i = 0; i < rainItems.length; i++) {
          const r = rainItems[i];
          r.y -= r.speed * dt;
          r.z += distanceDelta * 0.45;
          if (r.y < 0.2) r.y = 18;
          if (r.z > 14) r.z = -52;
          dummy.position.set(r.x, r.y, r.z);
          dummy.rotation.set(0.18, 0, 0.08);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          rainInst.setMatrixAt(i, dummy.matrix);
        }
        rainInst.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      kombi.dispose();
      landmarks.forEach((lm) => lm.rig.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
