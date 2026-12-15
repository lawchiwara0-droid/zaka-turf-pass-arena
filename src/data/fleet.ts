import { VehicleId } from '../types/game';

export interface GarageVehicleSpec {
  id: VehicleId;
  name: string;
  tagline: string;
  unlockCost: number;
  perkSummary: string;
  badgeText: string;
  // Gameplay & Physics Modifiers
  speedBonus: number; // added m/s to base & nitro speed
  laneDampBonus: number; // added lateral lane snap responsiveness
  nitroDrainMult: number; // <1 means slower fuel/nitro drain
  cashMult: number; // multiplier on road & stage $ haul
  repMult: number; // multiplier on road & stage REP haul
  rainGripBonus: number; // 0..1 (1 = eliminates wet-weather slowdown)
  shieldDurationBonus: number; // extra seconds of trap shield on hit
  // UI 5-bar Ratings (1..5)
  ratings: {
    speed: number;
    handling: number;
    cashBonus: number;
    durability: number;
  };
  // 3D Sprite Proportions & Attachment Anchors
  spriteWidth: number;
  tireXRatio: number;
  tireYRatio: number;
  brakeXRatio: number;
  brakeYRatio: number;
  plateXRatio: number;
  plateYRatio: number;
  shadowWidth: number;
}

export const GARAGE_FLEET: GarageVehicleSpec[] = [
  {
    id: 'pickup',
    name: 'White 4x4 Double-Cab Pickup',
    tagline: 'Roof Rack & Snorkel · Starter Workhorse',
    unlockCost: 0,
    perkSummary: 'Balanced Zaka highway runner with steady 3-lane agility and all-round grit.',
    badgeText: 'STARTER 4x4',
    speedBonus: 0,
    laneDampBonus: 0,
    nitroDrainMult: 1.0,
    cashMult: 1.0,
    repMult: 1.0,
    rainGripBonus: 0.25,
    shieldDurationBonus: 0,
    ratings: { speed: 3, handling: 4, cashBonus: 3, durability: 4 },
    spriteWidth: 2.66,
    tireXRatio: 0.345,
    tireYRatio: 0.125,
    brakeXRatio: 0.405,
    brakeYRatio: 0.5,
    plateXRatio: 0,
    plateYRatio: 0.36,
    shadowWidth: 3.2,
  },
  {
    id: 'sedan',
    name: 'Mushikashika / Compact Sedan',
    tagline: 'Nimble Hatch · Low Fuel Drain',
    unlockCost: 180,
    perkSummary: 'Fast acceleration, razor-sharp lane switching, and 35% longer Nitro runs.',
    badgeText: '+ACCEL · -35% DRAIN',
    speedBonus: 3.6,
    laneDampBonus: 8,
    nitroDrainMult: 0.65,
    cashMult: 1.05,
    repMult: 1.0,
    rainGripBonus: 0.15,
    shieldDurationBonus: 0,
    ratings: { speed: 5, handling: 5, cashBonus: 3, durability: 2 },
    spriteWidth: 2.42,
    tireXRatio: 0.36,
    tireYRatio: 0.12,
    brakeXRatio: 0.38,
    brakeYRatio: 0.52,
    plateXRatio: 0,
    plateYRatio: 0.44,
    shadowWidth: 2.85,
  },
  {
    id: 'kombi',
    name: 'Zaka Express Kombi',
    tagline: 'Luggage Rack HiAce · Passenger Cash Hustle',
    unlockCost: 340,
    perkSummary: 'Wide commuter body earning +25% bonus Gold Coins ($) on road pickups & stages.',
    badgeText: '+25% $ CASH',
    speedBonus: 1.2,
    laneDampBonus: -1.5,
    nitroDrainMult: 0.95,
    cashMult: 1.25,
    repMult: 1.05,
    rainGripBonus: 0.2,
    shieldDurationBonus: 0.25,
    ratings: { speed: 3, handling: 3, cashBonus: 5, durability: 4 },
    spriteWidth: 2.82,
    tireXRatio: 0.34,
    tireYRatio: 0.105,
    brakeXRatio: 0.415,
    brakeYRatio: 0.35,
    plateXRatio: 0,
    plateYRatio: 0.36,
    shadowWidth: 3.3,
  },
  {
    id: 'suv',
    name: 'Executive 4x4 SUV',
    tagline: 'All-Weather 4WD · Wet-Road Grip & Shield',
    unlockCost: 520,
    perkSummary: 'High balanced speed, 100% grip in Masvingo rainstorms, and +0.75s trap shield.',
    badgeText: '100% RAIN GRIP · +SHIELD',
    speedBonus: 4.0,
    laneDampBonus: 3.5,
    nitroDrainMult: 0.85,
    cashMult: 1.1,
    repMult: 1.15,
    rainGripBonus: 1.0,
    shieldDurationBonus: 0.75,
    ratings: { speed: 4, handling: 4, cashBonus: 4, durability: 5 },
    spriteWidth: 2.66,
    tireXRatio: 0.35,
    tireYRatio: 0.12,
    brakeXRatio: 0.41,
    brakeYRatio: 0.48,
    plateXRatio: -0.24,
    plateYRatio: 0.35,
    shadowWidth: 3.2,
  },
  {
    id: 'lorry',
    name: 'Rural Cargo Lorry',
    tagline: 'Heavy-Duty Torque · Grain & Crate Haul',
    unlockCost: 750,
    perkSummary: '+30% REP earned on road orbs & rural delivery stages plus heavy +0.9s armor.',
    badgeText: '+30% REP · HEAVY ARMOR',
    speedBonus: 1.8,
    laneDampBonus: -4.2,
    nitroDrainMult: 0.9,
    cashMult: 1.1,
    repMult: 1.3,
    rainGripBonus: 0.65,
    shieldDurationBonus: 0.9,
    ratings: { speed: 3, handling: 2, cashBonus: 4, durability: 5 },
    spriteWidth: 3.04,
    tireXRatio: 0.34,
    tireYRatio: 0.1,
    brakeXRatio: 0.39,
    brakeYRatio: 0.25,
    plateXRatio: 0,
    plateYRatio: 0.22,
    shadowWidth: 3.55,
  },
];

export function getVehicleSpec(id: VehicleId | undefined): GarageVehicleSpec {
  return GARAGE_FLEET.find((v) => v.id === id) ?? GARAGE_FLEET[0];
}
