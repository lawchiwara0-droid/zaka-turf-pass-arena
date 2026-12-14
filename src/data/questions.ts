import { Question } from '../types/game';

const RAW_BUILTIN_QUESTIONS: Question[] = [
  // ==========================================
  // TRACK 1: O-LEVEL LEARNER (ZIMSEC 4005 / 4003 / 4004)
  // ==========================================
  {
    id: 'ol-1',
    track: 'olevel',
    territoryId: 'jerera',
    subject: 'English 4005 · Prepositions',
    question:
      'Choose the correct preposition: "The headmistress congratulated Chipo ___ winning the Zaka STEM robotics medal."',
    options: ['for', 'on', 'about', 'with'],
    correctIndex: 1,
    trapAutopsy:
      'ZIMSEC Trap: In formal English, "congratulate" always pairs with "on" (or "upon"), never "for". Everyday speech misleads students into picking "for".',
  },
  {
    id: 'ol-2',
    track: 'olevel',
    territoryId: 'danda',
    subject: 'English 4005 · Tenses',
    question:
      '"Neither the Danda girls\' netball captain nor the debate prefects ___ late for morning assembly."',
    options: ['was', 'were', 'is', 'has been'],
    correctIndex: 1,
    trapAutopsy:
      'Proximity Rule Trap: With "neither...nor", the verb agrees with the nearest subject ("the debate prefects" = plural), so "were" is mandatory.',
  },
  {
    id: 'ol-3',
    track: 'olevel',
    territoryId: 'jerera',
    subject: 'English 4005 · Register',
    question:
      'In a formal letter to the Zaka Rural District Council requesting solar study lights, which closing matches "Dear Sir/Madam"?',
    options: ['Yours sincerely,', 'Yours affectionately,', 'Yours faithfully,', 'Best regards,'],
    correctIndex: 2,
    trapAutopsy:
      'Paper 1 Register Trap: When you do not know the recipient\'s name ("Dear Sir/Madam"), always close with "Yours faithfully". "Yours sincerely" is only for named recipients.',
  },
  {
    id: 'ol-4',
    track: 'olevel',
    territoryId: 'bota-govo',
    subject: 'English 4005 · Comprehension Inference',
    question:
      'Passage line: "Nyasha stared at the empty maize crib and tightened her belt without uttering a word." What does this imply?',
    options: [
      'She was preparing to go farming.',
      'She quietly accepted the hardship of hunger.',
      'Her clothes were too loose to walk in.',
      'She was angry at the neighbours.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Literal Reading Trap: "Tightened her belt" alongside an "empty maize crib" is an idiom for enduring scarcity quietly, not fixing clothing.',
  },
  {
    id: 'ol-5',
    track: 'olevel',
    territoryId: 'st-anthonys',
    subject: 'English 4005 · Conditionals',
    question: '"If Rutendo had revised past papers, she ___ the STEM scholarship."',
    options: ['will win', 'would win', 'would have won', 'had won'],
    correctIndex: 2,
    trapAutopsy:
      '3rd Conditional Trap: Past perfect in the "if" clause ("had revised") requires "would have + past participle" in the result clause.',
  },
  {
    id: 'ol-6',
    track: 'olevel',
    territoryId: 'ndanga',
    subject: 'Maths 4004 · Indices & Algebra',
    question: 'Evaluate: 2³ × 2⁻⁵ ÷ 2⁻⁴',
    options: ['2⁻⁶', '4', '2', '1/4'],
    correctIndex: 1,
    trapAutopsy:
      'Sign Law Trap: Add exponents when multiplying (3 + (-5) = -2), then subtract when dividing (-2 - (-4) = +2). 2² = 4, not 2⁻⁶.',
  },
  {
    id: 'ol-7',
    track: 'olevel',
    territoryId: 'panganai',
    subject: 'Maths 4004 · Bearings & Angles',
    question: 'The bearing of Jerera from Danda is 065°. What is the bearing of Danda from Jerera?',
    options: ['115°', '245°', '295°', '025°'],
    correctIndex: 1,
    trapAutopsy:
      'Back-Bearing Trap: Because 065° < 180°, add 180° to reverse the direction: 065° + 180° = 245°. Subtracting from 360° gives the wrong quadrant.',
  },
  {
    id: 'ol-8',
    track: 'olevel',
    territoryId: 'rudhanda',
    subject: 'Maths 4004 · Percentages',
    question: 'After a 20% discount, a solar study lamp costs $24. What was its original price?',
    options: ['$28.80', '$30.00', '$26.40', '$44.00'],
    correctIndex: 1,
    trapAutopsy:
      'Reverse Percentage Trap: Never add 20% of $24 ($28.80)! $24 represents 80% of the original price, so divide 24 ÷ 0.80 = $30.00.',
  },
  {
    id: 'ol-9',
    track: 'olevel',
    territoryId: 'chinorumba',
    subject: 'Maths 4004 · Mensuration',
    question: 'A rectangular garden at Chinorumba has perimeter 34 m and length 10 m. What is its area?',
    options: ['340 m²', '70 m²', '140 m²', '240 m²'],
    correctIndex: 1,
    trapAutopsy:
      'Perimeter-to-Width Trap: Half the perimeter is L + W = 17 m. Width = 17 - 10 = 7 m (not 34 - 10 = 24). Area = 10 × 7 = 70 m².',
  },
  {
    id: 'ol-10',
    track: 'olevel',
    territoryId: 'ndanga',
    subject: 'Science 4003 · Biology',
    question: 'Which blood vessel carries oxygenated blood from the lungs back to the heart?',
    options: ['Pulmonary artery', 'Pulmonary vein', 'Aorta', 'Vena cava'],
    correctIndex: 1,
    trapAutopsy:
      'Vein/Artery Myth Trap: Most veins carry deoxygenated blood, EXCEPT the pulmonary vein, which brings fresh oxygenated blood from lungs to the left atrium.',
  },
  {
    id: 'ol-11',
    track: 'olevel',
    territoryId: 'st-anthonys',
    subject: 'Science 4003 · Chemistry',
    question: 'When Chipo tests a gas in the St. Anthony\'s lab, it relights a glowing wooden splint. Which gas is it?',
    options: ['Hydrogen', 'Carbon dioxide', 'Oxygen', 'Nitrogen'],
    correctIndex: 2,
    trapAutopsy:
      'Lab Gas Test Trap: Hydrogen burns with a "pop" sound using a burning splint; Oxygen relights a GLOWING splint; CO₂ turns limewater milky.',
  },
  {
    id: 'ol-12',
    track: 'olevel',
    territoryId: 'panganai',
    subject: 'Science 4003 · Physics',
    question:
      'Tariro (weight 600 N) runs up Panganai hill steps 4 m high in 8 seconds during athletics training. What is her power output?',
    options: ['2,400 W', '300 W', '1,200 W', '19,200 W'],
    correctIndex: 1,
    trapAutopsy:
      'Work vs Power Trap: Work = Force × Distance = 600 × 4 = 2,400 J. Power = Work ÷ Time = 2,400 ÷ 8 = 300 W. Stopping at 2,400 gives energy, not power!',
  },
  {
    id: 'ol-13',
    track: 'olevel',
    territoryId: 'danda',
    subject: 'English 4005 · Vocabulary',
    question:
      '"Despite the heavy downpour, the Zaka girls\' soccer and debate squad was undeterred." What does "undeterred" mean?',
    options: [
      'Soaked to the bone',
      'Not discouraged from continuing',
      'Delayed by traffic',
      'Unprepared for questions',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Context Clue Trap: "Despite" signals contrast. Even though rain tried to stop them, they were not discouraged ("deter" = discourage).',
  },
  {
    id: 'ol-14',
    track: 'olevel',
    territoryId: 'chinorumba',
    subject: 'Science 4003 · Ecology',
    question: 'Why are legumes like groundnuts rotated with maize in Zaka fields?',
    options: [
      'They shade out all weeds permanently.',
      'Rhizobium bacteria in root nodules fix nitrogen into the soil.',
      'They absorb excess phosphorus from rocks.',
      'They stop rainfall evaporation completely.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Crop Rotation Trap: Legumes do not create nitrogen themselves—Rhizobium bacteria inside their root nodules convert atmospheric nitrogen into nitrates for the next maize crop.',
  },
  {
    id: 'ol-15',
    track: 'olevel',
    territoryId: 'rudhanda',
    subject: 'Science 4003 · Electricity (STEM)',
    question:
      'Chipo and Tino wire a 12 V solar bulb drawing 2 A in their science project. What is the bulb\'s resistance (R = V ÷ I)?',
    options: ['24 Ω', '6 Ω', '14 Ω', '0.16 Ω'],
    correctIndex: 1,
    trapAutopsy:
      'Ohm\'s Law Trap: R = V ÷ I = 12 ÷ 2 = 6 Ω. Multiplying 12 × 2 = 24 calculates electrical power in watts (P = V × I), not resistance!',
  },
  {
    id: 'ol-16',
    track: 'olevel',
    territoryId: 'bota-govo',
    subject: 'Maths 4004 · Speed & Athletics',
    question:
      'Zaka district 400 m sprint champion Vimbai finishes her lap in 50 seconds. What is her average speed in m/s?',
    options: ['8 m/s', '20,000 m/s', '0.125 m/s', '50 m/s'],
    correctIndex: 0,
    trapAutopsy:
      'Formula Inversion Trap: Speed = Distance ÷ Time = 400 ÷ 50 = 8 m/s. Dividing 50 ÷ 400 gives 0.125 s/m, which reverses the formula.',
  },

  // ==========================================
  // TRACK 2: YOUTH HUSTLER / SECOND-CHANCE
  // ==========================================
  {
    id: 'yh-1',
    track: 'hustler',
    territoryId: 'jerera',
    subject: 'Roadrunner Poultry',
    question:
      'Rumbi buys 50 day-old roadrunner chicks at $1.20 each and spends $90 on feed & vaccines. 45 survive and sell at $7 each. What is her net profit?',
    options: ['$315', '$165', '$225', '$150'],
    correctIndex: 1,
    trapAutopsy:
      'Revenue vs Profit Trap: $315 is total sales (45 × $7). Subtract BOTH chicks ($60) and feed ($90) = $150 total cost. Net profit = $315 - $150 = $165.',
  },
  {
    id: 'yh-2',
    track: 'hustler',
    territoryId: 'chinorumba',
    subject: 'Horticulture · Soil pH',
    question:
      'Your Chinorumba tomato plot tests at soil pH 4.6 and leaves show blossom-end rot. What is the smartest fix?',
    options: [
      'Add ammonium nitrate (AN) top-dressing immediately.',
      'Apply agricultural lime to raise pH toward 6.0–6.5.',
      'Flood the beds with borehole water daily.',
      'Spray pure diesel around the stems.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Acid Soil Trap: Ammonium nitrate makes acid soil even MORE acidic! Agricultural lime neutralizes acidity (pH 4.6 → 6.2) and supplies calcium to prevent blossom-end rot.',
  },
  {
    id: 'yh-3',
    track: 'hustler',
    territoryId: 'rudhanda',
    subject: 'EcoCash & Tuckshop Math',
    question:
      'Kuda buys a 24-pack of drinks wholesale for $12.00 and sells each bottle for $0.75. What is his percentage markup on cost?',
    options: ['25%', '50%', '33%', '75%'],
    correctIndex: 1,
    trapAutopsy:
      'Margin vs Markup Trap: Cost per bottle = $12 ÷ 24 = $0.50. Profit per bottle = $0.25. Markup on cost = ($0.25 ÷ $0.50) × 100 = 50% (not 33% margin on selling price).',
  },
  {
    id: 'yh-4',
    track: 'hustler',
    territoryId: 'jerera',
    subject: 'Scam Avoidance',
    question:
      'Someone at Jerera sends an SMS claiming you won a $500 grant and asks for your EcoCash PIN and $10 "processing fee". What do you do?',
    options: [
      'Send the $10 quickly before the offer expires.',
      'Give only the first 2 digits of your PIN to verify.',
      'Block & delete immediately — real prizes never ask for a PIN or fee.',
      'Forward your ID photo and PIN to their WhatsApp.',
    ],
    correctIndex: 2,
    trapAutopsy:
      'Advance-Fee Scam Trap: No legitimate bank, EcoCash agent, or NGO ever asks for your PIN or an upfront fee to unlock money. Sharing a PIN empties your wallet.',
  },
  {
    id: 'yh-5',
    track: 'hustler',
    territoryId: 'panganai',
    subject: 'Solar Installation Basics',
    question:
      'Rumbi wires a 12V 100Ah solar battery for a salon & phone-charging kiosk. Which component MUST sit between the solar panel and the battery?',
    options: [
      'An AC extension cord',
      'A solar charge controller (MPPT/PWM)',
      'A step-up transformer',
      'A bicycle dynamo',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Direct-Wire Burnout Trap: Connecting a solar panel directly to a battery overcharges and ruins cells on sunny afternoons. Always regulate voltage through a charge controller.',
  },
  {
    id: 'yh-6',
    track: 'hustler',
    territoryId: 'danda',
    subject: 'Poultry Biosecurity',
    question:
      'Why do experienced Zaka women poultry co-op farmers place a lime or disinfectant footbath at the fowl-run door?',
    options: [
      'To cool down boots in October',
      'To stop Newcastle disease and germs tracked on shoes',
      'To polish rubber gumboots before market day',
      'To keep snakes away by smell',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Outbreak Trap: One visitor walking in from an infected yard can wipe out an entire flock with Newcastle disease. A simple footbath protects your whole investment.',
  },
  {
    id: 'yh-7',
    track: 'hustler',
    territoryId: 'rudhanda',
    subject: 'Tuckshop Cashflow',
    question:
      'A regular customer asks for $15 grocery credit. Your entire daily working capital is $45 and supplier delivery arrives tomorrow morning. Best move?',
    options: [
      'Give the credit without writing it down.',
      'Politely decline or limit credit so restock cash stays intact.',
      'Close the tuckshop for two days.',
      'Borrow from a loan shark at 40% weekly interest.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Working-Capital Trap: Giving 1/3 of your stock cash as unbacked credit leaves shelves empty when the delivery truck arrives—killing tomorrow\'s sales.',
  },
  {
    id: 'yh-8',
    track: 'hustler',
    territoryId: 'ndanga',
    subject: 'Solar Sizing Math',
    question:
      'A tailoring & solar shop runs three 10W DC bulbs for 5 hours every evening. How many watt-hours (Wh) do the bulbs consume per night?',
    options: ['30 Wh', '150 Wh', '50 Wh', '300 Wh'],
    correctIndex: 1,
    trapAutopsy:
      'Load-Sizing Trap: Total watts = 3 × 10W = 30W. Multiply by 5 hours = 150 Wh. Guessing 30 Wh forgets the hours of runtime!',
  },
  {
    id: 'yh-9',
    track: 'hustler',
    territoryId: 'chinorumba',
    subject: 'Horticulture · Spacing & Water',
    question:
      'In dry Zaka winter months, why is grass mulching around cabbage and covo beds so profitable?',
    options: [
      'It eliminates the need for seeds.',
      'It cuts soil moisture evaporation and suppresses weeds.',
      'It turns sandy soil into clay overnight.',
      'It attracts stalk borers away from maize.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Water-Loss Trap: Bare soil bakes under Masvingo sun and loses up to 50% of irrigation water. Mulching cuts watering labor and keeps roots cool.',
  },
  {
    id: 'yh-10',
    track: 'hustler',
    territoryId: 'st-anthonys',
    subject: 'EcoCash Agent Fee Math',
    question: 'If cashing out $50 incurs a 2.5% charge, how much is the fee deducted?',
    options: ['$2.50', '$1.25', '$0.50', '$5.00'],
    correctIndex: 1,
    trapAutopsy:
      'Percent Decimal Trap: 2.5% = 0.025 (not 0.05 or $2.50 per $50). $50 × 0.025 = $1.25. Always price transaction fees into thin-margin trades!',
  },
  {
    id: 'yh-11',
    track: 'hustler',
    territoryId: 'bota-govo',
    subject: 'Digital Business Safety',
    question:
      'You sell broilers via WhatsApp groups. A buyer sends a blurry screenshot of a bank transfer and sends a runner to collect immediately. What is the rule?',
    options: [
      'Hand over the chickens—screenshots are proof.',
      'Verify actual cleared balance in your own phone/app before releasing stock.',
      'Give half the chickens now and trust the rest.',
      'Turn off mobile data and accept.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Fake-POP Scam Trap: Edited payment screenshots are the #1 market fraud. Never release stock until the SMS/app balance confirms settled funds in your own account.',
  },
  {
    id: 'yh-12',
    track: 'hustler',
    territoryId: 'bota-govo',
    subject: 'Goat & Livestock Care',
    question: 'Why should goats in Zaka be dewormed just before and during the rainy season?',
    options: [
      'Rainwater makes horns grow too fast.',
      'Warm damp grass hatches internal roundworm larvae that cause weight loss.',
      'Deworming replaces all grazing.',
      'It changes goat milk into yoghurt.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Rainy-Season Parasite Trap: Wet pasture explodes worm populations. Waiting until a goat looks skinny ("bottle jaw") means you already lost months of growth.',
  },
  {
    id: 'yh-13',
    track: 'hustler',
    territoryId: 'ndanga',
    subject: 'Women in Agribusiness · Drip Kits',
    question:
      'Rumbi switches from bucket watering to a gravity-fed drip irrigation kit for 200 tomato plants. What is the biggest financial advantage?',
    options: [
      'Tomatoes grow without sunlight.',
      'Water goes straight to roots, cutting water use by up to 50% and boosting yield.',
      'Drip tape turns into fertilizer.',
      'It prevents birds from flying over the garden.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Overhead Splash Trap: Overhead watering wastes water to evaporation and spreads fungal blight on leaves. Drip irrigation saves water and produces cleaner, higher-grade fruit.',
  },
  {
    id: 'yh-14',
    track: 'hustler',
    territoryId: 'danda',
    subject: 'Sports Event Hustle · Budgeting',
    question:
      'At the Zaka Schools Netball & Soccer finals, Kuda and Rumbi sell 80 fruit smoothies at $1.00 each. Ingredients & ice cost $42 and stand fee is $8. Profit?',
    options: ['$80', '$38', '$30', '$50'],
    correctIndex: 2,
    trapAutopsy:
      'Hidden-Fee Trap: Revenue = $80. Total expenses = $42 + $8 = $50 (don\'t forget the $8 stand fee!). Net profit = $80 - $50 = $30.',
  },

  // ==========================================
  // TRACK 3: ZAKA EDUCATOR (STAFFROOM BLITZ)
  // ==========================================
  {
    id: 'ed-1',
    track: 'educator',
    territoryId: 'danda',
    subject: 'High-Speed Grammar',
    question: 'Spot the ONLY grammatically flawless sentence for a Form 4 marking memo:',
    options: [
      'The committee have submitted their report yesterday.',
      'Between you and I, the syllabus is concise.',
      'Scarcely had the invigilator entered when silence fell.',
      'Each of the candidates were given two booklets.',
    ],
    correctIndex: 2,
    trapAutopsy:
      'Staffroom Grammar Trap: "Between" takes object pronoun "me" (not "I"); "Each" is singular ("was"); "Scarcely...when" with inversion ("had the invigilator") is textbook precision.',
  },
  {
    id: 'ed-2',
    track: 'educator',
    territoryId: 'st-anthonys',
    subject: 'Curriculum & Assessment',
    question:
      'In Bloom\'s Taxonomy, asking Form 3 learners to "justify why Zaka farmers prefer drought-tolerant sorghum over late maize" tests which cognitive level?',
    options: ['Remembering', 'Understanding', 'Evaluating', 'Copying'],
    correctIndex: 2,
    trapAutopsy:
      'Assessment Trap: "Define/List" is Remembering; "Explain" is Understanding; weighing evidence to "justify" a decision is Evaluating.',
  },
  {
    id: 'ed-3',
    track: 'educator',
    territoryId: 'ndanga',
    subject: 'General Science Mastery',
    question: 'Why does adding salt to boiling water raise its boiling point slightly?',
    options: [
      'Salt reacts explosively with oxygen.',
      'Solute ions reduce water\'s vapour pressure, requiring higher temperature to boil.',
      'Salt cools the bottom of the pot.',
      'Sodium turns liquid water into steam instantly.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Colligative Trap: Non-volatile solutes lower vapour pressure (boiling-point elevation). It is a physical particle effect, not an exothermic chemical reaction.',
  },
  {
    id: 'ed-4',
    track: 'educator',
    territoryId: 'jerera',
    subject: 'English Nuance',
    question: 'What is the exact difference between "affect" and "effect" in standard academic prose?',
    options: [
      'They are interchangeable in exams.',
      '"Affect" is usually a verb (to influence); "effect" is usually a noun (result).',
      '"Effect" is only used in science.',
      '"Affect" is past tense of "effect".',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Homophone Trap: Remember RAVEN — Remember: Affect = Verb, Effect = Noun (though "effect" as a verb means "to bring about" change).',
  },
  {
    id: 'ed-5',
    track: 'educator',
    territoryId: 'bota-govo',
    subject: 'Zimbabwe History & Civics',
    question:
      'In what year did Great Zimbabwe inspire the national bird emblem adopted at Zimbabwe\'s independence?',
    options: ['1965', '1980', '1991', '1974'],
    correctIndex: 1,
    trapAutopsy:
      'Date Precision Trap: Zimbabwe gained independence on 18 April 1980, adopting the Soapstone Zimbabwe Bird (Hungwe) from Great Zimbabwe in Masvingo Province.',
  },
  {
    id: 'ed-6',
    track: 'educator',
    territoryId: 'st-anthonys',
    subject: 'Maths Pedagogy',
    question: 'A student writes (a + b)² = a² + b². What misconception did they commit?',
    options: [
      'Wrong order of PEMDAS brackets',
      'Freshman\'s Dream — forgetting the middle cross-term 2ab',
      'Dividing by zero',
      'Confusing perimeter with volume',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Algebraic Expansion Trap: (a + b)(a + b) = a² + 2ab + b². Dropping 2ab is the classic error across Form 2–4 classes.',
  },
  {
    id: 'ed-7',
    track: 'educator',
    territoryId: 'rudhanda',
    subject: 'Pedagogy · Competence & Feedback',
    question:
      'What is the primary purpose of continuous diagnostic feedback during a term rather than waiting for November exams?',
    options: [
      'To increase paperwork for the head',
      'To spot learning gaps early and adjust remediation while students can still improve',
      'To rank students on the noticeboard every Friday',
      'To eliminate practical lessons',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Formative Trap: Summative exams measure after teaching ends; diagnostic/formative checks steer instruction in time to rescue struggling learners.',
  },
  {
    id: 'ed-8',
    track: 'educator',
    territoryId: 'chinorumba',
    subject: 'Geography & Climate',
    question: 'Zaka District lies mostly within which Zimbabwean agro-ecological natural regions?',
    options: [
      'Region I only (Eastern Highlands tea belt)',
      'Regions III, IV, and V (semi-intensive to semi-extensive rainfall)',
      'Coastal mangrove zone',
      'Equatorial rainforest belt',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Region Trap: Region I is Nyanga/Chimanimani. Zaka (Masvingo) spans moderate-to-low rainfall zones III, IV, and V—making small grains and conservation agriculture vital.',
  },
  {
    id: 'ed-9',
    track: 'educator',
    territoryId: 'jerera',
    subject: 'Spelling & Usage',
    question: 'Choose the correctly spelled word commonly misspelled in staffroom circulars:',
    options: ['Accomodation', 'Accommodation', 'Acommodation', 'Accommodashion'],
    correctIndex: 1,
    trapAutopsy:
      'Double-Letter Trap: "Accommodation" has TWO c\'s and TWO m\'s — big enough to accommodate two couples!',
  },
  {
    id: 'ed-10',
    track: 'educator',
    territoryId: 'panganai',
    subject: 'Physics & Astronomy',
    question: 'Why do we experience seasons (summer vs winter) in Zimbabwe?',
    options: [
      'Earth moves dramatically closer to the Sun in December.',
      'Earth\'s axis is tilted at 23.5°, changing sunlight angle and day length.',
      'The Moon blocks solar heat in June.',
      'Ocean currents reverse direction every July.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Distance Myth Trap: Earth is actually slightly closer to the Sun in January, yet Northern Hemisphere has winter—axial tilt (23.5°), not orbital distance, drives seasons.',
  },
  {
    id: 'ed-11',
    track: 'educator',
    territoryId: 'danda',
    subject: 'Girls in STEM & Classroom Equity',
    question:
      'Madam Moyo notices girls hesitate to volunteer in Form 3 Physics practicals. Which classroom practice builds equal STEM leadership fastest?',
    options: [
      'Assign girls to note-taking while boys handle apparatus.',
      'Rotate hands-on apparatus roles and use Think-Pair-Share so every girl and boy leads experiments.',
      'Skip practicals for the whole term.',
      'Seat girls at the back of the lab.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Role-Stereotype Trap: Relegating girls to "secretaries" in group labs widens the STEM confidence gap. Rotating hands-on leadership unlocks equal mastery.',
  },
  {
    id: 'ed-12',
    track: 'educator',
    territoryId: 'panganai',
    subject: 'Chemistry · Acids & Bases',
    question: 'What colour does universal indicator turn in a strong alkali such as concentrated sodium hydroxide?',
    options: ['Red', 'Yellow', 'Dark purple / violet', 'Bright orange'],
    correctIndex: 2,
    trapAutopsy:
      'Litmus vs Universal Trap: Litmus turns blue in alkali, whereas Universal Indicator goes green (neutral pH 7) → blue (weak alkali) → deep violet/purple (pH 13–14).',
  },
  {
    id: 'ed-13',
    track: 'educator',
    territoryId: 'rudhanda',
    subject: 'School Sports & Leadership',
    question:
      'Coach Sir Ncube and Madam Moyo prepare both girls\' netball and boys\' football squads for Zaka District finals. Why is hydration before thirst critical?',
    options: [
      'Water makes shoes heavier.',
      'By the time an athlete feels thirsty, mild dehydration has already slowed reaction speed and stamina.',
      'Drinking water only matters in winter.',
      'Thirst increases muscle strength.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Sports Science Trap: Thirst lags behind fluid loss. Scheduled water breaks keep concentration sharp in the second half under Masvingo afternoon heat.',
  },

  // ==========================================
  // TRACK 4: PARENT / WARD ELDER (HERITAGE & WISDOM)
  // ==========================================
  {
    id: 'el-1',
    track: 'elder',
    territoryId: 'jerera',
    subject: 'ChiShona Tsumo (Proverbs)',
    question: 'Pedzisa tsumo iyi: "Chara chimwe ___"',
    options: [
      'hachitswanyi inda.',
      'chinotema muti.',
      'hachina simba rekumhanya.',
      'chinodya sadza.',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Tsika & Tsumo: "Chara chimwe hachitswanyi inda" (One finger cannot crush a louse) teaches unity—mothers, fathers, teachers, and youth must pull together!',
  },
  {
    id: 'el-2',
    track: 'elder',
    territoryId: 'rudhanda',
    subject: 'ChiShona Tsumo (Proverbs)',
    question: 'Chii chinoreva tsumo yekuti "Kandiro kanoenda kunobva kamwe"?',
    options: [
      'Ndima dzese dzinoda mvura.',
      'Kudyidzana nekubatsirana kunoita kuti vanhu varambe vachigarisana.',
      'Usapa munhu chikafu kana asingashandi.',
      'Midziyo yemumba inofanira kugara yakachena.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Tsumo Meaning: A small plate goes where another plate comes from—mutual kindness and reciprocity keep a village strong.',
  },
  {
    id: 'el-3',
    track: 'elder',
    territoryId: 'st-anthonys',
    subject: 'ChiShona Tsumo (Proverbs)',
    question: 'Kana Ambuya Mai Shingi vachiti "Mwana washe muranda kumwe", vari kudzidzisei?',
    options: [
      'Kuzvikudza nekutonga vamwe',
      'Kuzvininipisa nekuremekedza vanhu kwese kwaunoenda',
      'Kusatya mitemo yenzira',
      'Kusiya chikoro uchangotanga',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Humility Wisdom: "Mwana washe muranda kumwe" reminds every young person that even royalty at home must show humility and respect abroad.',
  },
  {
    id: 'el-4',
    track: 'elder',
    territoryId: 'chinorumba',
    subject: 'Masvingo & Zaka Geography',
    question: 'Which major river system drains Zaka\'s southern/eastern catchment toward the Lowveld?',
    options: ['Zambezi River', 'Chiredzi / Runde system', 'Limpopo River directly at Jerera', 'Nile River'],
    correctIndex: 1,
    trapAutopsy:
      'Geography Trap: Zaka lies in Masvingo Province; its seasonal rivers (like Chivaka/Chiredzi) feed the Runde-Save catchment toward Chiredzi, not the Zambezi in the north.',
  },
  {
    id: 'el-5',
    track: 'elder',
    territoryId: 'jerera',
    subject: 'Zaka Heritage & Landmarks',
    question: 'What is the main administrative and commercial growth point serving Zaka District?',
    options: ['Gutu-Mpandawana', 'Jerera', 'Ngundu', 'Nyika'],
    correctIndex: 1,
    trapAutopsy:
      'District Map Trap: Gutu-Mpandawana is Gutu District, Nyika is Bikita, Ngundu is Chivi. Jerera is Zaka District\'s central growth point!',
  },
  {
    id: 'el-6',
    track: 'elder',
    territoryId: 'panganai',
    subject: 'Household Budgeting',
    question:
      'Mai Shingi and Baba Farai earn $180 after selling groundnuts. School fees due next week are $95, seed & inputs $45, food & essentials $40. Safest priority?',
    options: [
      'Spend $100 on luxuries first, then borrow for fees.',
      'Ring-fence $95 fees + $45 seed + $40 essentials before any non-essential spend.',
      'Put all $180 into a single risky bet.',
      'Wait until schools close to buy next season\'s seed.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Harvest-Flush Trap: Harvest cash disappears fast if fees and next season\'s seed aren\'t set aside on Day 1. Locking priorities first protects the whole family.',
  },
  {
    id: 'el-7',
    track: 'elder',
    territoryId: 'bota-govo',
    subject: 'Civic & Community Wisdom',
    question: 'Why does the "Zunde raMambo" (Chief\'s Granary) tradition matter in rural wards?',
    options: [
      'It is only a dancing competition.',
      'Community members farm a shared field to feed orphans, elders, and vulnerable families in lean months.',
      'It taxes travelers at roadblocks.',
      'It bans modern maize varieties.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Heritage Trap: Zunde raMambo is an indigenous social safety net—shared labour building food security for widows, orphans, and elders.',
  },
  {
    id: 'el-8',
    track: 'elder',
    territoryId: 'ndanga',
    subject: 'ChiShona Tsumo (Proverbs)',
    question: 'Tsanangura tsumo iyi: "Chembere mukadzi hazvienzani nekurara mugota."',
    options: [
      'Vakwegura havakwanisi kubika.',
      'Chinhu chidiki kana chisina kunaka zvakanyanya chiri nani pane kushaya zvachose.',
      'Varume vose vanofanira kugara mudhorobha.',
      'Kuchema hakupedzi nzara.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Wisdom Trap: Having modest means or support beats having nothing at all—appreciate and build from what you have ("Half a loaf is better than none").',
  },
  {
    id: 'el-9',
    track: 'elder',
    territoryId: 'danda',
    subject: 'Equal Education for Daughters & Sons',
    question:
      'A ward parent wants both their daughter Chipo and son Tino to pass O-Level Maths and Science. What helps MOST at home?',
    options: [
      'Giving household chores only to the daughter until 10 PM.',
      'Sharing chores fairly and giving both children a quiet 1-hour lamp-lit study slot daily.',
      'Taking away science revision books.',
      'Comparing them negatively to neighbours every morning.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Chore-Burden Trap: Overloading girls with late-night chores cuts study time and hurts ZIMSEC passes. Sharing home chores fairly lifts both daughters and sons!',
  },
  {
    id: 'el-10',
    track: 'elder',
    territoryId: 'bota-govo',
    subject: 'Masvingo & Zimbabwe Heritage',
    question: 'The name "Dzimbabwe" (from which Zimbabwe comes) translates from ChiShona to:',
    options: [
      'Land of deep rivers',
      'Houses of stone (Dzimba dza mabwe)',
      'Valley of green grass',
      'Mountain of copper',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Etymology Trap: "Dzimba dza mabwe" means Houses of Stone—honouring the dry-stone granite walls of Great Zimbabwe built without mortar.',
  },
  {
    id: 'el-11',
    track: 'elder',
    territoryId: 'ndanga',
    subject: 'Health & Civic Care',
    question:
      'During rainy months, why do Ndanga clinic nurses urge households to clear stagnant water in old tins and tyres?',
    options: [
      'To improve cell phone signal',
      'To destroy mosquito breeding sites and reduce malaria risk',
      'To make yards look wider for bicycles',
      'To attract more rain clouds',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Prevention Trap: Still water inside discarded tyres and tins breeds Anopheles mosquitoes within days. Clearing standing water saves clinic trips and lives.',
  },
  {
    id: 'el-12',
    track: 'elder',
    territoryId: 'panganai',
    subject: 'ChiShona Tsumo (Proverbs)',
    question: 'Pedzisa tsumo iyi: "Kugocha kunoda kwaamai, kwemwana ___"',
    options: [
      'kunodzima moto.',
      'kunoziva nyama.',
      'kunopa vanhu mufaro.',
      'kunotora nguva refu.',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Tsumo Wisdom: "Kugocha kunoda kwaamai, kwemwana kunodzima moto" warns against impatience or rushing tasks—guidance and experience prevent spoiling the work.',
  },
  {
    id: 'el-13',
    track: 'elder',
    territoryId: 'chinorumba',
    subject: 'Ward Leadership · Women & Co-ops',
    question:
      'Why do Zaka wards elect both women and men onto school development (SDC) and irrigation committees?',
    options: [
      'To make meetings longer',
      'Women manage household food, water, and school needs daily—their leadership improves decisions for everyone.',
      'Only men understand budgets',
      'Committees never discuss school fees',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Inclusion Trap: Decisions about water points, clinics, and school levies succeed best when mothers, fathers, youth, and elders hold equal voice.',
  },

  // ==========================================
  // TRACK 5: JUNIOR SCHOLAR (GRADE 7 ZIMSEC) — 44 QUESTIONS
  // ==========================================
  // --- GRADE 7 ENGLISH (11 Questions) ---
  {
    id: 'g7-eng-1',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 English · Spelling',
    question: 'Choose the correctly spelt word to complete: "The Grade 7 class visited Great Zimbabwe for their ___."',
    options: ['excursion', 'excurtion', 'excurshun', 'ekscursion'],
    correctIndex: 0,
    trapAutopsy:
      'Spelling Trap: "Excursion" ends with "-sion", not "-tion" or "-shun". Sounding out "ex-cur-sion" helps remember the "s".',
  },
  {
    id: 'g7-eng-2',
    track: 'primary',
    territoryId: 'danda',
    subject: 'Grade 7 English · Spelling',
    question: 'Which word is spelt CORRECTLY?',
    options: ['acommodation', 'accommodation', 'accomodation', 'accommadation'],
    correctIndex: 1,
    trapAutopsy:
      'Double-Letter Trap: "Accommodation" has double C and double M ("cc" and "mm"). A classic ZIMSEC Grade 7 Paper 1 test!',
  },
  {
    id: 'g7-eng-3',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'Grade 7 English · Spelling',
    question: 'Pick the correctly spelt word: "It is ___ to boil river water before drinking."',
    options: ['neccessary', 'nesessary', 'necessary', 'necesary'],
    correctIndex: 2,
    trapAutopsy:
      'Shirt Rule: "Necessary" has ONE collar (one C) and TWO sleeves (double S): ne-c-e-ss-ary.',
  },
  {
    id: 'g7-eng-4',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 English · Tenses',
    question: 'Choose the correct verb form: "Tadiwa ___ all her Grade 7 Maths homework before supper yesterday."',
    options: ['finishes', 'finished', 'will finish', 'finishing'],
    correctIndex: 1,
    trapAutopsy:
      'Time-Marker Trap: The word "yesterday" signals Past Simple tense, so "finished" is required.',
  },
  {
    id: 'g7-eng-5',
    track: 'primary',
    territoryId: 'danda',
    subject: 'Grade 7 English · Tenses',
    question: '"Every morning, Anesu and his sister ___ to Jerera Primary together."',
    options: ['walks', 'walked', 'walk', 'walking'],
    correctIndex: 2,
    trapAutopsy:
      'Subject-Verb Trap: "Anesu and his sister" is plural, and "every morning" shows a daily habit (Present Simple), so use "walk" without -s.',
  },
  {
    id: 'g7-eng-6',
    track: 'primary',
    territoryId: 'st-anthonys',
    subject: 'Grade 7 English · Tenses',
    question: '"Look! The school bus ___ at the Ndanga turn-off right now."',
    options: ['stops', 'is stopping', 'stopped', 'has stop'],
    correctIndex: 1,
    trapAutopsy:
      'Continuous Action Trap: "Look!" and "right now" tell us the action is happening at this exact moment—use Present Continuous ("is stopping").',
  },
  {
    id: 'g7-eng-7',
    track: 'primary',
    territoryId: 'rudhanda',
    subject: 'Grade 7 English · Opposites',
    question: 'What is the opposite (antonym) of "generous" in: "Ambuya was generous with her ripe mangoes"?',
    options: ['kind', 'stingy', 'cheerful', 'hungry'],
    correctIndex: 1,
    trapAutopsy:
      'Synonym vs Antonym Trap: "Kind" means the same as generous. The opposite of sharing freely is "stingy" (or mean).',
  },
  {
    id: 'g7-eng-8',
    track: 'primary',
    territoryId: 'panganai',
    subject: 'Grade 7 English · Opposites',
    question: 'Choose the opposite of "ancient": "The elders showed us ancient rock paintings near Panganai."',
    options: ['old', 'modern', 'broken', 'tall'],
    correctIndex: 1,
    trapAutopsy:
      'Meaning Trap: "Ancient" means very old from long ago; its exact opposite is "modern" (recent/new).',
  },
  {
    id: 'g7-eng-9',
    track: 'primary',
    territoryId: 'chinorumba',
    subject: 'Grade 7 English · Opposites',
    question: 'What is the opposite of "ascend" when climbing Ndanga Hill?',
    options: ['climb', 'rise', 'descend', 'jump'],
    correctIndex: 2,
    trapAutopsy:
      'Word Pair Trap: "Ascend" means to go up; "descend" means to go down.',
  },
  {
    id: 'g7-eng-10',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'Grade 7 English · Comprehension',
    question:
      'Read: "Although the morning sky was dark with clouds, Tadiwa packed her sunhat because she knew Zaka weather changes quickly." Why did she pack a sunhat?',
    options: [
      'She thought it would snow.',
      'She knew the clouds could clear into hot sunshine later.',
      'Her sunhat was an umbrella.',
      'She forgot her jersey at home.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Inference Trap: She anticipated sunny weather later in the day despite the cloudy morning.',
  },
  {
    id: 'g7-eng-11',
    track: 'primary',
    territoryId: 'st-anthonys',
    subject: 'Grade 7 English · Comprehension',
    question:
      'Read: "After winning the Zaka quiz trophy, Anesu thanked his team first before lifting the cup." What quality did Anesu show?',
    options: ['selfishness', 'humility and teamwork', 'impatience', 'fear'],
    correctIndex: 1,
    trapAutopsy:
      'Character Trait Trap: Thanking teammates before celebrating yourself demonstrates humility and teamwork.',
  },

  // --- GRADE 7 MATHEMATICS (11 Questions) ---
  {
    id: 'g7-math-1',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 Maths · Fractions',
    question: 'Simplify: 3/4 + 1/8',
    options: ['4/12', '7/8', '4/8', '5/8'],
    correctIndex: 1,
    trapAutopsy:
      'Denominator Trap: Never add top and bottom directly (4/12)! Convert 3/4 to 6/8 first, then 6/8 + 1/8 = 7/8.',
  },
  {
    id: 'g7-math-2',
    track: 'primary',
    territoryId: 'danda',
    subject: 'Grade 7 Maths · Fractions',
    question: 'There are 36 learners in Grade 7B at Danda Primary. 2/3 of them passed the practice test on the first try. How many learners passed?',
    options: ['12', '18', '24', '27'],
    correctIndex: 2,
    trapAutopsy:
      'Step-by-Step Trap: First find 1/3 of 36 (36 ÷ 3 = 12), then multiply by 2: 12 × 2 = 24 learners.',
  },
  {
    id: 'g7-math-3',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'Grade 7 Maths · Percentages',
    question: 'Express the fraction 3/5 as a percentage.',
    options: ['35%', '53%', '60%', '75%'],
    correctIndex: 2,
    trapAutopsy:
      'Digit-Join Trap: 3/5 is not 35%! Multiply (3 ÷ 5) × 100% = 0.6 × 100% = 60%.',
  },
  {
    id: 'g7-math-4',
    track: 'primary',
    territoryId: 'st-anthonys',
    subject: 'Grade 7 Maths · Percentages',
    question: 'A school satchel costs $20 at Jerera. During a back-to-school sale, there is a 25% discount. How much do you pay?',
    options: ['$5', '$15', '$17.50', '$25'],
    correctIndex: 1,
    trapAutopsy:
      'Discount Subtraction Trap: 25% of $20 is $5 (that is the discount saved, not the final price). Subtract: $20 - $5 = $15.',
  },
  {
    id: 'g7-math-5',
    track: 'primary',
    territoryId: 'rudhanda',
    subject: 'Grade 7 Maths · Perimeter & Area',
    question: 'A square school vegetable bed has side length 9 m. What is its perimeter?',
    options: ['81 m', '18 m', '36 m', '27 m'],
    correctIndex: 2,
    trapAutopsy:
      'Area vs Perimeter Trap: 9 × 9 = 81 m² is the AREA. Perimeter is the distance all around the 4 equal sides: 4 × 9 = 36 m.',
  },
  {
    id: 'g7-math-6',
    track: 'primary',
    territoryId: 'panganai',
    subject: 'Grade 7 Maths · Perimeter & Area',
    question: 'A rectangular classroom floor at Panganai Primary is 12 m long and 8 m wide. What is its area?',
    options: ['20 m²', '40 m²', '96 m²', '80 m²'],
    correctIndex: 2,
    trapAutopsy:
      'Formula Trap: Area of a rectangle = Length × Width = 12 m × 8 m = 96 m². (40 m is the perimeter.)',
  },
  {
    id: 'g7-math-7',
    track: 'primary',
    territoryId: 'chinorumba',
    subject: 'Grade 7 Maths · Time',
    question: 'Grade 7 lessons start at 07:30 and break time starts at 10:15. How long is the morning session?',
    options: ['2 hours 15 minutes', '2 hours 45 minutes', '3 hours 15 minutes', '3 hours 45 minutes'],
    correctIndex: 1,
    trapAutopsy:
      'Base-60 Time Trap: From 07:30 to 09:30 is 2 hours. From 09:30 to 10:15 is 45 minutes (30 mins to 10:00 + 15 mins). Total = 2 h 45 min.',
  },
  {
    id: 'g7-math-8',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'Grade 7 Maths · Time',
    question: 'Convert 3:40 p.m. into 24-hour clock notation.',
    options: ['03:40', '13:40', '15:40', '17:40'],
    correctIndex: 2,
    trapAutopsy:
      '24-Hour Clock Rule: For afternoon ("p.m.") hours from 1:00 p.m. onward, add 12 to the hours: 3 + 12 = 15, giving 15:40.',
  },
  {
    id: 'g7-math-9',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 Maths · Word Problems',
    question: 'Anesu buys 4 exercise books at $0.75 each and pays with a $5 note. How much change should he get?',
    options: ['$2.00', '$3.00', '$2.25', '$1.50'],
    correctIndex: 0,
    trapAutopsy:
      'Two-Step Word Problem: 4 × $0.75 = $3.00 spent. Change = $5.00 - $3.00 = $2.00.',
  },
  {
    id: 'g7-math-10',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'Grade 7 Maths · Word Problems',
    question: 'A farmer packs 144 eggs equally into crates holding 12 eggs each. How many full crates does she get?',
    options: ['10', '11', '12', '14'],
    correctIndex: 2,
    trapAutopsy:
      'Division Fact: 144 ÷ 12 = 12 crates (because 12 × 12 = 144).',
  },
  {
    id: 'g7-math-11',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'Grade 7 Maths · Word Problems',
    question: 'Tadiwa reads 18 pages every day for 5 days, and 10 pages on Saturday. How many pages did she read in total?',
    options: ['90', '100', '80', '110'],
    correctIndex: 1,
    trapAutopsy:
      'Order of Operations: First multiply 18 × 5 = 90 pages, then add Saturday\'s 10 pages: 90 + 10 = 100 pages.',
  },

  // --- GRADE 7 GENERAL PAPER (11 Questions) ---
  {
    id: 'g7-gp-1',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'General Paper · National Symbols',
    question: 'On the Zimbabwean national flag, what does the green stripe represent?',
    options: [
      'Minerals found underground',
      'Vegetation and agriculture (farming)',
      'Peace and unity',
      'Blood shed during the liberation struggle',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Flag Colors Trap: Green = vegetation & agriculture; Yellow = minerals; Red = blood shed in the struggle; Black = black majority; White = peace.',
  },
  {
    id: 'g7-gp-2',
    track: 'primary',
    territoryId: 'danda',
    subject: 'General Paper · National Symbols',
    question: 'Which stone carving found at Great Zimbabwe appears as Zimbabwe\'s national emblem on the flag and coat of arms?',
    options: [
      'The Zambezi Fish Eagle',
      'The Soapstone Zimbabwe Bird',
      'The Nyanga Crowned Crane',
      'The Matobo Sable Antelope',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Heritage Fact: The Soapstone Zimbabwe Bird (Hungwe) carved at Great Zimbabwe is our iconic national emblem.',
  },
  {
    id: 'g7-gp-3',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'General Paper · National Symbols',
    question: 'What is the title of Zimbabwe\'s National Anthem?',
    options: [
      'Ishe Komborera Africa',
      'Simudzai Mureza wedu weZimbabwe',
      'Nyika Yedu yeMasvingo',
      'Zimbabwe Nyika Yakanaka',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Anthem Trap: "Simudzai Mureza wedu weZimbabwe" (English: "Blessed be the land of Zimbabwe") is our official National Anthem, adopted in 1994.',
  },
  {
    id: 'g7-gp-4',
    track: 'primary',
    territoryId: 'st-anthonys',
    subject: 'General Paper · Zimbabwe Civics',
    question: 'Which local body maintains feeder roads, clinics, and water boreholes across Zaka District?',
    options: [
      'Zaka Rural District Council (RDC)',
      'The Supreme Court',
      'Air Zimbabwe',
      'A school prefect team',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Local Government Rule: Rural District Councils (like Zaka RDC) provide local community services including feeder roads, clinics, and water points.',
  },
  {
    id: 'g7-gp-5',
    track: 'primary',
    territoryId: 'rudhanda',
    subject: 'General Paper · Zimbabwe Civics',
    question: 'In Zimbabwe, which branch of government makes and passes national laws (Acts)?',
    options: ['The Police Service', 'Parliament', 'School Development Committees', 'Bus operators'],
    correctIndex: 1,
    trapAutopsy:
      'Civics Trap: Parliament (National Assembly & Senate) makes laws; the Executive carries them out; the Judiciary (courts) interprets laws.',
  },
  {
    id: 'g7-gp-6',
    track: 'primary',
    territoryId: 'panganai',
    subject: 'General Paper · Zimbabwe Civics',
    question: 'Every child has the right to education. Which responsibility goes directly with that right?',
    options: [
      'Ignoring teachers and homework',
      'Attending school regularly, respecting others, and caring for school books',
      'Damaging classroom desks',
      'Refusing to share school taps',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Rights & Responsibilities: Every right carries a matching duty—attending school, studying, and caring for shared school property.',
  },
  {
    id: 'g7-gp-7',
    track: 'primary',
    territoryId: 'chinorumba',
    subject: 'General Paper · Hygiene & Health',
    question: 'Why should learners wash their hands with soap and clean running water after using the Blair toilet and before eating?',
    options: [
      'To cool their fingers down',
      'To remove invisible germs that cause cholera, typhoid, and diarrhoea',
      'To make soap finish faster',
      'To stop nails from growing',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Hygiene Fact: Soap and clean running water break down germs and stop diarrhoeal diseases like cholera and typhoid from entering the body.',
  },
  {
    id: 'g7-gp-8',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'General Paper · Hygiene & Health',
    question: 'What is the correct home-made Salt and Sugar Solution (SSS) recipe taught in Zimbabwe for dehydration?',
    options: [
      '1 litre of clean boiled/safe water + 6 level teaspoons of sugar + half a level teaspoon of salt',
      '1 cup of water + 6 spoons of salt',
      '1 litre of river water + 2 spoons of cooking oil',
      'Warm tea with 4 spoons of salt',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Life-Saving Recipe Trap: Too much salt makes dehydration worse! Always use 1 litre safe water, 6 level teaspoons sugar, and only 1/2 level teaspoon salt.',
  },
  {
    id: 'g7-gp-9',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'General Paper · Wildlife & Nature',
    question: 'Which five animals are known as Zimbabwe\'s "Big Five" wildlife attractions?',
    options: [
      'Lion, Leopard, Elephant, Buffalo, Rhinoceros',
      'Zebra, Giraffe, Hippo, Baboon, Hare',
      'Lion, Cheetah, Zebra, Crocodile, Eagle',
      'Elephant, Impala, Kudu, Warthog, Ostrich',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Wildlife Trap: The "Big Five" are Lion, Leopard, Elephant, Cape Buffalo, and Rhinoceros (named historically by conservationists and safari trackers).',
  },
  {
    id: 'g7-gp-10',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'General Paper · Wildlife & Nature',
    question: 'Why is the scaly pangolin strictly protected by Zimbabwe\'s wildlife laws?',
    options: [
      'It damages maize crops.',
      'It is endangered due to illegal poaching and helps control ants and termites.',
      'It lives in deep ocean water.',
      'It is the fastest bird in Zaka.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Conservation Rule: Pangolins are critically threatened by illegal trafficking. Protecting them preserves biodiversity and keeps termite populations balanced.',
  },
  {
    id: 'g7-gp-11',
    track: 'primary',
    territoryId: 'chinorumba',
    subject: 'General Paper · Wildlife & Nature',
    question: 'Which major national park in western Zimbabwe is famous for massive elephant herds?',
    options: ['Nyanga National Park', 'Hwange National Park', 'Chimanimani Park', 'Chinhoyi Caves'],
    correctIndex: 1,
    trapAutopsy:
      'Geography Fact: Hwange National Park in Matabeleland North is Zimbabwe\'s largest game reserve and home to one of Africa\'s largest elephant populations.',
  },

  // --- GRADE 7 CHISHONA (11 Questions) ---
  {
    id: 'g7-sho-1',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Sarudza nyaudzosingwi yakakodzera: "Mvura yakanaya zvikuru, mbatya dzake ndokuti ___ kunyorova."',
    options: ['tuzu', 'nyakata', 'ngwee', 'tande'],
    correctIndex: 1,
    trapAutopsy:
      'Nyaudzosingwi: "Nyakata" inoreva kunyorova zvakanyanya nemvura. "Ngwee" kuchena; "tuzu" kutarisa wakashama.',
  },
  {
    id: 'g7-sho-2',
    track: 'primary',
    territoryId: 'danda',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Pedzisa chirevo ichi: "Mudzidzisi paakapinda mukirasi, vana vese vakati ___ kunyarara."',
    options: ['zii', 'dhii', 'kwindi', 'bha'],
    correctIndex: 0,
    trapAutopsy:
      'Nyaudzosingwi: "Zii" (kana "nyarara zii") inoreva runyararo rwuzere pasina ruzha.',
  },
  {
    id: 'g7-sho-3',
    track: 'primary',
    territoryId: 'ndanga',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Sarudza nyaudzosingwi inoreva kupera simba kana kuneta zvikuru: "Anesu akasvika kumba akati ___ nokuneta."',
    options: ['rukutu', 'tuzu', 'mhaa', 'svuu'],
    correctIndex: 0,
    trapAutopsy:
      'Nyaudzosingwi: "Rukutu" inoratidza munhu aneta zvakanyanya kana apera simba.',
  },
  {
    id: 'g7-sho-4',
    track: 'primary',
    territoryId: 'st-anthonys',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Chii chinorehwa nenyaudzosingwi yokuti "mbuu"?',
    options: ['kusviba zvikuru', 'kuchena zvikuru', 'kufamba uchimhanya', 'kudya nekukasika'],
    correctIndex: 1,
    trapAutopsy:
      'Nyaudzosingwi: "Mbuu" (kana "chena mbuu") inoreva kuchena kwakachena zvakakwana sehembe dzakachapwa zvakanaka.',
  },
  {
    id: 'g7-sho-5',
    track: 'primary',
    territoryId: 'rudhanda',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Pedzisa tsumo iyi: "Chara chimwe ___"',
    options: [
      'hachitswanyi inda.',
      'chinotema muti.',
      'chinokura mangwana.',
      'hachidyi sadza.',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Tsumo yeGrade 7: "Chara chimwe hachitswanyi inda" inodzidzisa kukosha kwekubatana nekubatsirana pachikoro nemumusha.',
  },
  {
    id: 'g7-sho-6',
    track: 'primary',
    territoryId: 'panganai',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Pedzisa tsumo iyi: "Kure kwegava ___"',
    options: [
      'ndokune mvura.',
      'ndokusina mutsubvu.',
      'ndokune sora.',
      'ndokune vanhu.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Tsumo: "Kure kwegava ndokusina mutsubvu" inoreva kuti munhu anoshanda nesimba kusvika paanoda zvaanoshuvira, zvisinei nekure.',
  },
  {
    id: 'g7-sho-7',
    track: 'primary',
    territoryId: 'chinorumba',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Tsumo yokuti "Rume rimwe harikombi churu" inotidzidzisei?',
    options: [
      'Munhu mumwe haafaniri kutaura.',
      'Basa guru rinoda kubatana kwevanhu vakawanda.',
      'Zvuru zvinogara shumba.',
      'Varume havadyi hwahwa.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Zvinorehwa neTsumo: Munhu mumwe chete haagoni kukomba churu—kubatana (teamwork) kunoita kuti mabasa makuru abudirire.',
  },
  {
    id: 'g7-sho-8',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Pedzisa tsumo iyi: "Chawawana batisisa, mudzimu ___"',
    options: ['haupe kaviri.', 'unouya mangwana.', 'unoda nyama.', 'hauoneki.'],
    correctIndex: 0,
    trapAutopsy:
      'Tsumo: "Chawawana batisisa, mudzimu haupe kaviri" inokurudzira kuchengetedza mikana nezvakanaka zvawawana.',
  },
  {
    id: 'g7-sho-9',
    track: 'primary',
    territoryId: 'jerera',
    subject: 'ChiShona Grade 7 · Uzhinji (Plurals)',
    question: 'Ipa uzhinji hwezita rokuti "rwizi" (river):',
    options: ['marwizi', 'nzizi', 'zvirwizi', 'varwizi'],
    correctIndex: 1,
    trapAutopsy:
      'Mupanda 11 -> 10 Trap: Mazita akaita sa"rwizi" (ru-izi) anoita "nzizi" muuzhinji, kwete "marwizi".',
  },
  {
    id: 'g7-sho-10',
    track: 'primary',
    territoryId: 'danda',
    subject: 'ChiShona Grade 7 · Uzhinji (Plurals)',
    question: 'Uzhinji hwezita rokuti "badza" (hoe) ndihwo hupi?',
    options: ['mabadza', 'mapadza', 'zvibadza', 'vabadza'],
    correctIndex: 1,
    trapAutopsy:
      'Shanduko yeB -> P: "Badza" muuzhinji rinoita "mapadza" (kwete mabadza). Saizvozvo "banga -> mapanga".',
  },
  {
    id: 'g7-sho-11',
    track: 'primary',
    territoryId: 'bota-govo',
    subject: 'ChiShona Grade 7 · Uzhinji (Plurals)',
    question: 'Ipa uzhinji hwezita rokuti "mwana":',
    options: ['vamwana', 'mamwana', 'vana', 'zvimwana'],
    correctIndex: 2,
    trapAutopsy:
      'Mupanda 1 -> 2: "Mwana" (mu-ana) muuzhinji anova "vana" (va-ana).',
  },

  // --- DEDICATED GRADE 7 PACK 2 (30 Questions: English 8, Maths 8, General Paper 7, ChiShona 7) ---
  // Grade 7 English (8 Questions: opposites, tenses, spelling, punctuation)
  {
    id: 'g7-pack2-1',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 English · Punctuation',
    question: 'Which sentence uses punctuation marks CORRECTLY?',
    options: [
      'Did Tadiwa visit jerera library yesterday.',
      'Did Tadiwa visit Jerera Library yesterday?',
      'Did tadiwa visit Jerera library yesterday!',
      'did Tadiwa visit Jerera Library yesterday?',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Capital Letters & Question Mark: Start sentences and proper nouns (Tadiwa, Jerera Library) with capital letters, and end a direct question with "?".',
  },
  {
    id: 'g7-pack2-2',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'danda',
    subject: 'Grade 7 English · Punctuation',
    question: 'Choose the sentence with the apostrophe used correctly to show ownership:',
    options: [
      'The boys satchel fell near the netball court.',
      'The boy\'s satchel fell near the netball court.',
      'The boys\'s satchel fell near the netball court.',
      'The boy satchel\'s fell near the netball court.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Possessive Apostrophe: For one boy owning one satchel, write "boy\'s satchel".',
  },
  {
    id: 'g7-pack2-3',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'ndanga',
    subject: 'Grade 7 English · Spelling',
    question: 'Choose the correctly spelt word to complete: "The Grade 7 learners sang the national anthem at ___."',
    options: ['asembly', 'assambly', 'assembly', 'assembry'],
    correctIndex: 2,
    trapAutopsy:
      'Spelling Check: "Assembly" has double "s" and ends with "-ly": a-ss-e-m-b-l-y.',
  },
  {
    id: 'g7-pack2-4',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'st-anthonys',
    subject: 'Grade 7 English · Spelling',
    question: 'Pick the word spelt CORRECTLY:',
    options: ['Febuary', 'February', 'Februery', 'Febrary'],
    correctIndex: 1,
    trapAutopsy:
      'Silent "r" Trap: "February" keeps its first "r" right after "Feb": Feb-ru-ary.',
  },
  {
    id: 'g7-pack2-5',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'rudhanda',
    subject: 'Grade 7 English · Tenses',
    question: '"Tomorrow morning, our primary school choir ___ at the Zaka hall."',
    options: ['sang', 'will sing', 'singing', 'has sang'],
    correctIndex: 1,
    trapAutopsy:
      'Future Time-Marker: "Tomorrow morning" requires the future tense ("will sing").',
  },
  {
    id: 'g7-pack2-6',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'panganai',
    subject: 'Grade 7 English · Tenses',
    question: 'Choose the correct past tense verb: "Anesu ___ two litres of clean borehole water after soccer."',
    options: ['drank', 'drunk', 'drinked', 'drinking'],
    correctIndex: 0,
    trapAutopsy:
      'Irregular Verb Rule: "Drink -> drank -> drunk". Use "drank" for simple past without "has/have"; never "drinked".',
  },
  {
    id: 'g7-pack2-7',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'chinorumba',
    subject: 'Grade 7 English · Opposites',
    question: 'What is the opposite of "polite" in: "The polite prefect helped the new Grade 1 pupils"?',
    options: ['kind', 'rude', 'quiet', 'smart'],
    correctIndex: 1,
    trapAutopsy:
      'Antonym Check: Opposite of "polite" (well-mannered) is "rude" (impolite).',
  },
  {
    id: 'g7-pack2-8',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'bota-govo',
    subject: 'Grade 7 English · Opposites',
    question: 'Choose the opposite of "shallow" in: "Do not cross when the river is no longer shallow."',
    options: ['narrow', 'wide', 'deep', 'dry'],
    correctIndex: 2,
    trapAutopsy:
      'Antonym Pair: "Shallow" means having little depth; its opposite is "deep".',
  },

  // Grade 7 Mathematics (8 Questions: fractions, percentages, perimeter/area, time, basic ratios)
  {
    id: 'g7-pack2-9',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'jerera',
    subject: 'Grade 7 Maths · Fractions',
    question: 'Subtract: 5/6 - 1/3',
    options: ['4/3', '1/2', '2/3', '4/6'],
    correctIndex: 1,
    trapAutopsy:
      'Common Denominator Rule: Convert 1/3 to 2/6. Then 5/6 - 2/6 = 3/6, which simplifies to 1/2.',
  },
  {
    id: 'g7-pack2-10',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'danda',
    subject: 'Grade 7 Maths · Fractions',
    question: 'What is 3/5 of 45 mangoes?',
    options: ['9', '15', '27', '30'],
    correctIndex: 2,
    trapAutopsy:
      'Fraction of a Quantity: Divide 45 ÷ 5 = 9 (one fifth), then multiply 9 × 3 = 27 mangoes.',
  },
  {
    id: 'g7-pack2-11',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'ndanga',
    subject: 'Grade 7 Maths · Percentages',
    question: 'Tadiwa scored 18 out of 25 in a Grade 7 Maths quiz. What is her score as a percentage?',
    options: ['18%', '64%', '72%', '82%'],
    correctIndex: 2,
    trapAutopsy:
      'Percent Rule: (18 ÷ 25) × 100% = 18 × 4 = 72%.',
  },
  {
    id: 'g7-pack2-12',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'st-anthonys',
    subject: 'Grade 7 Maths · Percentages',
    question: 'Find 15% of 200 learners.',
    options: ['15', '30', '20', '35'],
    correctIndex: 1,
    trapAutopsy:
      'Quick Percent Method: 10% of 200 is 20, and 5% is 10. Adding them gives 20 + 10 = 30 learners.',
  },
  {
    id: 'g7-pack2-13',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'rudhanda',
    subject: 'Grade 7 Maths · Perimeter & Area',
    question: 'A rectangular school netball court is 30 m long and 15 m wide. What is its perimeter?',
    options: ['45 m', '90 m', '450 m', '60 m'],
    correctIndex: 1,
    trapAutopsy:
      'Perimeter Trap: Don\'t forget the other two sides! Perimeter = 2 × (30 + 15) = 2 × 45 = 90 m. (450 m² is the area.)',
  },
  {
    id: 'g7-pack2-14',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'panganai',
    subject: 'Grade 7 Maths · Perimeter & Area',
    question: 'A square tile has a perimeter of 28 cm. What is the area of the square tile?',
    options: ['7 cm²', '49 cm²', '112 cm²', '14 cm²'],
    correctIndex: 1,
    trapAutopsy:
      'Two-Step Square Rule: One side = 28 ÷ 4 = 7 cm. Area = side × side = 7 × 7 = 49 cm².',
  },
  {
    id: 'g7-pack2-15',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'chinorumba',
    subject: 'Grade 7 Maths · Time',
    question: 'A bus leaves Jerera at 11:20 and reaches Masvingo 1 hour 50 minutes later. At what time does it arrive?',
    options: ['12:70', '13:10', '12:50', '13:20'],
    correctIndex: 1,
    trapAutopsy:
      'Minute Carry Trap: 11:20 + 1 hour = 12:20. Adding 40 mins reaches 13:00, plus the remaining 10 mins gives 13:10 (never 12:70!).',
  },
  {
    id: 'g7-pack2-16',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'bota-govo',
    subject: 'Grade 7 Maths · Basic Ratios',
    question: 'In Grade 7A, the ratio of girls to boys is 3 : 2. If there are 18 girls, how many boys are in the class?',
    options: ['9', '12', '15', '27'],
    correctIndex: 1,
    trapAutopsy:
      'Ratio Scaling Rule: 3 parts = 18 girls, so 1 part = 18 ÷ 3 = 6 learners. Boys = 2 parts = 2 × 6 = 12 boys.',
  },

  // General Paper (7 Questions: Zimbabwe civics, hygiene, wildlife, national symbols)
  {
    id: 'g7-pack2-17',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'jerera',
    subject: 'General Paper · National Symbols',
    question: 'On which date does Zimbabwe celebrate Independence Day every year?',
    options: ['11 August', '18 April', '22 December', '25 May'],
    correctIndex: 1,
    trapAutopsy:
      'Civics Calendar: Zimbabwe gained independence on 18 April 1980. (11 August is Heroes Day; 22 December is Unity Day.)',
  },
  {
    id: 'g7-pack2-18',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'danda',
    subject: 'General Paper · National Symbols',
    question: 'On the Zimbabwe Coat of Arms, what do the hoe and the rifle crossed behind the shield stand for?',
    options: [
      'Fishing and mining',
      'Transition from armed struggle to peaceful farming and work',
      'School sports and music',
      'Rain and sunshine',
    ],
    correctIndex: 1,
    trapAutopsy:
      'National Emblem Meaning: The hoe represents agriculture and rebuilding in peace; the rifle honours the liberation struggle.',
  },
  {
    id: 'g7-pack2-19',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'ndanga',
    subject: 'General Paper · Zimbabwe Civics',
    question: 'In a traditional Zaka ward, who assists the Chief with local community disputes and land heritage?',
    options: ['Headmen (Sadunhu) and Village Heads (Sabhuku)', 'Bus conductors', 'Mine inspectors', 'Pilots'],
    correctIndex: 0,
    trapAutopsy:
      'Traditional Leadership: Under Zimbabwe\'s Constitution, Chiefs work alongside Headmen (Sadunhu) and Village Heads (Sabhuku).',
  },
  {
    id: 'g7-pack2-20',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'st-anthonys',
    subject: 'General Paper · Hygiene & Health',
    question: 'Why must a Blair Ventilated Improved Pit (VIP) latrine have a dark interior and a wire-mesh screen on top of the vent pipe?',
    options: [
      'To trap flies inside and stop bad smells',
      'To keep rainwater out of the pipe',
      'To make the roof heavier',
      'To help frogs climb out',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Blair Toilet Science: Flies fly upward toward light at the top of the vent pipe, hit the fly screen, and die inside—preventing disease spread!',
  },
  {
    id: 'g7-pack2-21',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'rudhanda',
    subject: 'General Paper · Hygiene & Health',
    question: 'Which mosquito-borne disease is prevented by sleeping under a treated mosquito net and draining stagnant puddles?',
    options: ['Bilharzia', 'Malaria', 'Measles', 'Rickets'],
    correctIndex: 1,
    trapAutopsy:
      'Disease Vector Trap: Female Anopheles mosquitoes spread Malaria; snails in slow rivers spread Bilharzia.',
  },
  {
    id: 'g7-pack2-22',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'panganai',
    subject: 'General Paper · Wildlife & Nature',
    question: 'Which tall, wide-trunked indigenous tree in Masvingo and Zaka stores water in its trunk and bears cream-of-tartar fruit (mauyu)?',
    options: ['Gum tree (Eucalyptus)', 'Baobab (Muuyu)', 'Pine tree', 'Jacaranda'],
    correctIndex: 1,
    trapAutopsy:
      'Indigenous Tree Fact: The Baobab (Muuyu) thrives in drier southern districts and stores water in its thick spongy trunk.',
  },
  {
    id: 'g7-pack2-23',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'chinorumba',
    subject: 'General Paper · Wildlife & Nature',
    question: 'What is the main duty of ZimParks rangers in Zimbabwe\'s national parks?',
    options: [
      'Selling wild animals as pets',
      'Protecting wildlife from poachers and conserving habitats',
      'Cutting down msasa forests',
      'Building shopping malls',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Conservation Duty: ZimParks (Zimbabwe Parks and Wildlife Management Authority) guards endangered wildlife and maintains natural parks.',
  },

  // ChiShona (7 Questions: nyaudzosingwi, tsumo, plurals/mazita)
  {
    id: 'g7-pack2-24',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'jerera',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Sarudza nyaudzosingwi inokodzera: "Zuva rakabuda, rima ndokuti ___ kupera."',
    options: ['mwiro', 'ngwee', 'tuzu', 'nyakata'],
    correctIndex: 1,
    trapAutopsy:
      'Nyaudzosingwi: "Ngwee" (kana "chena ngwee") inoreva kujeka kana kuoneka kwakajeka rima rapera.',
  },
  {
    id: 'g7-pack2-25',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'danda',
    subject: 'ChiShona Grade 7 · Nyaudzosingwi',
    question: 'Pedzisa chirevo: "Tadiwa akatsikira mugomo ndokubva ati ___ pasi."',
    options: ['zii', 'gwi', 'pamu', 'tande'],
    correctIndex: 1,
    trapAutopsy:
      'Nyaudzosingwi: "Gwi" inoratidza ruzha kana chiito chekudonha kana kubata chinhu chakasimba pasi.',
  },
  {
    id: 'g7-pack2-26',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'ndanga',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Pedzisa tsumo iyi: "Kandiro kanoenda ___"',
    options: [
      'kunobva kamwe.',
      'mumugwagwa.',
      'kumusha kwambuya.',
      'kana kwaedza.',
    ],
    correctIndex: 0,
    trapAutopsy:
      'Tsumo yeGrade 7: "Kandiro kanoenda kunobva kamwe" inoreva kuti kubatsira vamwe kunoita kuti iwewo ubatsirwe kana wave mudambudziko.',
  },
  {
    id: 'g7-pack2-27',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'st-anthonys',
    subject: 'ChiShona Grade 7 · Tsumo',
    question: 'Tsumo yokuti "Mbudzi kudya mufenje hufana nyina" inorevei?',
    options: [
      'Mbudzi hadzidi sora.',
      'Mwana anowanzotevedzera tsika dzevabereki vake.',
      'Miti inokura muchirimo.',
      'Mbudzi dzinofamba usiku.',
    ],
    correctIndex: 1,
    trapAutopsy:
      'Zvinorehwa neTsumo: Vana vanodzidza nekutevedzera maitiro evabereki kana vakuru vavo.',
  },
  {
    id: 'g7-pack2-28',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'rudhanda',
    subject: 'ChiShona Grade 7 · Mazita (Plurals)',
    question: 'Ipa uzhinji hwezita rokuti "ruoko" (hand/arm):',
    options: ['maruoko', 'maoko', 'zviruoko', 'nzwoko'],
    correctIndex: 1,
    trapAutopsy:
      'Mupanda 11 -> 6 Trap: "Ruoko" muuzhinji rinoita "maoko", kwete "maruoko".',
  },
  {
    id: 'g7-pack2-29',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'panganai',
    subject: 'ChiShona Grade 7 · Mazita (Plurals)',
    question: 'Uzhinji hwezita rokuti "gumbo" (leg) ndihwo hupi?',
    options: ['magumbo', 'makumbo', 'zvigumbo', 'nzumbo'],
    correctIndex: 1,
    trapAutopsy:
      'Shanduko yeG -> K: "Gumbo" muuzhinji rinoita "makumbo" (sa"gomo -> makomo").',
  },
  {
    id: 'g7-pack2-30',
    track: 'primary',
    level: 'primary',
    role: 'primary',
    territoryId: 'bota-govo',
    subject: 'ChiShona Grade 7 · Mazita (Plurals)',
    question: 'Ipa uzhinji hwezita rokuti "chibage" (maize):',
    options: ['mabage', 'zvibage', 'machibage', 'vachibage'],
    correctIndex: 1,
    trapAutopsy:
      'Mupanda 7 -> 8: Mazita anotanga na"chi-" (chibage, chigaro) muuzhinji anotanga na"zvi-" ("zvibage", "zvigaro").',
  },
];

export const BUILTIN_QUESTIONS: Question[] = RAW_BUILTIN_QUESTIONS.map((q) => ({
  ...q,
  level: q.level ?? (q.track === 'primary' ? 'primary' : q.track === 'olevel' ? 'secondary' : 'adult'),
  role: q.role ?? q.track,
}));
