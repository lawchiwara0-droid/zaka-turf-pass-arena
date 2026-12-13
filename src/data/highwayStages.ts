import { Territory } from '../types/game';

export interface HighwayStage {
  stageNumber: 1 | 2 | 3 | 4 | 5;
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

export const HIGHWAY_STAGES: HighwayStage[] = [
  {
    stageNumber: 1,
    id: 'stage-jerera',
    name: 'Stage 1 · Jerera',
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
    name: 'Stage 2 · Danda',
    gateTitle: 'DANDA SECONDARY TOLLGATE',
    territoryId: 'danda',
    distanceMeters: 900,
    baseSpeed: 38,
    nitroSpeed: 58,
    hazardInterval: 30,
    bountyCash: 220,
    bountyRep: 190,
    description: 'High-speed tarmac run to Danda Secondary exam stronghold.',
    accentHex: '#38BDF8',
  },
  {
    stageNumber: 3,
    id: 'stage-ndanga',
    name: 'Stage 3 · Ndanga',
    gateTitle: 'NDANGA HILL BRIDGE TOLLGATE',
    territoryId: 'ndanga',
    distanceMeters: 1020,
    baseSpeed: 42,
    nitroSpeed: 62,
    hazardInterval: 27,
    bountyCash: 280,
    bountyRep: 240,
    description: 'Climb Ndanga ridge and cross the river pass under heavy patrol watch.',
    accentHex: '#2DD4BF',
  },
  {
    stageNumber: 4,
    id: 'stage-st-anthonys',
    name: "Stage 4 · St. Anthony's",
    gateTitle: "ST. ANTHONY'S CORRIDOR TOLLGATE",
    territoryId: 'st-anthonys',
    distanceMeters: 1120,
    baseSpeed: 45,
    nitroSpeed: 66,
    hazardInterval: 24,
    bountyCash: 350,
    bountyRep: 310,
    description: 'Musiso high-stakes exam strip — razor reflexes required.',
    accentHex: '#A855F7',
  },
  {
    stageNumber: 5,
    id: 'stage-bota-kingpin',
    name: 'Stage 5 · Bota Kingpin',
    gateTitle: 'BOTA KINGPIN FINAL TOLLGATE',
    territoryId: 'bota-govo',
    distanceMeters: 1240,
    baseSpeed: 49,
    nitroSpeed: 70,
    hazardInterval: 22,
    bountyCash: 550,
    bountyRep: 500,
    description: 'Final boss stretch to Bota & Govo Border — smash the Kingpin gate!',
    accentHex: '#10B981',
  },
];

export function stageToTerritory(stage: HighwayStage): Territory {
  return {
    id: stage.territoryId,
    name: stage.name,
    zoneLabel: stage.gateTitle,
    zoneNumber: Math.min(4, stage.stageNumber) as 1 | 2 | 3 | 4,
    bountyCash: stage.bountyCash,
    bountyRep: stage.bountyRep,
    difficulty: stage.stageNumber >= 4 ? 'Kingpin' : stage.stageNumber >= 2 ? 'Lieutenant' : 'Rookie',
    description: stage.description,
    mapX: 50,
    mapY: 50,
  };
}
