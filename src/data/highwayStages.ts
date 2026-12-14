import { Territory } from '../types/game';

export interface HighwayStage {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  id: string;
  name: string;
  gateTitle: string;
  territoryId: string;
  distanceMeters: number;
  baseSpeed: number; // m/s
  nitroSpeed: number; // m/s
  hazardInterval: number; // meters between spawns
  bountyCash: number;
  bountyRep: number;
  description: string;
  accentHex: string;
}

export const TOTAL_HIGHWAY_STAGES = 8;

export const HIGHWAY_STAGES: HighwayStage[] = [
  {
    stageNumber: 1,
    id: 'stage-jerera',
    name: 'Jerera Growth Point',
    gateTitle: 'JERERA GROWTH POINT TOLLGATE',
    territoryId: 'jerera',
    distanceMeters: 780,
    baseSpeed: 34,
    nitroSpeed: 54,
    hazardInterval: 34,
    bountyCash: 160,
    bountyRep: 140,
    description: 'Launch from Jerera bus terminus past solar depots and market stalls.',
    accentHex: '#F59E0B',
  },
  {
    stageNumber: 2,
    id: 'stage-danda',
    name: 'Danda & Gumunyu Corridor',
    gateTitle: 'DANDA & GUMUNYU TOLLGATE',
    territoryId: 'danda',
    distanceMeters: 900,
    baseSpeed: 37,
    nitroSpeed: 57,
    hazardInterval: 31,
    bountyCash: 220,
    bountyRep: 190,
    description: 'High-speed tarmac run through Danda Secondary and Gumunyu homesteads.',
    accentHex: '#38BDF8',
  },
  {
    stageNumber: 3,
    id: 'stage-ndanga',
    name: 'Ndanga Hill & Hospital Ridge',
    gateTitle: 'NDANGA HILL & HOSPITAL TOLLGATE',
    territoryId: 'ndanga',
    distanceMeters: 1020,
    baseSpeed: 40,
    nitroSpeed: 60,
    hazardInterval: 28,
    bountyCash: 280,
    bountyRep: 240,
    description: 'Climb Ndanga ridge and cross the river pass above the hospital tarmac.',
    accentHex: '#2DD4BF',
  },
  {
    stageNumber: 4,
    id: 'stage-st-anthonys',
    name: "St. Anthony's & Jichidza Strip",
    gateTitle: "ST. ANTHONY'S & JICHIDZA TOLLGATE",
    territoryId: 'st-anthonys',
    distanceMeters: 1120,
    baseSpeed: 43,
    nitroSpeed: 63,
    hazardInterval: 26,
    bountyCash: 350,
    bountyRep: 310,
    description: 'Musiso & Jichidza exam corridor — razor lane reflexes required.',
    accentHex: '#A855F7',
  },
  {
    stageNumber: 5,
    id: 'stage-rudhanda',
    name: 'Rudhanda & Chinorumba Valley',
    gateTitle: 'RUDHANDA & CHINORUMBA TOLLGATE',
    territoryId: 'rudhanda',
    distanceMeters: 1240,
    baseSpeed: 45,
    nitroSpeed: 66,
    hazardInterval: 24,
    bountyCash: 450,
    bountyRep: 390,
    description: 'Weave past granite kopjes and agro-markets down Chinorumba Valley.',
    accentHex: '#F97316',
  },
  {
    stageNumber: 6,
    id: 'stage-panganai',
    name: 'Panganai & Svuure Highlands',
    gateTitle: 'PANGANAI & SVUURE TOLLGATE',
    territoryId: 'panganai',
    distanceMeters: 1360,
    baseSpeed: 47,
    nitroSpeed: 68,
    hazardInterval: 23,
    bountyCash: 550,
    bountyRep: 470,
    description: 'Highland switchbacks linking Panganai and Svuure ward checkpoints.',
    accentHex: '#EC4899',
  },
  {
    stageNumber: 7,
    id: 'stage-tapudzai',
    name: 'Tapudzai & Nhema Northern Run',
    gateTitle: 'TAPUDZAI & NHEMA TOLLGATE',
    territoryId: 'chinorumba',
    distanceMeters: 1480,
    baseSpeed: 50,
    nitroSpeed: 71,
    hazardInterval: 21,
    bountyCash: 700,
    bountyRep: 580,
    description: 'Blistering northern stretch through Tapudzai & Nhema at full throttle.',
    accentHex: '#6366F1',
  },
  {
    stageNumber: 8,
    id: 'stage-bota-kingpin',
    name: 'Bota & Zaka District Kingpin Final',
    gateTitle: 'BOTA DISTRICT KINGPIN FINAL GATE',
    territoryId: 'bota-govo',
    distanceMeters: 1650,
    baseSpeed: 53,
    nitroSpeed: 75,
    hazardInterval: 19,
    bountyCash: 1000,
    bountyRep: 850,
    description: 'Ultimate District Boss run to Bota — breach the final gate to graduate!',
    accentHex: '#10B981',
  },
];

export function stageToTerritory(stage: HighwayStage): Territory {
  return {
    id: stage.territoryId,
    name: `Stage ${stage.stageNumber} · ${stage.name}`,
    zoneLabel: stage.gateTitle,
    zoneNumber: Math.min(4, Math.ceil(stage.stageNumber / 2)) as 1 | 2 | 3 | 4,
    bountyCash: stage.bountyCash,
    bountyRep: stage.bountyRep,
    difficulty: stage.stageNumber >= 6 ? 'Kingpin' : stage.stageNumber >= 3 ? 'Lieutenant' : 'Rookie',
    description: stage.description,
    mapX: 50,
    mapY: 50,
  };
}
