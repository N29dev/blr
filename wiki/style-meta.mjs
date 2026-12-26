// Player-facing style metadata, passives, chemical reactions, and flow synergies.
// Sourced from reviewed game behavior and flow mechanics — no raw internal identifiers.

export const MASTERY_TRACK_STYLES = Object.freeze([
  'isagi', 'chigiri', 'bachira', 'nagi', 'aiku', 'king', 'shidou', 'reo', 'rin'
]);

export const CHEMICAL_REACTIONS = Object.freeze([
  {"name":"Show me your future!","partners":["chris-prince","reo"],"trigger":"Chris Prince uses Superstar Pass on NEL Reo near the box. Reo presses V just before the ball reaches him to trigger Show me your future!","cooldown":""},
  {
    name: 'Aim for the Head',
    partners: ['karasu', 'hiori'],
    trigger: 'Karasu uses awakened Extraordinary Strike to pass to Hiori; Hiori activates B within 10 s while Karasu is within 80 studs and at least two opponents are within 35 studs.',
    cooldown: '120 s'
  },
  {
    name: 'Selfish Captain',
    partners: ['sae', 'aiku'],
    trigger: 'Triggered during Sae & Aiku chemical reaction sequence.',
    cooldown: '120 s'
  },
  {
    name: 'Dragon Drive',
    partners: ['sae', 'shidou'],
    trigger: 'Triggered during Sae & Shidou chemical reaction sequence.',
    cooldown: '120 s'
  },
  {
    name: 'Shidou × Charles',
    partners: ['charles', 'shidou'],
    trigger: 'Triggered during Charles & Shidou chemical reaction sequence.',
    cooldown: '120 s'
  },
  {
    name: 'Rabona Cross',
    partners: ['charles', 'loki'],
    trigger: 'Charles & Loki pair near midfield / opponent penalty area (distinct from Charles’s standalone awakened C).',
    cooldown: '250 s'
  },
  {
    name: 'Subzero × Gingerbread',
    partners: ['gingerbread-charles', 'subzero-loki'],
    trigger: 'Triggered with both partners within 160 studs.',
    cooldown: '120 s'
  },
  {
    name: 'Illusion Cross',
    partners: ['ness', 'kaiser'],
    trigger: 'Triggered during Ness & Kaiser chemical reaction sequence.',
    cooldown: '120 s'
  },
  {
    name: 'Kaiser × Kiyora',
    partners: ['kiyora', 'kaiser'],
    trigger: 'Triggered during Kiyora & Kaiser chemical reaction sequence.',
    cooldown: ''
  },
  {
    name: 'Rebellion',
    partners: ['snuffy', 'king'],
    trigger: 'Triggered during Snuffy & King chemical reaction sequence.',
    cooldown: '120 s'
  },
  {
    name: 'No-Look Away Cross',
    partners: ['hiori', 'isagi'],
    trigger: 'Triggered during Hiori & Isagi chemical reaction sequence.',
    cooldown: ''
  },
  {
    name: 'I AM... A STRIKER!',
    partners: ['bachira', 'isagi'],
    trigger: 'Triggered during Bachira & Isagi chemical reaction sequence.',
    cooldown: ''
  },
  {
    name: 'Bachira × Lavinho',
    partners: ['lavinho', 'bachira'],
    trigger: 'Triggered with both partners within 160 studs.',
    cooldown: '120 s'
  },
  {
    name: 'Firework Bachira × Santa Lavinho',
    partners: ['santa-lavinho', 'firework-bachira'],
    trigger: 'Triggered with both partners within 160 studs.',
    cooldown: '120 s'
  }
]);

