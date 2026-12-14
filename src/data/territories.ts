import { AvatarGender, AvatarProfile, CharacterTrack, Territory, TrackId } from '../types/game';

export const OFFLINE_ASSET_PATHS = [
  '/src/assets/images/zaka_turf_hero_backdrop_1797117922215.jpg',
  '/src/assets/images/char_anesu_grade7_1797249908897.jpg',
  '/src/assets/images/char_tadiwa_grade7_1797249909524.jpg',
  '/src/assets/images/char_chipo_girl_1797118467651.jpg',
  '/src/assets/images/char_rumbi_woman_1797118467738.jpg',
  '/src/assets/images/char_zaka_educator_1797117923370.jpg',
  '/src/assets/images/char_ward_elder_1797117923920.jpg',
] as const;

function resolveAsset(path: string): string {
  if (typeof window !== 'undefined') {
    const map = (window as unknown as { __ZAKA_OFFLINE_ASSETS__?: Record<string, string> })
      .__ZAKA_OFFLINE_ASSETS__;
    if (map && map[path]) return map[path];
  }
  return path;
}

export const HERO_BACKDROP_IMG = resolveAsset(
  '/src/assets/images/zaka_turf_hero_backdrop_1797117922215.jpg'
);

export const PRIMARY_AVATARS: Record<AvatarGender, AvatarProfile> = {
  male: {
    name: 'Anesu',
    gender: 'male',
    roleLabel: 'Boy · Grade 7 Primary',
    liveryName: 'Sky-Blue & Yellow Junior Rally Racer',
    portrait: resolveAsset('/src/assets/images/char_anesu_grade7_1797249908897.jpg'),
    outfitColor: '#0EA5E9',
    trimColor: '#FACC15',
    badgeHex: '#38BDF8',
    headwearColor: '#1E3A8A',
  },
  female: {
    name: 'Tadiwa',
    gender: 'female',
    roleLabel: 'Girl · Grade 7 Primary',
    liveryName: 'Sky-Blue & Yellow Junior Rally Racer',
    portrait: resolveAsset('/src/assets/images/char_tadiwa_grade7_1797249909524.jpg'),
    outfitColor: '#0EA5E9',
    trimColor: '#FACC15',
    badgeHex: '#38BDF8',
    headwearColor: '#1E3A8A',
  },
};

export const CHARACTER_TRACKS: CharacterTrack[] = [
  {
    id: 'primary',
    name: 'Junior Scholar (Grade 7 Primary)',
    subtitle: 'Grade 7 · Anesu & Tadiwa',
    focusAreas: 'Grade 7 English · Maths · General Paper · ChiShona',
    accentHex: '#0EA5E9',
    starterQuote: 'Score Grade C+ (Units 1–5) at every tollgate to graduate Grade 7!',
    avatar: PRIMARY_AVATARS.female,
  },
  {
    id: 'olevel',
    name: 'O-Level Learner',
    subtitle: 'Female · ZIMSEC Form 3–4',
    focusAreas: 'ZIMSEC English 4005 · Combined Science · Maths traps',
    accentHex: '#F59E0B',
    starterQuote: 'Clear every ZIMSEC exam trap before the final bell.',
    avatar: {
      name: 'Chipo',
      gender: 'female',
      roleLabel: 'Female · O-Level Learner',
      liveryName: 'Gold & White Scholar Double-Cab',
      portrait: resolveAsset('/src/assets/images/char_chipo_girl_1797118467651.jpg'),
      outfitColor: '#F8FAFC',
      trimColor: '#F59E0B',
      badgeHex: '#F59E0B',
      headwearColor: '#2B1810',
    },
  },
  {
    id: 'hustler',
    name: 'Youth Hustler',
    subtitle: 'Female · Second-Chance',
    focusAreas: 'Agribusiness · Profit Math · Solar Tech & Scam Defense',
    accentHex: '#10B981',
    starterQuote: 'Turn every dollar of capital into clean profit and zero scams.',
    avatar: {
      name: 'Rumbi',
      gender: 'female',
      roleLabel: 'Female · Youth Hustler',
      liveryName: 'Emerald & Matte-Black Turbo Rig',
      portrait: resolveAsset('/src/assets/images/char_rumbi_woman_1797118467738.jpg'),
      outfitColor: '#059669',
      trimColor: '#14171F',
      badgeHex: '#34D399',
      headwearColor: '#B45309',
    },
  },
  {
    id: 'educator',
    name: 'Zaka Educator',
    subtitle: 'Male · Staffroom Blitz',
    focusAreas: 'High-Speed Grammar · Curriculum & General Knowledge',
    accentHex: '#3B82F6',
    starterQuote: 'Lead the district by mastering every syllabus nuance under pressure.',
    avatar: {
      name: 'Sir Ncube',
      gender: 'male',
      roleLabel: 'Male · Zaka Educator',
      liveryName: 'Royal Blue & Chrome Staffroom Cruiser',
      portrait: resolveAsset('/src/assets/images/char_zaka_educator_1797117923370.jpg'),
      outfitColor: '#1D4ED8',
      trimColor: '#E2E8F0',
      badgeHex: '#93C5FD',
      headwearColor: '#1E293B',
    },
  },
  {
    id: 'elder',
    name: 'Parent & Ward Elder',
    subtitle: 'Male · Heritage & Wisdom',
    focusAreas: 'ChiShona Tsumo · Zaka Heritage & Household Finance',
    accentHex: '#DC2626',
    starterQuote: 'Rooted wisdom guides the household and anchors the next generation.',
    avatar: {
      name: 'Baba Farai',
      gender: 'male',
      roleLabel: 'Male · Parent & Ward Elder',
      liveryName: 'Crimson & Gold Heritage Pickup',
      portrait: resolveAsset('/src/assets/images/char_ward_elder_1797117923920.jpg'),
      outfitColor: '#B91C1C',
      trimColor: '#F59E0B',
      badgeHex: '#FBBF24',
      headwearColor: '#CBD5E1',
    },
  },
];

