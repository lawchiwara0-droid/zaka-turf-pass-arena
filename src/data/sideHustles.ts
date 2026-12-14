export interface SideHustleScenario {
  id: string;
  title: string;
  tagline: string;
  locationLabel: string;
  stakeCash: number;
  rewardCash: number;
  rewardRep: number;
  disasterStamp: string;
  disasterStory: string;
  winStory: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  trapAutopsy: string;
  primaryVariant: {
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    trapAutopsy: string;
  };
}

export interface ResolvedSideHustle {
  id: string;
  title: string;
  tagline: string;
  locationLabel: string;
  stakeCash: number;
  rewardCash: number;
  rewardRep: number;
  disasterStamp: string;
  disasterStory: string;
  winStory: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  trapAutopsy: string;
}

export const SIDE_HUSTLES: SideHustleScenario[] = [
  {
    id: 'ecocash-scam',
    title: 'EcoCash Doubling Scam Trap',
    tagline: 'Jerera Growth Point · Mobile Money Ambush',
    locationLabel: 'Jerera Rank',
    stakeCash: 90,
    rewardCash: 240,
    rewardRep: 200,
    disasterStamp: 'DISASTER! SCAMMED',
    disasterStory:
      'You shared the secret PIN & OTP with a bogus agent — $90 drained instantly and ZRP Fraud Squad flagged your plates (+2 ★)!',
    winStory:
      'Fraudster exposed and reported to Jerera merchants — 2X street-smart bounty locked in!',
    question:
      'An SMS claims: "Zaka Harvest Promo! Reply with your 4-digit EcoCash PIN and dial *151*2*# to double your $120 cash today!" What is the ONLY safe action?',
    options: [
      'Send the PIN quickly before the promo expires',
      'Refuse, never share your PIN or OTP, and block/report the number',
      'Send half your balance first to test if the agent is honest',
      'Share your National ID photo and PIN via WhatsApp',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Mobile Money Security Rule: Legitimate agents and Econet/EcoCash NEVER ask for your PIN or OTP. Any "money-doubling" SMS is 100% social-engineering theft.',
    primaryVariant: {
      question:
        'A stranger messages your parent\'s phone: "Send the secret EcoCash PIN now to win double school fees!" What should you warn your parent to do?',
      options: [
        'Share the PIN right away',
        'Never share a secret PIN or password with anyone — block and delete it',
        'Send $20 first to check',
        'Give them your home address instead',
      ],
      correctIndex: 1,
      trapAutopsy:
        'Grade 7 Safety Rule: Secret PINs and passwords must NEVER be shared by phone or SMS. "Double your money" messages are always scams.',
    },
  },
  {
    id: 'tugwi-flood-crossing',
    title: 'Tugwi/Low-Bridge Flash Flood Physics Crossing',
    tagline: 'Chiredzi–Zaka Low Bridge · High-Water Gamble',
    locationLabel: 'Tugwi Low Bridge',
    stakeCash: 110,
    rewardCash: 280,
    rewardRep: 230,
    disasterStamp: 'DISASTER! WASTED',
    disasterStory:
      'Your tyres lost grip in the flooded spillway — rescue tractor pulled you out for $110 and River Patrol slapped +2 ★ on your log!',
    winStory:
      'Smart physics judgment saved the rig and cleared the convoy safely — 2X haulage payout!',
    question:
      'Heavy Masvingo storms raise fast floodwater 0.6 m above the Tugwi low bridge. Your loaded double-cab weighs 2,400 kg. Why is driving across a deadly physics trap?',
    options: [
      'Moving water exerts huge upward buoyancy and sideways drag force, sweeping heavy vehicles off the bridge',
      'Cold river water freezes diesel inside steel fuel tanks',
      'Tyres gain double friction when submerged underwater',
      'Headlights pull the truck sideways in deep water',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Archimedes & Drag Physics: Just 30–60 cm of rushing water creates massive buoyant lift (reducing normal tyre friction) plus horizontal fluid drag that washes even 4x4 pickups away.',
    primaryVariant: {
      question:
        'After heavy rains in Zaka, muddy fast-flowing water covers the low bridge. Which safety rule must every driver and learner follow?',
      options: [
        'Drive as fast as possible through the deep water',
        'Walk into the rushing river to test it with a stick',
        'Stop and NEVER cross a flooded bridge until the water drops safely',
        'Turn off the headlights and guess the road',
      ],
      correctIndex: 2,
      trapAutopsy:
        'General Paper Flood Safety: Fast-moving floodwater hides washed-out roads and sweeps people and vehicles away. Always wait on high ground.',
    },
  },
  {
    id: 'midnight-solar-poultry',
    title: 'Midnight Solar & Poultry Profit Run',
    tagline: 'Rudhanda–Ndanga Night Run · Cold-Chain Margin Test',
    locationLabel: 'Rudhanda Agro Hub',
    stakeCash: 100,
    rewardCash: 260,
    rewardRep: 220,
    disasterStamp: 'DISASTER! ENGINE BLOWN',
    disasterStory:
      'Bad margin maths overheated the brooder run — generator seized ($100 repair) and Inspector issued +2 ★!',
    winStory:
      'Exact break-even calculation delivered every crate before dawn — 2X agribusiness payout!',
    question:
      'You haul 40 roadrunner chickens to Jerera Market. Buying & feed cost $4.50 per bird, plus $20 fuel for the trip. If you sell all 40 birds at $7.50 each, what is your NET PROFIT?',
    options: ['$100', '$120', '$180', '$300'],
    correctIndex: 0,
    trapAutopsy:
      'Agribusiness Profit Check: Revenue = 40 × $7.50 = $300. Total Costs = (40 × $4.50) + $20 fuel = $180 + $20 = $200. Net Profit = $300 - $200 = $100.',
    primaryVariant: {
      question:
        'A Zaka poultry project buys 10 bags of chicken feed at $15 each and sells eggs for $210 in total. How much profit did the project make?',
      options: ['$150', '$60', '$195', '$360'],
      correctIndex: 1,
      trapAutopsy:
        'Grade 7 Profit Math: Total cost = 10 × $15 = $150. Profit = Selling total ($210) − Cost ($150) = $60.',
    },
  },
  {
    id: 'nyakunhuwa-dare-tsumo',
    title: 'Nyakunhuwa Village Council (Dare) Tsumo Test',
    tagline: 'Bota–Nyakunhuwa Dare · Elders Heritage Trial',
    locationLabel: 'Nyakunhuwa Dare',
    stakeCash: 85,
    rewardCash: 220,
    rewardRep: 210,
    disasterStamp: 'DISASTER! FINED BY DARE',
    disasterStory:
      'You misquoted the ancestral proverb before the Ward Elders — fined $85 goat levy and +2 ★!',
    winStory:
      'The Dare applauded your ChiShona wisdom and granted safe passage — 2X heritage bonus!',
    question:
      'At the Nyakunhuwa Dare, an elder asks what "Chara chimwe hachitswanyi inda" teaches a divided village cooperative. Which meaning earns the Council\'s respect?',
    options: [
      'One thumb alone cannot crush a louse — unity and teamwork succeed where solo effort fails',
      'Never share tools with neighbouring wards',
      'Wait for rain before planting maize',
      'Only elders are allowed to speak at market',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Tsumo Heritage: "Chara chimwe hachitswanyi inda" literally means "One thumb does not crush a louse" — teaching community unity (kubatana).',
    primaryVariant: {
      question:
        'Pedzisa tsumo yeChiShona paDare: "Rume rimwe harikombi ___" (One person alone cannot surround a ___ — teaching teamwork).',
      options: ['churu', 'mvura', 'denga', 'moto'],
      correctIndex: 0,
      trapAutopsy:
        'Tsumo yeGrade 7: "Rume rimwe harikombi churu" — munhu mumwe chete haakwanisi kukomba churu chikuru; basa rinoda kubatana.',
    },
  },
  {
    id: 'zimsec-register-ambush',
    title: 'ZIMSEC Paper 1 Register Ambush',
    tagline: 'Danda Exam Roadblock · Concord & Precision Trap',
    locationLabel: 'Danda Checkpoint',
    stakeCash: 95,
    rewardCash: 250,
    rewardRep: 220,
    disasterStamp: 'DISASTER! EXPELLED',
    disasterStory:
      'Fell straight into the ZIMSEC Paper 1 examiner trap — $95 penalty fee and +2 ★ alert across the checkpoint!',
    winStory:
      'Paper 1 examiner trap dismantled on the spot — 2X scholar payout!',
    question:
      'Spot the ONLY grammatically flawless sentence for ZIMSEC English 4005 Paper 1:',
    options: [
      'Neither the headmaster nor the prefects was aware of the sudden timetable change.',
      'Neither the headmaster nor the prefects were aware of the sudden timetable change.',
      'Neither the headmaster or the prefects were aware of the sudden timetable change.',
      'Neither the headmaster nor the prefects is been aware of the sudden timetable change.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Proximity Concord Rule ("Neither... nor"): When "neither X nor Y" joins a singular noun ("headmaster") and a plural noun ("prefects"), the verb agrees with the closer subject ("prefects" -> "were").',
    primaryVariant: {
      question:
        'Choose the sentence with the CORRECT Grade 7 English spelling and verb tense:',
      options: [
        'Yesterday our Grade 7 class writed a composition about Zaka.',
        'Yesterday our Grade 7 class wrote a composition about Zaka.',
        'Yesterday our Grade 7 class written a composition about Zaka.',
        'Yesterday our Grade 7 class writting a composition about Zaka.',
      ],
      correctIndex: 1,
      trapAutopsy:
        'Grade 7 Irregular Verb: Write -> wrote -> written. "Yesterday" takes simple past tense ("wrote").',
    },
  },
];

export function resolveSideHustle(
  scenario: SideHustleScenario,
  isPrimary: boolean
): ResolvedSideHustle {
  if (!isPrimary) {
    return {
      id: scenario.id,
      title: scenario.title,
      tagline: scenario.tagline,
      locationLabel: scenario.locationLabel,
      stakeCash: scenario.stakeCash,
      rewardCash: scenario.rewardCash,
      rewardRep: scenario.rewardRep,
      disasterStamp: scenario.disasterStamp,
      disasterStory: scenario.disasterStory,
      winStory: scenario.winStory,
      question: scenario.question,
      options: scenario.options,
      correctIndex: scenario.correctIndex,
      trapAutopsy: scenario.trapAutopsy,
    };
  }
  return {
    id: scenario.id,
    title: scenario.title,
    tagline: scenario.tagline,
    locationLabel: scenario.locationLabel,
    stakeCash: scenario.stakeCash,
    rewardCash: scenario.rewardCash,
    rewardRep: scenario.rewardRep,
    disasterStamp: scenario.disasterStamp,
    disasterStory: scenario.disasterStory,
    winStory: scenario.winStory,
    question: scenario.primaryVariant.question,
    options: scenario.primaryVariant.options,
    correctIndex: scenario.primaryVariant.correctIndex,
    trapAutopsy: scenario.primaryVariant.trapAutopsy,
  };
}

export function pickRandomSideHustle(
  isPrimary: boolean,
  excludeIds: string[] = []
): ResolvedSideHustle {
  const pool = SIDE_HUSTLES.filter((s) => !excludeIds.includes(s.id));
  const source = pool.length > 0 ? pool : SIDE_HUSTLES;
  const chosen = source[Math.floor(Math.random() * source.length)];
  return resolveSideHustle(chosen, isPrimary);
}