// Style-specific flow interactions directly backed by flow-data.json
export const FLOW_SYNERGIES = Object.freeze({
  nagi: [
    { flow: 'trap', name: 'Trap', tag: 'Direct synergy', note: 'Halves Trap and Dash cooldowns (−50%) and boosts speed + shot power on teammate passes.' },
    { flow: 'singularity', name: 'Singularity', tag: 'Direct synergy', note: '−15% cooldown across NEL Nagi moves (including Roulette Shot: 27 s → 22.95 s) plus +2 extra dribbles and accurate passes.' }
  ],
  'mcnagi-fryshiro': [
    { flow: 'singularity', name: 'Singularity', tag: 'Direct synergy', note: 'Reduces Trap, Zero Reset Turn, and Juggling Shot cooldowns while boosting shot power and dribbles.' },
    { flow: 'trap', name: 'Trap', tag: 'Direct synergy', note: 'Halves Trap cooldown and grants pass-reception speed and shot boost.' }
  ],
  isagi: [
    { flow: 'singularity', name: 'Singularity', tag: 'Direct synergy', note: '−15% cooldown on NEL Isagi’s Side Step Dribble plus extra dribbles, shot power, and accurate passes.' },
    { flow: 'demon-king', name: 'Demon King', tag: 'Role fit', note: 'Boosts direct volleys, shot power, sprint speed, and tackle reach.' }
  ],
  bachira: [
    { flow: 'monster', name: 'Monster', tag: 'Direct synergy', note: 'Stacks with Awakened Bachira’s 2 s dribble cooldown (down to 1.6 s) and removes possession speed penalty.' },
    { flow: 'bee-freestyle', name: 'Bee Freestyle', tag: 'Direct synergy', note: 'Stacks with Awakened Bachira’s shorter dribble cooldown and adds +3 extra dribble charges.' },
    { flow: 'master-of-all-trades', name: 'Master Of All Trades', tag: 'Direct synergy', note: 'Stacks dribble cooldown reduction and cuts all ability cooldowns by 25%.' }
  ],
  reo: [
    { flow: 'master-of-all-trades', name: 'Master Of All Trades', tag: 'Direct synergy', note: '−25% cooldown on all abilities, stacks with Offensive Mode dribble speed, plus tracking high-arc passes.' },
    { flow: 'demon-wings', name: 'Demon Wings', tag: 'Direct synergy', note: 'Raises jump height from Reo’s 10-stud baseline to 11.3 studs with stronger headers and shots.' },
    { flow: 'crow', name: 'Crow', tag: 'Direct synergy', note: 'Overrides Defensive Reo’s 72 studs/s tackle launch up to 75 studs/s plus stronger shots.' },
    { flow: 'monster', name: 'Monster', tag: 'Direct synergy', note: 'Stacks with Offensive Mode dribble interval and removes on-ball speed penalty.' }
  ],
  loki: [
    { flow: 'godspeed', name: 'Godspeed', tag: 'Direct synergy', note: 'Stacks with running Loki’s 72.5 studs/s tackle launch (+7 → 79.5 studs/s), faster shot charge, and cooldown reduction.' },
    { flow: 'demon-king', name: 'Demon King', tag: 'Direct synergy', note: 'Stacks with running Loki’s tackle launch (+6 → 78.5 studs/s) alongside stronger volleys and speed.' },
    { flow: 'crow', name: 'Crow', tag: 'Direct synergy', note: 'Raises tackle launch speed to 75 studs/s and boosts shot strength.' }
  ],
  'subzero-loki': [
    { flow: 'godspeed', name: 'Godspeed', tag: 'Role fit', note: 'Amplifies sprint velocity, shot charge speed, and tackle launch speed.' },
    { flow: 'crow', name: 'Crow', tag: 'Role fit', note: 'Boosts slide tackle speed and shot power.' }
  ],
  rin: [
    { flow: 'destructive-impulses', name: 'Destructive Impulses', tag: 'Direct synergy', note: 'Stronger basic shot curve (overrides awakened NEL Rin’s default curve), 1.5 s slide tackle cooldown, and speed.' },
    { flow: 'awakened-genius', name: 'Awakened Genius', tag: 'Direct synergy', note: 'Curved shots, extra dribble charge, homing passes, and +20% team flow.' }
  ]
});

