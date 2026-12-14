import * as THREE from 'three';
import { getTrackAvatar } from '../data/territories';
import { AvatarGender, TrackId } from '../types/game';

export interface AnimatedCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  updateAnimation: (elapsed: number, mode: 'idle' | 'walk' | 'cheer', phaseOffset?: number) => void;
  dispose: () => void;
}

export type LandmarkKind = 'homestead' | 'maize_plot' | 'jerera_market' | 'danda_school';

export interface DistrictLandmarkRig {
  kind: LandmarkKind;
  root: THREE.Group;
  character: AnimatedCharacterRig;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  textHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = textHex;
  ctx.font = '800 44px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 64);
  ctx.fillStyle = borderHex;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 118);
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

/**
 * Composite 10-part articulated 3D character rig matching all 5 Zaka tracks
 * (Anesu/Tadiwa Grade 7, Chipo, Rumbi, Sir Ncube, Baba Farai) with smooth arm/leg walk & cheer cycles.
 */
export function createAnimatedCharacterRig(
  track: TrackId,
  scale = 1.0,
  primaryGender: AvatarGender = 'female'
): AnimatedCharacterRig {
  const avatar = getTrackAvatar(track, primaryGender);
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const disposables: { dispose: () => void }[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const mat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  const skinMat = mat(new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72 }));
  const outfitMat = mat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(avatar.outfitColor),
      roughness: 0.64,
      metalness: 0.08,
    })
  );
  const accentMat = mat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(avatar.badgeHex),
      roughness: 0.45,
      metalness: 0.25,
    })
  );
  const trouserMat = mat(
    new THREE.MeshStandardMaterial({
      color:
        track === 'primary'
          ? 0x1e3a8a
          : track === 'olevel'
          ? 0x1e293b
          : track === 'hustler'
          ? 0x18181b
          : 0x273449,
      roughness: 0.78,
    })
  );
  const headwearMat = mat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(avatar.headwearColor), roughness: 0.65 })
  );
  const shoeMat = mat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const chromeMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 })
  );

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    geo(new THREE.CircleGeometry(0.45, 16)),
    mat(
      new THREE.MeshBasicMaterial({
        color: 0x090705,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Legs (pivot at hip y = 0.82)
  const buildLeg = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.82, 0);
    const legMesh = new THREE.Mesh(geo(new THREE.BoxGeometry(0.18, 0.72, 0.2)), trouserMat);
    legMesh.position.y = -0.36;
    const shoe = new THREE.Mesh(geo(new THREE.BoxGeometry(0.19, 0.12, 0.3)), shoeMat);
    shoe.position.set(0, -0.76, 0.04);
    pivot.add(legMesh, shoe);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLeg = buildLeg(-0.14);
  const rightLeg = buildLeg(0.14);

  // Torso (female tapered vs male broader)
  const isFemale = avatar.gender === 'female';
  const torso = new THREE.Mesh(
    geo(new THREE.BoxGeometry(isFemale ? 0.44 : 0.54, 0.62, 0.26)),
    outfitMat
  );
  torso.position.set(0, 1.14, 0);
  bodyGroup.add(torso);

  // Belt / Collar / Backpack / Tie Accent
  const collar = new THREE.Mesh(
    geo(new THREE.BoxGeometry(isFemale ? 0.24 : 0.28, 0.1, 0.28)),
    accentMat
  );
  collar.position.set(0, 1.42, 0);
  bodyGroup.add(collar);

  if (track === 'primary') {
    const backpack = new THREE.Mesh(
      geo(new THREE.BoxGeometry(0.34, 0.4, 0.16)),
      mat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }))
    );
    backpack.position.set(0, 1.15, -0.18);
    const schoolTie = new THREE.Mesh(geo(new THREE.BoxGeometry(0.08, 0.3, 0.04)), headwearMat);
    schoolTie.position.set(0, 1.18, 0.14);
    bodyGroup.add(backpack, schoolTie);
    if (isFemale) {
      const pleatedSkirt = new THREE.Mesh(
        geo(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 10)),
        trouserMat
      );
      pleatedSkirt.position.set(0, 0.78, 0);
      bodyGroup.add(pleatedSkirt);
    }
  } else if (track === 'olevel') {
    const backpack = new THREE.Mesh(geo(new THREE.BoxGeometry(0.36, 0.44, 0.16)), accentMat);
    backpack.position.set(0, 1.16, -0.18);
    bodyGroup.add(backpack);
  } else if (track === 'educator') {
    const tie = new THREE.Mesh(geo(new THREE.BoxGeometry(0.08, 0.34, 0.04)), accentMat);
    tie.position.set(0, 1.18, 0.14);
    bodyGroup.add(tie);
  }

  // Arms (pivot at shoulder y = 1.40)
  const buildArm = (xOff: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.4, 0);
    const sleeve = new THREE.Mesh(geo(new THREE.BoxGeometry(0.15, 0.34, 0.16)), outfitMat);
    sleeve.position.y = -0.17;
    const forearm = new THREE.Mesh(geo(new THREE.BoxGeometry(0.12, 0.28, 0.13)), skinMat);
    forearm.position.y = -0.45;
    pivot.add(sleeve, forearm);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArm = buildArm(isFemale ? -0.3 : -0.35);
  const rightArm = buildArm(isFemale ? 0.3 : 0.35);

  // Head + Track-Specific Hair / Headwear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  const head = new THREE.Mesh(geo(new THREE.SphereGeometry(0.19, 14, 14)), skinMat);
  headGroup.add(head);

  if (track === 'primary') {
    const darkHairMat = mat(new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 0.88 }));
    if (isFemale) {
      // Tadiwa (Girl): Braided crown + twin sky-blue hair ribbons
      const hairCap = new THREE.Mesh(
        geo(new THREE.SphereGeometry(0.198, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        darkHairMat
      );
      hairCap.position.y = 0.02;
      const ribbonGeo = geo(new THREE.BoxGeometry(0.1, 0.09, 0.08));
      const ribL = new THREE.Mesh(ribbonGeo, outfitMat);
      ribL.position.set(-0.18, 0.12, 0);
      const ribR = new THREE.Mesh(ribbonGeo, outfitMat);
      ribR.position.set(0.18, 0.12, 0);
      headGroup.add(hairCap, ribL, ribR);
    } else {
      // Anesu (Boy): Crisp short tapered hair
      const hair = new THREE.Mesh(
        geo(new THREE.CylinderGeometry(0.185, 0.195, 0.09, 12)),
        darkHairMat
      );
      hair.position.y = 0.13;
      headGroup.add(hair);
    }
  } else if (track === 'olevel') {
    // Chipo: Twin braided hair puffs
    const hairCap = new THREE.Mesh(
      geo(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      headwearMat
    );
    hairCap.position.y = 0.02;
    const puffGeo = geo(new THREE.SphereGeometry(0.11, 10, 10));
    const pL = new THREE.Mesh(puffGeo, headwearMat);
    pL.position.set(-0.18, 0.11, -0.02);
    const pR = new THREE.Mesh(puffGeo, headwearMat);
    pR.position.set(0.18, 0.11, -0.02);
    headGroup.add(hairCap, pL, pR);
  } else if (track === 'hustler') {
    // Rumbi: Amber cap + rear ponytail
    const cap = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.19, 0.2, 0.12, 12)), headwearMat);
    cap.position.y = 0.13;
    const brim = new THREE.Mesh(geo(new THREE.BoxGeometry(0.28, 0.03, 0.18)), headwearMat);
    brim.position.set(0, 0.09, 0.15);
    const tail = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.05, 0.07, 0.25, 8)), shoeMat);
    tail.position.set(0, 0.0, -0.21);
    tail.rotation.x = 0.45;
    headGroup.add(cap, brim, tail);
  } else if (track === 'educator') {
    // Sir Ncube: Neat short hair + silver eyeglasses
    const hair = new THREE.Mesh(
      geo(new THREE.CylinderGeometry(0.185, 0.195, 0.1, 12)),
      headwearMat
    );
    hair.position.y = 0.13;
    const glasses = new THREE.Mesh(geo(new THREE.BoxGeometry(0.29, 0.055, 0.05)), chromeMat);
    glasses.position.set(0, 0.02, 0.17);
    headGroup.add(hair, glasses);
  } else {
    // Baba Farai: Wide-brim heritage fedora
    const brim = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 14)), headwearMat);
    brim.position.y = 0.12;
    const crown = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.16, 0.19, 0.15, 12)), headwearMat);
    crown.position.y = 0.2;
    const band = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.185, 0.19, 0.035, 12)), accentMat);
    band.position.y = 0.15;
    headGroup.add(brim, crown, band);
  }

  bodyGroup.add(headGroup);
  enableShadows(root, true, true);

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    updateAnimation: (elapsed: number, mode: 'idle' | 'walk' | 'cheer', phaseOffset = 0) => {
      const t = elapsed + phaseOffset;
      if (mode === 'walk') {
        const swing = Math.sin(t * 7.5);
        leftLeg.rotation.x = swing * 0.55;
        rightLeg.rotation.x = -swing * 0.55;
        leftArm.rotation.x = -swing * 0.48;
        rightArm.rotation.x = swing * 0.48;
        rightArm.rotation.z = 0;
        bodyGroup.position.y = Math.abs(Math.cos(t * 7.5)) * 0.05;
        headGroup.rotation.y = Math.sin(t * 1.8) * 0.12;
      } else if (mode === 'cheer') {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = -0.35;
        // Raised waving / cheering right arm
        rightArm.rotation.x = -2.45 + Math.sin(t * 9.5) * 0.32;
        rightArm.rotation.z = -0.25 + Math.cos(t * 9.5) * 0.15;
        bodyGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.08;
        headGroup.rotation.y = Math.sin(t * 3.0) * 0.18;
      } else {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = Math.sin(t * 2.2) * 0.08;
        rightArm.rotation.x = -Math.sin(t * 2.2) * 0.08;
        rightArm.rotation.z = -0.08;
        bodyGroup.position.y = Math.sin(t * 2.8) * 0.02;
        headGroup.rotation.y = Math.sin(t * 1.4) * 0.22;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Builds rich, multi-part Zaka District landmarks along the highway shoulders:
 * - 'homestead': Thatched rondavel + solar-powered homestead cottage + red-earth driveway
 * - 'maize_plot': Cultivated red-earth beds with lush green maize stalks + timber fence
 * - 'jerera_market': Jerera colorful market stalls with awnings, produce baskets & sign
 * - 'danda_school': Danda Secondary classroom block with verandah pillars & flagpole
 */
export function createDistrictLandmarkCluster(
  kind: LandmarkKind,
  side: -1 | 1
): DistrictLandmarkRig {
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

  // Shared red-earth farm feeder road connecting landmark toward tar shoulder
  const earthRoadMat = mat(
    new THREE.MeshStandardMaterial({
      color: 0x8f4c2c,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const earthFeeder = new THREE.Mesh(geo(new THREE.PlaneGeometry(14, 4.4)), earthRoadMat);
  earthFeeder.rotation.x = -Math.PI / 2;
  earthFeeder.position.set(-side * 5.2, 0.025, 0);
  earthFeeder.receiveShadow = true;
  root.add(earthFeeder);

  // Common materials
  const wallClayMat = mat(new THREE.MeshStandardMaterial({ color: 0xd9c2a3, roughness: 0.9 }));
  const wallBaseMat = mat(new THREE.MeshStandardMaterial({ color: 0x9c5534, roughness: 0.92 }));
  const thatchMat = mat(new THREE.MeshStandardMaterial({ color: 0xb68b4c, roughness: 0.95 }));
  const thatchTrimMat = mat(new THREE.MeshStandardMaterial({ color: 0x8d6731, roughness: 0.95 }));
  const timberMat = mat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.88 }));
  const roofSheetMat = mat(
    new THREE.MeshStandardMaterial({ color: 0x993827, roughness: 0.48, metalness: 0.35 })
  );
  const solarMat = mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.16,
      metalness: 0.85,
      clearcoat: 1.0,
    })
  );
  const chromeFrameMat = mat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 })
  );

  let characterTrack: TrackId = 'elder';

  if (kind === 'homestead') {
    characterTrack = 'elder';
    // 1. Traditional Thatched Rondavel (8-part)
    const rondavel = new THREE.Group();
    rondavel.position.set(side * 2.2, 0, -2.5);
    const plinth = new THREE.Mesh(geo(new THREE.CylinderGeometry(3.2, 3.35, 0.45, 18)), wallBaseMat);
    plinth.position.y = 0.225;
    const wall = new THREE.Mesh(geo(new THREE.CylinderGeometry(3.0, 3.05, 2.5, 18)), wallClayMat);
    wall.position.y = 1.45;
    const door = new THREE.Mesh(geo(new THREE.BoxGeometry(0.95, 1.85, 0.15)), timberMat);
    door.position.set(-side * 2.95, 1.15, 0);
    door.rotation.y = Math.PI / 2;
    const roofLower = new THREE.Mesh(geo(new THREE.ConeGeometry(3.85, 1.7, 18)), thatchTrimMat);
    roofLower.position.y = 3.2;
    const roofUpper = new THREE.Mesh(geo(new THREE.ConeGeometry(3.25, 1.55, 18)), thatchMat);
    roofUpper.position.y = 3.75;
    const roofCap = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.28, 0.48, 0.32, 12)), wallBaseMat);
    roofCap.position.y = 4.48;
    rondavel.add(plinth, wall, door, roofLower, roofUpper, roofCap);
    root.add(rondavel);

    // 2. Solar-Powered Homestead House alongside Rondavel
    const house = new THREE.Group();
    house.position.set(side * 3.8, 0, 3.4);
    const body = new THREE.Mesh(geo(new THREE.BoxGeometry(5.6, 2.7, 4.4)), wallClayMat);
    body.position.y = 1.35;
    const houseRoof = new THREE.Mesh(geo(new THREE.BoxGeometry(6.2, 0.22, 5.0)), roofSheetMat);
    houseRoof.position.y = 2.82;
    houseRoof.rotation.z = -side * 0.14;
    // Tilted Solar Panels on roof
    const solarFrame = new THREE.Mesh(geo(new THREE.BoxGeometry(2.6, 0.08, 2.0)), chromeFrameMat);
    solarFrame.position.set(-side * 0.4, 3.05, 0);
    solarFrame.rotation.z = -side * 0.24;
    const solarCells = new THREE.Mesh(geo(new THREE.BoxGeometry(2.44, 0.09, 1.84)), solarMat);
    solarCells.position.copy(solarFrame.position);
    solarCells.position.y += 0.03;
    solarCells.rotation.copy(solarFrame.rotation);
    // Blue JoJo water tank on stand
    const tankStand = new THREE.Mesh(geo(new THREE.BoxGeometry(1.4, 1.2, 1.4)), timberMat);
    tankStand.position.set(-side * 3.6, 0.6, 1.4);
    const waterTank = new THREE.Mesh(
      geo(new THREE.CylinderGeometry(0.68, 0.68, 1.65, 14)),
      mat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }))
    );
    waterTank.position.set(-side * 3.6, 2.0, 1.4);
    house.add(body, houseRoof, solarFrame, solarCells, tankStand, waterTank);
    root.add(house);
  } else if (kind === 'maize_plot') {
    characterTrack = 'hustler';
    // Cultivated soil bed + rows of green maize stalks + golden tassels + wooden fence
    const soilBedMat = mat(new THREE.MeshStandardMaterial({ color: 0x4e2d1a, roughness: 0.96 }));
    const stalkMat = mat(new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.8 }));
    const leafMat = mat(new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.78 }));
    const tasselMat = mat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.7 }));

    const plotBase = new THREE.Mesh(geo(new THREE.BoxGeometry(9.5, 0.16, 10.5)), soilBedMat);
    plotBase.position.set(side * 2.5, 0.08, 0);
    root.add(plotBase);

    const stalkGeo = geo(new THREE.CylinderGeometry(0.06, 0.09, 1.85, 6));
    const leafGeo = geo(new THREE.BoxGeometry(0.65, 0.04, 0.16));
    const tasselGeo = geo(new THREE.ConeGeometry(0.11, 0.35, 5));

    for (let r = -3; r <= 3; r += 2) {
      for (let c = -3; c <= 3; c += 1.5) {
        const px = side * 2.5 + r * 1.1;
        const pz = c * 1.3;
        const stalk = new THREE.Mesh(stalkGeo, stalkMat);
        stalk.position.set(px, 1.0, pz);
        const leafA = new THREE.Mesh(leafGeo, leafMat);
        leafA.position.set(px + 0.15, 1.15, pz);
        leafA.rotation.z = 0.45;
        leafA.rotation.y = r + c;
        const leafB = new THREE.Mesh(leafGeo, leafMat);
        leafB.position.set(px - 0.15, 0.85, pz);
        leafB.rotation.z = -0.45;
        leafB.rotation.y = r - c;
        const tassel = new THREE.Mesh(tasselGeo, tasselMat);
        tassel.position.set(px, 2.02, pz);
        root.add(stalk, leafA, leafB, tassel);
      }
    }

    // Timber fence facing road
    const postGeo = geo(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 6));
    for (let fz = -4.8; fz <= 4.8; fz += 2.4) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(-side * 2.5, 0.58, fz);
      root.add(post);
    }
    const rail = new THREE.Mesh(geo(new THREE.BoxGeometry(0.08, 0.1, 10.0)), timberMat);
    rail.position.set(-side * 2.5, 0.85, 0);
    root.add(rail);
  } else if (kind === 'jerera_market') {
    characterTrack = 'hustler';
    // Jerera Market Stalls with colored awnings, produce crates & market sign
    const awningColors = [0xf59e0b, 0x10b981];
    for (let s = 0; s < 2; s++) {
      const zPos = s === 0 ? -2.9 : 2.9;
      const stall = new THREE.Group();
      stall.position.set(side * 1.6, 0, zPos);

      const postGeo = geo(new THREE.BoxGeometry(0.16, 2.6, 0.16));
      for (const [px, pz] of [
        [-1.8, -1.6],
        [1.8, -1.6],
        [-1.8, 1.6],
        [1.8, 1.6],
      ]) {
        const post = new THREE.Mesh(postGeo, timberMat);
        post.position.set(px, 1.3, pz);
        stall.add(post);
      }

      const awning = new THREE.Mesh(
        geo(new THREE.BoxGeometry(4.3, 0.14, 3.8)),
        mat(new THREE.MeshStandardMaterial({ color: awningColors[s], roughness: 0.55 }))
      );
      awning.position.y = 2.65;
      awning.rotation.z = side * 0.16;

      const counter = new THREE.Mesh(geo(new THREE.BoxGeometry(1.1, 0.95, 3.4)), timberMat);
      counter.position.set(-side * 1.1, 0.48, 0);

      // Produce baskets & crates on counter
      const crateMat = mat(
        new THREE.MeshStandardMaterial({ color: s === 0 ? 0xdc2626 : 0x16a34a, roughness: 0.72 })
      );
      const basketMat = mat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.88 }));
      const crate = new THREE.Mesh(geo(new THREE.BoxGeometry(0.75, 0.42, 0.9)), crateMat);
      crate.position.set(-side * 1.1, 1.15, -0.7);
      const basket = new THREE.Mesh(
        geo(new THREE.CylinderGeometry(0.42, 0.3, 0.45, 10)),
        basketMat
      );
      basket.position.set(-side * 1.1, 1.15, 0.75);

      stall.add(awning, counter, crate, basket);
      root.add(stall);
    }

    // Jerera Market Signboard facing road
    const signTex = makeSignTexture(
      'JERERA MARKET',
      'FRESH PRODUCE & SOLAR HUB',
      '#0B0E14',
      '#F59E0B',
      '#F4F1EA'
    );
    disposables.push(signTex);
    const signBoard = new THREE.Mesh(
      geo(new THREE.BoxGeometry(0.18, 1.6, 4.4)),
      mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }))
    );
    signBoard.position.set(-side * 0.8, 2.2, 0);
    signBoard.rotation.y = side > 0 ? -0.35 : 0.35;
    const signPost = new THREE.Mesh(geo(new THREE.BoxGeometry(0.22, 2.4, 0.22)), timberMat);
    signPost.position.set(-side * 0.8, 1.2, 0);
    root.add(signBoard, signPost);
  } else {
    characterTrack = side < 0 ? 'primary' : 'educator';
    // Danda School Classroom Block with verandah pillars, terracotta roof, windows & flagpole
    const school = new THREE.Group();
    school.position.set(side * 3.4, 0, 0);

    const wallMat = mat(new THREE.MeshStandardMaterial({ color: 0xf1e9d2, roughness: 0.85 }));
    const trimBandMat = mat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 }));
    const windowMat = mat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e3a5f,
        roughness: 0.15,
        metalness: 0.65,
        clearcoat: 1.0,
      })
    );

    const hall = new THREE.Mesh(geo(new THREE.BoxGeometry(5.0, 3.3, 12.2)), wallMat);
    hall.position.y = 1.65;
    const baseTrim = new THREE.Mesh(geo(new THREE.BoxGeometry(5.1, 0.7, 12.3)), trimBandMat);
    baseTrim.position.y = 0.35;
    const roof = new THREE.Mesh(geo(new THREE.BoxGeometry(6.8, 0.35, 13.0)), roofSheetMat);
    roof.position.set(-side * 0.4, 3.55, 0);
    roof.rotation.z = side * 0.1;

    // Verandah columns facing road
    const colGeo = geo(new THREE.CylinderGeometry(0.14, 0.16, 3.3, 10));
    for (let cz = -5.2; cz <= 5.2; cz += 2.6) {
      const col = new THREE.Mesh(colGeo, wallMat);
      col.position.set(-side * 3.3, 1.65, cz);
      school.add(col);
    }

    // Classroom Windows
    const winGeo = geo(new THREE.BoxGeometry(0.14, 1.15, 1.6));
    for (const wz of [-3.9, -1.3, 1.3, 3.9]) {
      const win = new THREE.Mesh(winGeo, windowMat);
      win.position.set(-side * 2.52, 2.0, wz);
      school.add(win);
    }

    // School Signboard
    const signTex = makeSignTexture(
      side < 0 ? 'ZAKA PRIMARY HUB' : 'DANDA SECONDARY',
      'ZAKA DISTRICT SCHOOLS HUB',
      '#0F172A',
      '#38BDF8',
      '#F8FAFC'
    );
    disposables.push(signTex);
    const schoolSign = new THREE.Mesh(
      geo(new THREE.BoxGeometry(0.16, 1.35, 4.2)),
      mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }))
    );
    schoolSign.position.set(-side * 3.55, 2.75, 0);
    schoolSign.rotation.y = side > 0 ? -0.25 : 0.25;

    // Flagpole out front
    const pole = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8)), chromeFrameMat);
    pole.position.set(-side * 4.4, 2.6, -4.6);
    const flag = new THREE.Mesh(
      geo(new THREE.BoxGeometry(0.06, 0.72, 1.25)),
      mat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }))
    );
    flag.position.set(-side * 4.4, 4.75, -3.95);

    school.add(hall, baseTrim, roof, schoolSign, pole, flag);
    root.add(school);
  }

  // Animated 3D character standing/cheering beside every landmark!
  const character = createAnimatedCharacterRig(characterTrack, 1.05, side < 0 ? 'female' : 'male');
  character.root.position.set(-side * 1.4, 0, kind === 'danda_school' ? 3.2 : 1.6);
  character.root.rotation.y = side > 0 ? -Math.PI * 0.55 : Math.PI * 0.55;
  root.add(character.root);

  enableShadows(root, true, true);

  return {
    kind,
    root,
    character,
    update: (elapsed: number) => {
      character.updateAnimation(elapsed, kind === 'danda_school' || kind === 'jerera_market' ? 'cheer' : 'idle', side);
    },
    dispose: () => {
      character.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
