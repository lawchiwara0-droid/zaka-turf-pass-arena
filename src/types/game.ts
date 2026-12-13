export type TrackId = 'olevel' | 'hustler' | 'educator' | 'elder';

export type AvatarGender = 'female' | 'male';

export type PlayMode = 'solo' | 'duel';

export type ViewMode = 'highway' | 'menu';

export type GameScreen = 'LOBBY' | 'HIGHWAY_RUN' | 'PLAYING' | 'DUEL_HANDOFF' | 'MISSION_END' | 'BUSTED';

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

export interface Question {
  id: string;
  track: TrackId;
  subject: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  trapAutopsy: string;
  territoryId?: string;
  isCustom?: boolean;
}

export interface PlayerProgress {
  bankroll: number;
  respect: number;
  wantedStars: number;
  ownedTerritories: Record<string, string>; // territoryId -> crewName
  unlockedZone: number; // 1 to 4
  unlockedStage: number; // 1 to 5
  passedGraduations: number[];
  clearedStages: number[];
  crewName: string;
  selectedTrack: TrackId;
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