const ROLE_FLOWS = Object.freeze({
  Finisher: [
    { flow: 'emperor', name: 'Emperor', tag: 'Role fit', note: 'Stronger shots, speed, and −20% ability cooldown reduction.' },
    { flow: 'demon-king', name: 'Demon King', tag: 'Role fit', note: 'Boosts volleys, shots, speed, and tackle reach with lower stamina drain.' }
  ],
  Dribbler: [
    { flow: 'butterfly-dancer', name: 'Butterfly Dancer', tag: 'Role fit', note: '+3 extra dribbles, faster shot charge, speed, and ankle-break bonuses.' },
    { flow: 'dribbler', name: 'Dribbler', tag: 'Role fit', note: 'Faster on-ball movement, extended dribbles, and stronger shots.' }
  ],
  Playmaker: [
    { flow: 'crown-messenger', name: 'Crown Messenger', tag: 'Role fit', note: 'Auto-tracking passes (0.75 s), +2 dribbles, +30 team flow, and −15% ability cooldowns.' },
    { flow: 'contrarian', name: 'Contrarian', tag: 'Role fit', note: 'High-arc (+0.35) tracking passes, receiver speed boost, and +10 team flow.' }
  ],
  Defender: [
    { flow: 'snake', name: 'Snake', tag: 'Role fit', note: '2.5 s slide tackle cooldown, +2 extra headers, stronger headers, and speed.' },
    { flow: 'king-s-authority', name: 'King’s Authority', tag: 'Role fit', note: '2.25 s slide tackle cooldown, stamina bonuses, and stronger shots.' }
  ],
  Goalkeeper: [
    { flow: 'master-of-all-trades', name: 'Master Of All Trades', tag: 'Role fit', note: '−25% cooldown on abilities plus faster, high-arc tracking clearances.' },
    { flow: 'ice', name: 'Ice', tag: 'Role fit', note: 'Homing high-arc passes out of the box that give teammates +15 flow and speed.' }
  ],
  'All-Rounder': [
    { flow: 'master-of-all-trades', name: 'Master Of All Trades', tag: 'Role fit', note: '−25% cooldown on all abilities, +1 dribble, tracking passes, and speed.' },
    { flow: 'ace-eater', name: 'Ace Eater', tag: 'Role fit', note: '−10% ability cooldowns, speed, +1 dribble, and +1 header.' }
  ]
});

