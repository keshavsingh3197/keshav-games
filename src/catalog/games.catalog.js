/**
 * Single Source of Truth for all games in Keshav 3D Games Arcade (games.keshavsingh.in).
 * To add a new game:
 *  1. Put your game entry page in /play/<slug>/index.html
 *  2. Register it in vite.config.js rollupOptions.input
 *  3. Add its catalog entry below!
 */
export const GAMES_CATALOG = [
  {
    slug: 'hakone-drift',
    title: 'HAKONE DRIFT 3D',
    subtitle: 'Japan Mountain Touge & Sunset Supercar Racer',
    genre: 'Racing',
    status: 'live',
    featured: true,
    playUrl: '/play/hakone-drift/',
    thumbnail: '/thumbnails/hakone-drift.png',
    badge: 'LIVE · 3D WEBGL',
    accent: '#ff6430',
    tags: ['3D Racing', 'Spacebar Drift', 'AI Rivals', 'Slow-Mo Crash', 'V10 Synth Audio'],
    controls: [
      ['W / ↑', 'Accelerate'],
      ['A / D', 'Steer Left & Right'],
      ['S / ↓', 'Brake / Reverse'],
      ['SPACE', 'Drift & Charge Nitro'],
      ['SHIFT', 'Nitro Boost'],
      ['C / R', 'Switch Camera / Reset']
    ],
    description:
      'Tear through a 2.2 km elevated Japanese mountain highway overlooking snow-capped Mount Fuji at golden hour. Choose from three sculpted supercars, chain high-speed Spacebar drifts to charge Nitro, battle 3 smart AI rivals across 3 laps, and trigger cinematic slow-motion collision physics.'
  },
  {
    slug: 'astra-town-rpg',
    title: 'ASTRA TOWN 3D',
    subtitle: 'Medieval Walled Town Survival & Action RPG',
    genre: 'Action RPG',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #1b4d3e 0%, #2d7a5e 50%, #e09f3e 100%)',
    emoji: '⚔️',
    badge: 'IN STUDIO · NEXT UP',
    accent: '#34d399',
    tags: ['Open World', 'Town Interiors', 'AI Companion', 'Dungeons & Bosses'],
    controls: [
      ['WASD', 'Explore Town & Biomes'],
      ['CLICK', 'Sword Combo / Chop / Mine'],
      ['SHIFT', 'Warrior Dash'],
      ['E', 'Enter Interiors / Summon Ally']
    ],
    description:
      'Defend a cozy walled medieval village with walk-in interiors, flowing waterfalls, woodcutting, mining, tiered sword upgrades, multi-biome dungeons (Forest, Desert, Snow), and a loyal AI companion.'
  },
  {
    slug: 'delhi-ncr-gully-cricket',
    title: 'DELHI NCR STREETS',
    subtitle: 'Open-World Indian City Drive + Gully Cricket',
    genre: 'Indian Street',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #ea580c 55%, #facc15 100%)',
    emoji: '🏏',
    badge: 'PLANNED',
    accent: '#f59e0b',
    tags: ['Open World', 'Gully Cricket', 'Auto Rickshaws', 'India Gate'],
    controls: [
      ['WASD', 'Drive / Walk'],
      ['F', 'Enter or Exit Vehicle'],
      ['MOUSE', 'Aim & Swing Cricket Bat']
    ],
    description:
      'Cruise past India Gate, bustling chai tapris, auto-rickshaws, and neighborhood lanes—then hop out on foot to hit massive sixes in interactive gully cricket challenges.'
  },
  {
    slug: 'dhanush-yagya-3d',
    title: 'DHANUSH YAGYA 3D',
    subtitle: 'Mythological Archery & Divine Relic Challenge',
    genre: 'Devotional',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #4c1d95 0%, #b91c1c 55%, #f59e0b 100%)',
    emoji: '🏹',
    badge: 'PLANNED',
    accent: '#f7c355',
    tags: ['Bhakti Adventure', '3D Archery', 'Family Friendly'],
    controls: [
      ['MOUSE', 'Aim Divine Bow'],
      ['HOLD CLICK', 'Draw & Release Astra']
    ],
    description:
      'A family-friendly 3D mythological archery and storytelling mini-game inspired by timeless Ramayan episodes, built to pair directly with Keshav 3D Bhakti Cinema.'
  }
];
