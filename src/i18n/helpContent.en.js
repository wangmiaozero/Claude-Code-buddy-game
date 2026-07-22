/**
 * Help topics (English) — same keys as HELP_TOPICS
 */
const SIM_EN = {
  title: 'Simulated Universe',
  sections: [
    { subtitle: 'Overview', lines: [
      'Simulated Universe: independent run-based exploration from the main menu.',
      'Pick difficulty I–IV → Path → nodes (blessings, curios, events) → boss → settlement.',
      'Blessings, curios, and run gold reset after settlement; account rewards include jade, planar ornaments, weekly points.',
    ]},
    { subtitle: 'Difficulty', lines: [
      'I: baseline; no enemy scaling; standard rewards.',
      'II: +25% enemy HP/ATK; +30% boss pressure; +25% rewards/points; +8% blessing quality.',
      'III: +60% HP/ATK; +1 elite; +60% rewards/points; +15% blessing quality.',
      'IV: ×2 HP/ATK; stronger elite/boss; ×2 rewards/points; +25% blessing quality; +35% planar drop rate.',
    ]},
    { subtitle: 'Path & blessings', lines: [
      'Choose a Path (Destruction, Hunt, Erudition, Harmony, Nihility, Preservation, Abundance, Remembrance).',
      'Three blessing tiers: normal / rare / core; all affect real combat stats.',
      'Obtain from combat, events, rest, and trade nodes; path blessings appear more often.',
    ]},
    { subtitle: 'Resonance & chords', lines: [
      'At 5 path blessings: unlock Path Resonance (powerful skill). At 8: chord upgrade.',
    ]},
    { subtitle: 'Curios', lines: [
      'Curios are passive run modifiers: resource, damage, survival, event, or blessing-linked.',
    ]},
    { subtitle: 'Node types', lines: [
      '⚔️ Combat, 💀 Elite, ❓ Event, 🏕️ Rest, 🏪 Trade, 👹 Boss',
    ]},
    { subtitle: 'Weekly', lines: [
      'Score per run; weekly reset (Mon 4:00); cap 5000/week; milestone rewards include gold, jade, passes, materials.',
    ]},
  ],
};

