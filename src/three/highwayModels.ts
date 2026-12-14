import * as THREE from 'three';
import { getTrackAvatar } from '../data/territories';
import { AvatarGender, RigUpgrades, TrackId } from '../types/game';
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
  updateScroll: (distanceDelta: number, totalElapsed: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function makeTex(canvas: HTMLCanvasElement, repX = 1, repY = 1, aniso = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = aniso;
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

  // PBR Materials: Metallic Clearcoat Paint, Chrome, Dark Polymer, Tinted Semi-Reflective Glass
  const paintMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(avatar.outfitColor),
      roughness: 0.22,
      metalness: 0.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    })
  );
  const isMatteTrim = track === 'hustler';
  const isChromeTrim = track === 'educator';
  const trimMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(avatar.trimColor),
      roughness: isMatteTrim ? 0.78 : isChromeTrim ? 0.16 : 0.24,
      metalness: isMatteTrim ? 0.14 : isChromeTrim ? 0.92 : 0.44,
      clearcoat: isMatteTrim ? 0.08 : 0.92,
      clearcoatRoughness: isMatteTrim ? 0.55 : 0.12,
    })
  );
  const chromeMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.14,
      metalness: 0.95,
    })
  );
  const steelMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x1a202c,
      roughness: 0.62,
      metalness: 0.68,
    })
  );
  const polymerMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.76,
      metalness: 0.12,
    })
  );
  const glassMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1524,
      transparent: true,
      opacity: 0.72,
      metalness: 0.8,
      roughness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const tireMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x0c0f15, roughness: 0.92, metalness: 0.05 })
  );
  const caliperMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.55 })
  );
  const headlightMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 2.8,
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

    const head = new THREE.Mesh(geo(new THREE.SphereGeometry(0.145, 12, 12)), driverSkinMat);
    head.position.set(0, 0.54, 0.04);
    g.add(seat, torso, collar, head);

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

  // Volumetric headlight cones projecting onto asphalt ahead
  const beamMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    })
  );
  const beamGeo = geo(new THREE.ConeGeometry(2.5, 12.5, 16, 1, true));
  beamGeo.rotateX(Math.PI / 2);
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.position.set(-0.76, 0.42, -8.6);
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.position.set(0.76, 0.42, -8.6);
  chassisGroup.add(beamL, beamR);

  // Vertical LED Taillight Bars (+Z)
  const tlGeo = geo(new THREE.BoxGeometry(0.18, 0.42, 0.08));
  const tlL = new THREE.Mesh(tlGeo, brakeMat);
  tlL.position.set(-0.88, 0.88, 2.45);
  const tlR = new THREE.Mesh(tlGeo, brakeMat);
  tlR.position.set(0.88, 0.88, 2.45);
  chassisGroup.add(tlL, tlR);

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

  // Pooled Exhaust Smoke Puffs (Zero-GC, subtle drift behind twin pipes)
  const smokeGeo = geo(new THREE.DodecahedronGeometry(0.16, 0));
  const smokeMat = mat(
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.32,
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

      // Update exhaust smoke puffs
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
          const driftBack = 2.6 + t * (nitroOn ? 4.4 : 2.3) + (activeSpeed * 0.02 * t);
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

  // 1. Procedural 3-Lane Zaka Highway Asphalt Texture
  const [rc, rctx] = makeCanvas(512, 512);
  rctx.fillStyle = '#242933';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 89) % 512;
    const y = (i * 157) % 512;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    rctx.fillRect(x, y, 3, 4);
  }
  // White shoulder edges
  rctx.fillStyle = '#E2E8F0';
  rctx.fillRect(14, 0, 10, 512);
  rctx.fillRect(488, 0, 10, 512);
  // Amber dashed 3-lane dividers (1/3 and 2/3 across tarmac)
  rctx.fillStyle = '#F59E0B';
  for (let y = 16; y < 512; y += 128) {
    rctx.fillRect(172, y, 9, 68);
    rctx.fillRect(331, y, 9, 68);
  }
  const roadTexture = makeTex(rc, 1, 18, aniso);
  disposables.push(roadTexture);

  // Road mesh (-220 to +40 along Z)
  const roadMat = mat(
    new THREE.MeshStandardMaterial({
      map: roadTexture,
      roughness: 0.85,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const road = new THREE.Mesh(geo(new THREE.PlaneGeometry(14.0, 260)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, -90);
  road.receiveShadow = true;
  root.add(road);

  // Red-ochre Masvingo Savanna & Farm Terrain Texture extending wide to horizon
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#5c3420';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 139) % 256;
    gctx.fillStyle =
      i % 5 === 0 ? 'rgba(94, 128, 56, 0.28)' : i % 2 === 0 ? 'rgba(155, 86, 48, 0.22)' : 'rgba(42, 22, 12, 0.22)';
    gctx.fillRect(gx, gy, 5, 5);
  }
  const savannaTex = makeTex(gc, 24, 28, aniso);
  disposables.push(savannaTex);

  const savannaMat = mat(
    new THREE.MeshStandardMaterial({ map: savannaTex, roughness: 0.95, metalness: 0.02 })
  );
  const ground = new THREE.Mesh(geo(new THREE.PlaneGeometry(260, 290)), savannaMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -90);
  ground.receiveShadow = true;
  root.add(ground);

  // Red-earth farm road shoulders meeting the tar highway
  const shoulderMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x8b4a2b,
      roughness: 0.92,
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
  shR.position.set(9.2, 0.012, -90);
  shR.receiveShadow = true;
  root.add(shL, shR);

  // 2. Pooled Living Zaka Landmarks (Thatched Rondavels, Solar Homesteads, Maize Plots, Jerera Market, Danda School)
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
    rig.root.position.set(side * 20.5, 0, z);
    root.add(rig.root);
    return { rig, z };
  });

  // 3. Scrolling Roadside Props (Solar Streetlamps, Msasa & Baobab Trees, Balancing Granite Kopjes)
  const sceneryItems: {
    z: number;
    x: number;
    kind: 'lamp' | 'msasa' | 'baobab' | 'kopje';
    side: number;
  }[] = [];
  const totalSpan = 240;
  for (let i = 0; i < 12; i++) {
    const z = 25 - (i * totalSpan) / 12;
    sceneryItems.push({ z, x: -8.6, kind: 'lamp', side: -1 });
    sceneryItems.push({ z, x: 8.6, kind: 'lamp', side: 1 });
  }
  for (let i = 0; i < 20; i++) {
    const z = 25 - (i * totalSpan) / 20;
    const isBaobab = i % 4 === 0;
    sceneryItems.push({
      z,
      x: -14.5 - (i % 3) * 4.5,
      kind: isBaobab ? 'baobab' : 'msasa',
      side: -1,
    });
    sceneryItems.push({
      z: z - 6,
      x: 14.5 + ((i + 1) % 3) * 4.5,
      kind: i % 4 === 2 ? 'baobab' : 'msasa',
      side: 1,
    });
  }
  for (let i = 0; i < 14; i++) {
    const z = 20 - (i * totalSpan) / 14;
    sceneryItems.push({ z, x: -46 - (i % 3) * 11, kind: 'kopje', side: -1 });
    sceneryItems.push({ z: z - 8, x: 46 + ((i + 1) % 3) * 11, kind: 'kopje', side: 1 });
  }

  const poleGeo = geo(new THREE.CylinderGeometry(0.11, 0.16, 5.6, 8));
  const bulbGeo = geo(new THREE.BoxGeometry(1.1, 0.22, 0.45));
  const msasaTrunkGeo = geo(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 7));
  const msasaCanopyGeo = geo(new THREE.CylinderGeometry(3.3, 1.6, 1.25, 9));
  const baobabTrunkGeo = geo(new THREE.CylinderGeometry(0.95, 1.45, 5.2, 10));
  const baobabCanopyGeo = geo(new THREE.DodecahedronGeometry(2.6, 1));
  const kopjeGeo = geo(new THREE.DodecahedronGeometry(1, 1));

  const poleMat = mat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.45 }));
  const bulbMat = mat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const msasaTrunkMat = mat(new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.92 }));
  const msasaCanopyMat = mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }));
  const baobabTrunkMat = mat(new THREE.MeshStandardMaterial({ color: 0x7c5e4b, roughness: 0.94 }));
  const baobabCanopyMat = mat(new THREE.MeshStandardMaterial({ color: 0x3f6b29, roughness: 0.88 }));
  const kopjeMat = mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));

  const lamps = sceneryItems.filter((s) => s.kind === 'lamp');
  const msasas = sceneryItems.filter((s) => s.kind === 'msasa');
  const baobabs = sceneryItems.filter((s) => s.kind === 'baobab');
  const kopjes = sceneryItems.filter((s) => s.kind === 'kopje');

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lamps.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lamps.length);
  const msasaTrunkInst = new THREE.InstancedMesh(msasaTrunkGeo, msasaTrunkMat, msasas.length);
  const msasaCanopyInst = new THREE.InstancedMesh(msasaCanopyGeo, msasaCanopyMat, msasas.length);
  const baobabTrunkInst = new THREE.InstancedMesh(baobabTrunkGeo, baobabTrunkMat, baobabs.length);
  const baobabCanopyInst = new THREE.InstancedMesh(baobabCanopyGeo, baobabCanopyMat, baobabs.length);
  const kopjeInst = new THREE.InstancedMesh(kopjeGeo, kopjeMat, kopjes.length);

  // Subtle natural color variation across Msasa foliage (emerald to golden-hour copper) & granite kopjes
  const tmpColor = new THREE.Color();
  msasas.forEach((_, i) => {
    const palette = [0x2e6426, 0x3b762d, 0x627327, 0x855f23];
    tmpColor.setHex(palette[i % palette.length]);
    msasaCanopyInst.setColorAt(i, tmpColor);
  });
  if (msasaCanopyInst.instanceColor) msasaCanopyInst.instanceColor.needsUpdate = true;

  kopjes.forEach((_, i) => {
    const rockTones = [0x6b6159, 0x5c534c, 0x786c61, 0x524943];
    tmpColor.setHex(rockTones[i % rockTones.length]);
    kopjeInst.setColorAt(i, tmpColor);
  });
  if (kopjeInst.instanceColor) kopjeInst.instanceColor.needsUpdate = true;

  poleInst.frustumCulled = false;
  bulbInst.frustumCulled = false;
  msasaTrunkInst.frustumCulled = false;
  msasaCanopyInst.frustumCulled = false;
  baobabTrunkInst.frustumCulled = false;
  baobabCanopyInst.frustumCulled = false;
  kopjeInst.frustumCulled = false;

  root.add(
    poleInst,
    bulbInst,
    msasaTrunkInst,
    msasaCanopyInst,
    baobabTrunkInst,
    baobabCanopyInst,
    kopjeInst
  );

  const dummy = new THREE.Object3D();
  const syncInstances = () => {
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

      dummy.position.set(t.x, 3.85 * s, t.z);
      dummy.scale.set(s * 1.15, s, s * 1.15);
      dummy.updateMatrix();
      msasaCanopyInst.setMatrixAt(i, dummy.matrix);
    });
    msasaTrunkInst.instanceMatrix.needsUpdate = true;
    msasaCanopyInst.instanceMatrix.needsUpdate = true;

    baobabs.forEach((b, i) => {
      const s = 0.9 + (i % 3) * 0.18;
      dummy.position.set(b.x, 2.6 * s, b.z);
      dummy.rotation.set(0, i * 1.2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      baobabTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, 5.8 * s, b.z);
      dummy.scale.set(s * 1.45, s * 0.72, s * 1.45);
      dummy.updateMatrix();
      baobabCanopyInst.setMatrixAt(i, dummy.matrix);
    });
    baobabTrunkInst.instanceMatrix.needsUpdate = true;
    baobabCanopyInst.instanceMatrix.needsUpdate = true;

    kopjes.forEach((k, i) => {
      const s = 6.5 + (i % 3) * 3.8;
      dummy.position.set(k.x, s * 0.36, k.z);
      dummy.rotation.set(0.12, i * 0.9, 0.06);
      dummy.scale.set(s * 1.3, s * 0.85, s * 1.15);
      dummy.updateMatrix();
      kopjeInst.setMatrixAt(i, dummy.matrix);
    });
    kopjeInst.instanceMatrix.needsUpdate = true;
  };
  syncInstances();

  return {
    root,
    roadTexture,
    updateScroll: (distanceDelta: number, totalElapsed: number) => {
      // Scroll tarmac markings cleanly toward +Z (toward chase camera)
      roadTexture.offset.y += (distanceDelta * 18) / 260;

      // Animate & scroll roadside Zaka District landmarks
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
        syncInstances();
      }
    },
    dispose: () => {
      landmarks.forEach((lm) => lm.rig.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
