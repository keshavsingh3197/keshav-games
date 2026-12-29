/**
 * Single Source of Truth for all games in Keshav Games Arcade (games.keshavsingh.in).
 *
 * SECURITY & CREATOR POLICY (enforced automatically by `npm run validate` & PR CI):
 *  - NEVER paste raw external URLs in creator.socials or game text.
 *  - ONLY provide verified usernames/handles under creator.socials:
 *      github | youtube | instagram | facebook | x
 *  - Always include a 2-letter uppercase ISO country code (e.g., "IN", "US", "JP", "GB").
 *
 * Two Contribution Formats Supported:
 *  - Easy 1-File Drop-in: public/community/<slug>/index.html -> playUrl: '/community/<slug>/'
 *  - Pro Modular 3D (Vite + Three.js): play/<slug>/index.html -> playUrl: '/play/<slug>/'
 */
export const GAMES_CATALOG = [
  {
    slug: 'hakone-drift',
    title: 'HAKONE DRIFT 3D',
    subtitle: 'Japan Mountain Touge & Sunset Supercar Racer',
    genre: 'Racing',
    format: 'vite-3d',
    status: 'live',
    featured: true,
    playUrl: '/play/hakone-drift/',
    thumbnail: '/thumbnails/hakone-drift.png',
    badge: 'LIVE · 3D WEBGL',
    accent: '#ff6430',
    tags: ['3D Racing', 'Spacebar Drift', 'AI Rivals', 'Slow-Mo Crash', 'V10 Synth Audio'],
    aiToolsUsed: ['Antigravity', 'Three.js', 'Web Audio'],
    creator: {
      name: 'Keshav Singh',
      country: 'IN',
      socials: {
        github: 'keshavsingh3197',
        youtube: 'keshavsinghworld'
      }
    },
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
    format: 'vite-3d',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #1b4d3e 0%, #2d7a5e 50%, #e09f3e 100%)',
    emoji: '⚔️',
    badge: 'OPEN FOR PR · NEXT UP',
    accent: '#34d399',
    tags: ['Open World', 'Town Interiors', 'AI Companion', 'Dungeons & Bosses'],
    aiToolsUsed: ['Three.js', 'Community Welcome'],
    creator: {
      name: 'Keshav Singh',
      country: 'IN',
      socials: {
        github: 'keshavsingh3197',
        youtube: 'keshavsinghworld'
      }
    },
    controls: [
      ['WASD', 'Explore Town & Biomes'],
      ['CLICK', 'Sword Combo / Chop / Mine'],
      ['SHIFT', 'Warrior Dash'],
      ['E', 'Enter Interiors / Summon Ally']
    ],
    description:
      'Defend a cozy walled medieval village with walk-in interiors, flowing waterfalls, woodcutting, mining, tiered sword upgrades, multi-biome dungeons, and a loyal AI companion. Fork the repo and collaborate on this build!'
  },
  {
    slug: 'delhi-ncr-gully-cricket',
    title: 'DELHI NCR STREETS',
    subtitle: 'Open-World Indian City Drive + Gully Cricket',
    genre: 'Indian Street',
    format: 'vite-3d',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #ea580c 55%, #facc15 100%)',
    emoji: '🏏',
    badge: 'OPEN FOR PR',
    accent: '#f59e0b',
    tags: ['Open World', 'Gully Cricket', 'Auto Rickshaws', 'India Gate'],
    aiToolsUsed: ['Three.js', 'Community Welcome'],
    creator: {
      name: 'Keshav Singh',
      country: 'IN',
      socials: {
        github: 'keshavsingh3197',
        youtube: 'keshavsinghworld'
      }
    },
    controls: [
      ['WASD', 'Drive / Walk'],
      ['F', 'Enter or Exit Vehicle'],
      ['MOUSE', 'Aim & Swing Cricket Bat']
    ],
    description:
      'Cruise past India Gate, bustling chai stalls, auto-rickshaws, and neighborhood lanes—then hop out on foot to hit massive sixes in interactive gully cricket challenges.'
  },
  {
    slug: 'your-game-here',
    title: 'SUBMIT YOUR GAME!',
    subtitle: 'Build with AI or HTML5 — Get Featured Under Your Name & Country Flag',
    genre: 'Arcade',
    format: 'html-dropin',
    status: 'upcoming',
    featured: false,
    playUrl: null,
    thumbnail: null,
    gradient: 'linear-gradient(135deg, #312e81 0%, #6d28d9 52%, #06b6d4 100%)',
    emoji: '🚀',
    badge: 'CONTRIBUTE VIA PR',
    accent: '#22d3ee',
    tags: ['1-File HTML Supported', 'Global Leaderboard', 'Creator Credit'],
    aiToolsUsed: ['Any AI Tool', 'build-arcade-game SKILL'],
    creator: {
      name: 'Global Community',
      country: 'IN',
      socials: {
        github: 'keshavsingh3197'
      }
    },
    controls: [
      ['STEP 1', 'Download build-arcade-game SKILL.md'],
      ['STEP 2', 'Drop HTML or Three.js game & thumbnail'],
      ['STEP 3', 'Open PR — Reviewed & Published Live!']
    ],
    description:
      'Download our official AI Game-Builder Skill, create your own 2D or 3D browser game (even a single index.html file!), add your GitHub/YouTube/Instagram/Facebook username and country code, and submit a Pull Request to get featured globally!'
  }
];