export function getTrackAvatar(trackId: TrackId, primaryGender: AvatarGender = 'female'): AvatarProfile {
  if (trackId === 'primary') {
    return PRIMARY_AVATARS[primaryGender];
  }
  const track = CHARACTER_TRACKS.find((t) => t.id === trackId) ?? CHARACTER_TRACKS[1];
  return track.avatar;
}

export const ZAKA_TERRITORIES: Territory[] = [
  {
    id: 'jerera',
    name: 'Jerera Growth Point',
    zoneLabel: 'Zone 1 · District Core',
    zoneNumber: 1,
    bountyCash: 150,
    bountyRep: 120,
    difficulty: 'Rookie',
    description: 'Bustling bus terminus, hardware depots, and main district shops.',
    mapX: 48,
    mapY: 46,
  },
  {
    id: 'danda',
    name: 'Danda Territory',
    zoneLabel: 'Zone 1 · Danda Secondary',
    zoneNumber: 1,
    bountyCash: 200,
    bountyRep: 160,
    difficulty: 'Rookie',
    description: 'Academic stronghold known for fierce Form 4 revision squads.',
    mapX: 25,
    mapY: 32,
  },
  {
    id: 'ndanga',
    name: 'Ndanga Hill',
    zoneLabel: 'Zone 2 · Mission Ridge',
    zoneNumber: 2,
    bountyCash: 220,
    bountyRep: 180,
    difficulty: 'Rookie',
    description: 'Granite heights overlooking the historic clinic and mission schools.',
    mapX: 73,
    mapY: 26,
  },
  {
    id: 'st-anthonys',
    name: "St. Anthony's Strip",
    zoneLabel: 'Zone 2 · Musiso Corridor',
    zoneNumber: 2,
    bountyCash: 260,
    bountyRep: 220,
    difficulty: 'Lieutenant',
    description: 'High-stakes exam corridor where precision separates stars from repeats.',
    mapX: 22,
    mapY: 64,
  },
  {
    id: 'rudhanda',
    name: 'Rudhanda Crossroads',
    zoneLabel: 'Zone 3 · Transit Junction',
    zoneNumber: 3,
    bountyCash: 290,
    bountyRep: 250,
    difficulty: 'Lieutenant',
    description: 'Busy crossroads connecting poultry farmers, solar techs, and commuters.',
    mapX: 68,
    mapY: 58,
  },
  {
    id: 'panganai',
    name: 'Panganai Heights',
    zoneLabel: 'Zone 3 · Granite Watch',
    zoneNumber: 3,
    bountyCash: 330,
    bountyRep: 290,
    difficulty: 'Lieutenant',
    description: 'Elevated ridge demanding sharp calculation and cool nerves.',
    mapX: 46,
    mapY: 20,
  },
  {
    id: 'chinorumba',
    name: 'Chinorumba Valley',
    zoneLabel: 'Zone 4 · Irrigation Belt',
    zoneNumber: 4,
    bountyCash: 380,
    bountyRep: 340,
    difficulty: 'Kingpin',
    description: 'Fertile valley of market gardens, irrigation plots, and rival crews.',
    mapX: 80,
    mapY: 78,
  },
  {
    id: 'bota-govo',
    name: 'Bota & Govo Border',
    zoneLabel: 'Zone 4 · Kingpin Frontier',
    zoneNumber: 4,
    bountyCash: 480,
    bountyRep: 450,
    difficulty: 'Kingpin',
    description: 'The ultimate district crown — conquer this border to rule all Zaka.',
    mapX: 38,
    mapY: 83,
  },
];

export const RANK_TITLES = [
  { minRep: 0, title: 'Street Rookie' },
  { minRep: 350, title: 'Rising Hustler' },
  { minRep: 900, title: 'Pass-Master Lieutenant' },
  { minRep: 1700, title: 'Ward Boss' },
  { minRep: 2800, title: 'Zaka District Kingpin' },
];

export function getRankTitle(rep: number): string {
  let current = RANK_TITLES[0].title;
  for (const rank of RANK_TITLES) {
    if (rep >= rank.minRep) {
      current = rank.title;
    }
  }
  return current;
}

export function getNextRankInfo(rep: number): { nextTitle: string | null; remaining: number } {
  for (const rank of RANK_TITLES) {
    if (rep < rank.minRep) {
      return { nextTitle: rank.title, remaining: rank.minRep - rep };
    }
  }
  return { nextTitle: null, remaining: 0 };
}

export const PRESET_CREWS = [
  "St. Anthony's High",
  'Danda Secondary',
  'Jerera Growth Crew',
  'Rudhanda High',
  'Ndanga Hill Crew',
  'Panganai Squad',
  'Chinorumba Valley',
  'Bota & Govo Ward',
];