export const HELP_TOPICS_EN = {
  resources: {
    title: 'Resources',
    sections: [
      { subtitle: 'Basic', lines: [
        '💰 Gold — main currency; battles, check-in, offline.',
        '🍖 Food — feed pets; bond & mood; check-in / offline.',
        '📋 Training tickets — training EXP; check-in.',
        '⚡ Stamina — battles / dungeons; +10/h; cap 240; potions can overflow to 2400.',
        '💎 Stellar Jade — rare; 160 = 1 Star Rail Pass or Special Pass in Warp.',
        '🎫 Star Rail Pass — beginner & standard pools; 10-pull beginner uses 8 passes.',
        '🎫 Star Rail Special Pass — limited character & limited light-cone pools; pity shared per type.',
      ]},
      { subtitle: 'Warp', lines: [
        'Main menu Warp: single / ten-pull, history, pity summary in header.',
        'Beginner: Pass, 8 per 10-pull, up to 50 pulls, 5★ within 50.',
        'Standard: Pass, 5★ at 90, 4★ at 10.',
        'Limited char: special pass, 90/10, 5★ 50/50 and hard pity (shared).',
        'Limited LC: 80/10, 5★ 75/25 and hard pity (shared).',
        'Duplicate char → eidolon +1; duplicate LC → superimpose +1 (max → relic dust).',
      ]},
      { subtitle: 'Advanced', lines: [
        '🔮 Evolution mats — evolutions; elite & dungeons.',
        '📖 Skill books — skill growth; book dungeon & shop.',
        '🌟 Mythic fragments — high-tier evolution.',
        '🏅 Boss tokens — level-boss cost; from bosses.',
        '📦 Chests — open in bag for random loot.',
        '🧪 Stamina potions — +10 STA each; can overflow.',
      ]},
      { subtitle: 'Equipment mats', lines: [
        '🔷 Light-cone cores — forge / exchange; Light-Cone tower.',
        '✨ Relic dust — enhance relics; from dismantle.',
        '🐉 Divine sigils — divine contract; from divine bosses.',
      ]},
    ],
  },
  systems: {
    title: 'Core systems',
    sections: [
      { subtitle: 'Raising pets', lines: [
        'Feed (food), train (tickets), chat (free; daily first chat gives gold), companion days (login).',
        'Growth Boost menu: Traveler’s Guides and condensed aether for bulk level-up.',
      ]},
      { subtitle: 'Trailblazer & team', lines: [
        'Rename Trailblazer in Profile; pet names are template-locked in this version.',
        'Account level vs pet level; both gain EXP from battle results.',
        'Up to 4 in team; leader matches main menu active pet.',
      ]},
      { subtitle: 'Rarity & evolution', lines: [
        'Common → Rare → SR → Epic → Legendary → Mythic; all pets can reach Mythic with requirements.',
      ]},
      { subtitle: 'Bond & mood', lines: [
        'Bond tiers and mood (excited / happy / calm / tired / down) change battle & training efficiency.',
      ]},
      { subtitle: 'Traces & specialization', lines: [
        'Traces: skill/ult nodes; costs books and gold. Spec at Lv.40: balanced, burst, sustain, control, tempo.',
      ]},
      { subtitle: 'Mail & codes', lines: [
        'System mail: one-time per save (see in-game). Redeem codes in Settings. Codes listed in README.user.',
      ]},
      { subtitle: 'Return & tools', lines: [
        '7+ days away: return bundle on login. Help, stats, saves, and codex are on the main menu.',
      ]},
    ],
  },
  battle: {
    title: 'Battle & dungeons',
    sections: [
      { subtitle: 'Battle types', lines: [
        'Normal / Training / Elite / Chain: stamina costs and rewards differ; chain grants streak bonus.',
      ]},
      { subtitle: 'Dungeons', lines: [
        'Relic Cavern T1–10, Light-Cone tower T1–10, mat dungeons, infinite tower, rotating event dungeons.',
      ]},
      { subtitle: 'Elements', lines: [
        '7 types: Physical, Fire, Ice, Thunder, Wind, Quantum, Imaginary. Advantage ×1.5, disadvantage ×0.67.',
      ]},
      { subtitle: 'Toughness & break', lines: [
        'Weakness types reduce toughness; break deals extra damage and delay; effects depend on element.',
      ]},
      { subtitle: 'SP, energy, ult, technique', lines: [
        'SP is team-shared; basics refund SP, skills cost SP. Energy is per unit for ultimates. Queued ult in timeline.',
        'Technique: one-off pre-battle choice on solo and team battles.',
      ]},
      { subtitle: 'Log cheatsheet', lines: [
        'Look for [SP], [Energy], [Break], [Toughness], [DoT], [Advance], [Delay], follow-up, path event lines in colored log.',
      ]},
      { subtitle: 'Endgame', lines: [
        'Memory of Chaos, Pure Fiction, Apocalyptic: different rules, stars, environment effects — see in-game endgame menu.',
      ]},
    ],
  },
  equipment: {
    title: 'Relics · Light Cones · Traces',
    sections: [
      { subtitle: 'Relics', lines: [
        '6 slots, 2pc/4pc sets, enhance with dust + gold, dismantle for dust.',
      ]},
      { subtitle: 'Light cones', lines: [
        'One per pet; from tower, forge, or exchange; enhance Lv.1–80.',
      ]},
      { subtitle: 'Traces', lines: [
        'Upgrade nodes in pet menu; spec switch and build hints available.',
      ]},
      { subtitle: 'Entry points', lines: [
        'Main menu “Relics·Light Cones·Traces” and bag “build” both ask for target pet/character first.',
      ]},
    ],
  },
  reset: {
    title: 'Reset rules',
    sections: [
      { subtitle: 'Daily (4:00)', lines: [
        'Check-in, first chat/feed/train, daily battle task, daily boss, fortune, mystery merchant.',
      ]},
      { subtitle: 'Weekly (Mon 4:00)', lines: [
        'Weekly boss attempts, challenge weekly board, event dungeon rotation & attempts.',
      ]},
      { subtitle: 'Other', lines: [
        'Stamina regen continuous; level boss uses tokens forever; infinite tower week vs history',
      ]},
    ],
  },
  simUniverse: SIM_EN,
  glossary: {
    title: 'Glossary',
    sections: [
      { subtitle: 'Rarity', lines: [
        'SR — Super Rare; SSR — often used for Epic tier.',
      ]},
      { subtitle: 'Stats', lines: [
        'HP, MP, ATK, DEF, SPD, CRIT as shown on panels.',
      ]},
      { subtitle: 'Combat', lines: [
        'SP = skill points (team), DoT, AoE, buff / debuff — same as common RPG terms.',
      ]},
      { subtitle: 'Dungeons', lines: [
        'T1–T10 = difficulty tier; CD = cooldown.',
      ]},
    ],
  },
};