// Grade order: [Shooting, Stealing, Movement, Defense, Support] — null hides unrated slots
export const STYLE_META = Object.freeze({
  isagi: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Easy', mastery: true,
    summary: 'Spatial-awareness striker built around off-ball dashes, direct shots, and quick one-two linkups.',
    grades: { Shooting: 'B', Movement: 'C' },
    passives: ['Has a full Mastery I–IV (NEL) progression track that upgrades base and awakened slots.']
  },
  kurona: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Hard',
    summary: 'Fast orbit-passing support specialist who chains short one-two passes to break presses.',
    grades: { Stealing: 'A', Support: 'B' },
    passives: []
  },
  gagamaru: {
    role: 'Goalkeeper', availability: 'Obtainable', difficulty: 'Skilled',
    summary: 'Dedicated goalkeeper style with expanded box reach, fast reactions, and unique penalty-area awakening.',
    grades: { Shooting: 'D', Defense: 'C', Support: 'S' },
    passives: [
      'Can awaken inside the penalty area and while off-ball.',
      'Goalkeeper Dive cooldown drops from 3 s to 1 s during super state.',
      'All Goalkeepers see the ball landing-trajectory indicator (Landing Metavision).'
    ]
  },
  chigiri: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Easy', mastery: true,
    summary: 'Explosive wing speedster specializing in high-tempo bursts down the flank.',
    grades: { Movement: 'S+' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Awakening activates smoothly without anchoring your movement or hiding the HUD.'
    ]
  },
  raichi: {
    role: 'Defender', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Relentless man-marking defender focused on stamina pressure and stoppage tackles.',
    grades: {},
    passives: []
  },
  otoya: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Stealthy off-ball winger who slips behind defenders with ninja dashes and quick finishes.',
    grades: { Shooting: 'B', Stealing: 'B', Movement: 'C' },
    passives: []
  },
  sendou: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Opportunistic forward combining goal-line defensive clearances with clutch finishes.',
    grades: {},
    passives: []
  },
  hiori: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Easy', nelName: 'NEL Hiori',
    summary: 'Precision passer whose awakened passes empower teammates’ shots and arm Karasu’s chemical reaction.',
    grades: { Movement: 'D', Support: 'A' },
    passives: ['Awakened Hiori passes grant the receiving teammate a ×1.2 shot power boost.']
  },
  bachira: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Skilled', mastery: true,
    summary: 'Creative 1v1 dribbler with chained feints, nutmegs, and shortened awakened dribble cooldowns.',
    grades: { Shooting: 'D', Stealing: 'C', Movement: 'C', Support: 'C' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Awakened Bachira reduces base dribble cooldown from 3 s to 2 s (stacks with Monster & Bee Freestyle).'
    ]
  },
  zantetsu: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Instant-acceleration winger who bursts past defenders over short distances.',
    grades: {},
    passives: []
  },
  kiyora: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Agile breakdance-style playmaker with interception passes and Kaiser chemical synergy.',
    grades: {},
    passives: []
  },
  nagi: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Highly skilled', mastery: true,
    summary: 'Aerial trap prodigy who converts high passes into fake volleys, juggling shots, and two-stage chains.',
    grades: { Shooting: 'S', Movement: 'A', Defense: 'A' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Landing Metavision: displays the ball’s predicted landing trajectory.'
    ]
  },
  aiku: {
    role: 'Defender', availability: 'Obtainable', difficulty: 'Hard', mastery: true,
    summary: 'Commanding center-back with aerial interceptions, range-gated shutdowns, and enemy cooldown vision.',
    grades: { Stealing: 'A', Defense: 'S', Support: 'A' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Can awaken off-ball.',
      'Landing Metavision: displays the ball’s predicted landing trajectory.',
      'Cooldown Metavision: displays nearby opponents’ ability cooldowns overhead.'
    ]
  },
  king: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium', mastery: true,
    summary: 'Power striker with chop feints, Predator Eye shooting, and heavy physical finishes.',
    grades: { Shooting: 'S', Stealing: 'S', Movement: 'B' },
    passives: ['Has a full Mastery I–IV (NEL) progression track.']
  },
  kunigami: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Physical powerhouse built around body blocks, crushing headers, and booming power shots.',
    grades: { Shooting: 'A', Stealing: 'A', Movement: 'C' },
    passives: []
  },
  shidou: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium', mastery: true,
    summary: 'Acrobatic penalty-box predator specializing in bicycle volleys, dragon headers, and explosive shots.',
    grades: { Shooting: 'A', Stealing: 'A', Movement: 'A' },
    passives: ['Has a full Mastery I–IV (NEL) progression track.']
  },
  ness: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Magic midfielder with shot-deflecting Mirror Shield passes and Kaiser linkup synergy.',
    grades: {},
    passives: []
  },
  reo: {
    role: 'All-Rounder', availability: 'Obtainable', difficulty: 'Medium', mastery: true,
    summary: 'Versatile Chameleon who shifts between Attack and Defense kits based on pitch position and copies enemy weapons.',
    grades: { Shooting: 'B', Stealing: 'B', Movement: 'B', Defense: 'A', Support: 'A' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Position-dependent stances: Offensive Mode boosts shot charge rate (138/s) and dribble speed (÷1.15); Defensive Mode boosts tackle launch speed (72 studs/s); non-Strike Reo gets 10-stud jump height and ×1.2 pass speed.',
      'Can awaken off-ball when not in Strike Mode.',
      'Cooldown Metavision: displays nearby opponents’ ability cooldowns overhead.'
    ]
  },
  rin: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium', mastery: true,
    summary: 'Precision curve-shot striker with devastating solo dribbles, occlusion breaks, and awakened curlers.',
    grades: { Shooting: 'A', Stealing: 'B', Movement: 'S+' },
    passives: [
      'Has a full Mastery I–IV (NEL) progression track.',
      'Awakened NEL Rin gains curved basic shots (enhanced further by Destructive Impulses or Awakened Genius).'
    ]
  },
  niko: {
    role: 'Defender', availability: 'Obtainable', difficulty: 'Hard',
    summary: 'Watchtower interceptor who reads passing lanes and shuts down attacks with timed blocks.',
    grades: { Stealing: 'A', Movement: 'C', Defense: 'S', Support: 'B' },
    passives: []
  },
  charles: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Easy',
    summary: 'Unpredictable contrarian passer combining sky-arc crosses, quick dribbles, and defensive interceptions.',
    grades: { Stealing: 'C', Movement: 'S', Defense: 'A', Support: 'S+' },
    passives: []
  },
  yukimiya: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Hard',
    summary: '1v1 street-dribble specialist armed with Gyro Shot, Sword Screw, and tracking awakened strikes.',
    grades: { Shooting: 'A', Movement: 'B' },
    passives: []
  },
  karasu: {
    role: 'All-Rounder', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Midfield assassin who steals possession with Crow Theft, deflects shots, and sets up Hiori’s chemical reaction.',
    grades: { Stealing: 'A', Movement: 'B' },
    passives: ['Can awaken off-ball.']
  },
  'don-lorenzo': {
    role: 'Defender', availability: 'Obtainable', difficulty: 'Skilled',
    summary: 'World-class Ace Eater sweeper with zombie dribbles, Golden Defense blocks, and box-air awakening.',
    grades: { Stealing: 'S', Movement: 'S', Defense: 'A' },
    passives: [
      'Can awaken off-ball, and can awaken inside his own penalty area when the ball is airborne (Lorenzo Header).'
    ]
  },
  sae: {
    role: 'Playmaker', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'World-class playmaker combining precision passes, directional turns, and a special Rin rivalry cutscene.',
    grades: { Shooting: 'S', Stealing: 'A', Movement: 'A', Support: 'S+' },
    passives: [
      'Can trigger a secret off-ball air awakening when an airborne ball is overhead.',
      'Awakened "You’ll Never Surpass Me." triggers a dedicated interaction cutscene against Rin.'
    ]
  },
  kaiser: {
    role: 'Finisher', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'World-class striker famous for Kaiser Impact’s blistering shot speed and clinical box movement.',
    grades: { Shooting: 'S+', Stealing: 'C', Movement: 'S' },
    passives: []
  },
  loki: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Hard',
    summary: 'Master-tier godspeed sprinter whose Velocity passive builds sprint speed up to +12 studs/s.',
    grades: { Shooting: 'A', Movement: 'S+', Defense: 'B' },
    passives: [
      'Velocity meter: builds after 1.4 s of sprinting (+9.5/s up to 95), unlocking +4 (>25), +9 (>60), and +12 (>90) speed tiers. Decays rapidly off-sprint (−47.5/s after 1 s); dribbling removes 47.5 and sliding resets it to 0.',
      'Running slide tackles launch faster (72.5 studs/s base; 79.5 with Godspeed).',
      'Landing Metavision: displays the ball’s predicted landing trajectory.'
    ]
  },
  'chris-prince': {
    role: 'All-Rounder', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'The Perfect Hero can press a ball carrier, set up a teammate or bend a shot in flight. Press the same key again when a follow-up appears.',
    grades: { Shooting: 'A', Stealing: 'B', Movement: 'S+' }, passives: []
  },
  snuffy: {
    role: 'All-Rounder', availability: 'Obtainable', difficulty: 'Medium',
    summary: 'Master-tier tactical conductor who blends rational interceptions, team buffs, and King linkups.',
    grades: {},
    passives: ['Can awaken off-ball when an airborne ball is within 75 studs.']
  },
  lavinho: {
    role: 'Dribbler', availability: 'Obtainable', difficulty: 'Hard',
    summary: 'Master-tier Ginga dribbler who dances past defenders with rhythm counters and Tiki Taka flair.',
    grades: { Shooting: 'A', Movement: 'B' },
    passives: []
  },
  bunny: {
    role: 'Finisher', availability: 'Vaulted', difficulty: 'Hard',
    summary: 'Vaulted aerial-mobility striker built around high leaps, Rabbit Trap interceptions, and air volleys.',
    grades: { Shooting: 'B', Stealing: 'B', Movement: 'C', Support: 'A' },
    passives: ['Currently vaulted (unobtainable from standard spins).']
  },
  igaguri: {
    role: 'Defender', availability: 'Vaulted', difficulty: 'Medium',
    summary: 'Vaulted foul-baiting trickster using Malicia traps and Monk Pass utility.',
    grades: { Stealing: 'S+', Support: 'A' },
    passives: ['Currently vaulted (unobtainable from standard spins).']
  },
  'easter-kaiser': {
    role: 'Finisher', availability: 'Limited Skin', difficulty: 'Medium', parent: 'kaiser',
    summary: 'Limited seasonal Kaiser skin sharing Kaiser’s core kit.',
    grades: { Shooting: 'S+', Stealing: 'C', Movement: 'S' },
    passives: ['Limited seasonal skin of Kaiser — uses Kaiser’s moveset.']
  },
  'mcnagi-fryshiro': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Easy', parent: 'nagi',
    summary: 'Limited event variant of Nagi using the classic NEL Nagi trap-and-volley kit.',
    grades: { Shooting: 'S', Movement: 'A', Defense: 'S+' },
    passives: ['Limited event style (no longer in standard spins).']
  },
  'reaper-sae': {
    role: 'Playmaker', availability: 'Limited', difficulty: 'Medium', parent: 'sae',
    summary: 'Limited Halloween Sae variant featuring Scythe Pass, Graveyard, and Execution Shot.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'demon-shidou': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'shidou',
    summary: 'Limited Shidou variant armed with Demonic Overhead Kick, Inferno Dragon Drive, and The Gate.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'phantom-isagi': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'isagi',
    summary: 'Limited Isagi variant built around Phantom Direct Shot and Phantom Illusion plays.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'bloodmoon-rin': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'rin',
    summary: 'Limited Rin variant featuring Crescent Shot, Lunar Axis, Crimson Eclipse, and Scarlet Orbit.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'skeleton-nagi': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'nagi',
    summary: 'Limited Nagi variant with Skeleton Trap, Bones Flick, and Skull Roulette.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'elf-emperor': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'kaiser',
    summary: 'Limited winter Kaiser variant with festive Emperor volleys and strikes.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'krampus-barou': {
    role: 'Finisher', availability: 'Limited', difficulty: 'Medium', parent: 'king',
    summary: 'Limited winter King variant featuring Crash Steal and overhead enemy cooldown tracking.',
    grades: {},
    passives: [
      'Cooldown Metavision: displays nearby opponents’ ability cooldowns overhead.',
      'Limited event style (no longer in standard spins).'
    ]
  },
  'gingerbread-charles': {
    role: 'Playmaker', availability: 'Limited', difficulty: 'Medium', parent: 'charles',
    summary: 'Limited winter Charles variant featuring Cookie Cross and Subzero Loki chemical reaction.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'subzero-loki': {
    role: 'Dribbler', availability: 'Limited', difficulty: 'Hard', parent: 'loki',
    summary: 'Limited winter Loki variant combining Velocity speed stacking, Frost Counter, and Landing Metavision.',
    grades: {},
    passives: [
      'Velocity meter: builds sprint speed tiers up to +12 studs/s (same build/decay rules as Loki).',
      'Landing Metavision: displays the ball’s predicted landing trajectory.',
      'Limited event style (no longer in standard spins).'
    ]
  },
  'santa-lavinho': {
    role: 'Dribbler', availability: 'Limited', difficulty: 'Hard', parent: 'lavinho',
    summary: 'Limited winter Lavinho variant with festive Ginga flair and Firework Bachira chemical reaction.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'firework-bachira': {
    role: 'Dribbler', availability: 'Limited', difficulty: 'Skilled', parent: 'bachira',
    summary: 'Limited celebratory Bachira variant featuring explosive dribbles and Santa Lavinho linkup.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  },
  'easter-yukimiya': {
    role: 'Dribbler', availability: 'Limited', difficulty: 'Hard', parent: 'yukimiya',
    summary: 'Limited Easter Yukimiya variant with seasonal dribble and strike animations.',
    grades: {},
    passives: ['Limited event style (no longer in standard spins).']
  }
});

export function getStyleMeta(slug) {
  return STYLE_META[slug] || { role: 'All-Rounder', availability: 'Obtainable', difficulty: '', summary: '', grades: {}, passives: [] };
}

export function getStyleReactions(slug) {
  return CHEMICAL_REACTIONS.filter(r => r.partners.includes(slug));
}

export function getStyleFlows(slug) {
  const direct = FLOW_SYNERGIES[slug] || [];
  const meta = getStyleMeta(slug);
  const roleFits = (ROLE_FLOWS[meta.role] || ROLE_FLOWS['All-Rounder']).filter(rf => !direct.some(d => d.flow === rf.flow));
  return [...direct, ...roleFits].slice(0, 4);
}
