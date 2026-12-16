export type TrackId = 'primary' | 'olevel' | 'hustler' | 'educator' | 'elder';

export type AvatarGender = 'female' | 'male';

export type SchoolTier = 'primary' | 'secondary';

export type PlayMode = 'solo' | 'duel';

export type ViewMode = 'highway' | 'menu';

export type GameScreen =
  | 'home'
  | 'LOBBY'
  | 'HIGHWAY_RUN'
  | 'PLAYING'
  | 'DUEL_HANDOFF'
  | 'MISSION_END'
  | 'BUSTED';

export interface AvatarProfile {
  name: string;
  gender: AvatarGender;
  roleLabel: string;
  liveryName: string;
  portrait: string;
  outfitColor: string;
  trimColor: string;
  badgeHex: string;
  headwearColor: string;
}

export interface CharacterTrack {
  id: TrackId;
  name: string;
  subtitle: string;
  focusAreas: string;
  accentHex: string;
  starterQuote: string;
  avatar: AvatarProfile;
}

export interface Territory {
  id: string;
  name: string;
  zoneLabel: string;
  zoneNumber: 1 | 2 | 3 | 4;
  bountyCash: number;
  bountyRep: number;
  difficulty: 'Rookie' | 'Lieutenant' | 'Kingpin';
  description: string;
  mapX: number;
  mapY: number;
}

export type QuestionLevel = 'primary' | 'secondary' | 'adult';

export interface Question {
  id: string;
  track: TrackId;
  level?: QuestionLevel;
  role?: TrackId;
  subject: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  trapAutopsy: string;
  territoryId?: string;
  isCustom?: boolean;
}

export type VehicleId = 'pickup' | 'sedan' | 'kombi' | 'suv' | 'lorry';

export type ZimsecCategoryId =
  | 'mathematics'
  | 'english'
  | 'science'
  | 'chishona'
  | 'heritage'
  | 'agribusiness';

export interface DailyMissionsState {
  dateKey: string; // YYYY-MM-DD local date
  progressByCategory: Partial<Record<ZimsecCategoryId, number>>;
  claimedMissionIds: string[];
  sweepBonusClaimed: boolean;
  streakDays: number;
  lastCompletedDateKey: string | null;
}

export interface RigUpgrades {
  engineLevel: number; // 1..3
  suspensionLevel: number; // 1..3
  solarBoosterLevel: number; // 1..3
}

export interface VaultRewardLog {
  id: string;
  timestamp: string;
  driverName: string;
  kind: 'tv_minutes' | 'rig_upgrade' | 'vehicle_unlock';
  label: string;
  coinCost: number;
  minutesGranted?: number;
}

export interface ParentVaultState {
  pinHash: string; // hashed 4-digit parent PIN (default "0000")
  tvMinutesBanked: number;
  tvTimerSecondsLeft: number;
  logs: VaultRewardLog[];
}

export interface PlayerProgress {
  bankroll: number; // Spendable Gold Coins ($)
  investedCoins: number; // Total Gold Coins invested into rig & district
  respect: number;
  wantedStars: number;
  ownedTerritories: Record<string, string>; // territoryId -> crewName
  unlockedZone: number; // 1 to 4
  unlockedStage: number; // 1 to 8
  passedGraduations: number[];
  clearedStages: number[];
  grade7ClearedStages: number[];
  schoolTier: SchoolTier;
  crewName: string;
  selectedTrack: TrackId;
  primaryGender: AvatarGender;
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  rigUpgrades: RigUpgrades;
  parentVault: ParentVaultState;
  dailyMissions: DailyMissionsState;
  missionsCompleted: number;
  totalCorrect: number;
  totalAnswered: number;
  bestStreak: number;
  muted: boolean;
}

export interface DuelPlayerState {
  name: string;
  crew: string;
  track: TrackId;
  cash: number;
  rep: number;
  correct: number;
  streak: number;
  wantedStars: number;
}

export interface ActiveMissionMeta {
  kind: 'turf' | 'graduation';
  graduationZone?: number;
  questionCount: number;
  sourceView: ViewMode;
}
