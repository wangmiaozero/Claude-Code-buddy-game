# If You Like the Terminal Companion Feel of Claude Code Buddy, Here's a Pet Game You Can Actually Play Long-Term

[中文版](README.md)

---

## Game Preview

![Preview 1](images/expectation/expectation-1.jpg)

![Preview 2](images/expectation/expectation-2.jpg)

![Preview 3](images/expectation/expectation-3.jpg)

![Preview 4](images/expectation/expectation-4.jpg)

![Preview 5](images/expectation/expectation-5.jpg)

![Preview 6](images/expectation/expectation-6.jpg)

![Preview 7](images/expectation/expectation-7.jpg)

![Preview 8](images/expectation/expectation-8.jpg)

---

Okay, let's be honest — those were our dream visuals.

But this is a CLI terminal game, not a AAA title. You can't render that kind of graphics in a terminal, and we're not going to pretend otherwise.

Here's what the game actually looks like 👇

![Actual Main Menu](images/中文/01-main-menu.jpg)

![Actual Battle](images/中文/05-1-battle.jpg)

No fancy effects, no 3D models — just you and a pet that stays with you in the terminal.

But honestly? It's way more addictive than it looks.

---

If you've seen the recent `Claude Code` `buddy` / pet discussions, you've probably noticed something:

**People genuinely enjoy the idea of having a little companion in their terminal.**

`Claude Code buddy` showed many people for the first time that a terminal companion can feel surprisingly natural.

What I wanted to do was take that feeling one step further — turn "having something that stays with you in the terminal" into a full pet-raising game you can play long-term.

That's `wangmiao-pet-game`.

It's not a clone of `Claude Code`. It's not a one-time demo.
It's an offline, single-player CLI pet game. Open your terminal, adopt a pet, name it, feed it, train it, chat with it, take it into battle, farm bosses, equip gear, and slowly raise it from Common all the way to Mythic.

If you liked what `Claude Code buddy` brought to the table but want **a terminal pet game you can actually raise, play, and progress through long-term**, this is for you.

---

## Install

```bash
npm install -g wangmiao-pet-game
# or
pnpm add -g wangmiao-pet-game
```

No account. No server. No online requirement. Install and play immediately.

---

## Main Menu / First Look

![Main Menu](images/中文/01-main-menu.jpg)

---

## What Is This Project?

In one sentence:

**A Chinese offline single-player game that turns "terminal pet" into real gameplay.**

Here's what you can do in the game:

- Get random starter pets and name them yourself
- Feed, train, and chat to build EXP, intimacy, and mood
- Experience turn-by-turn combat with detailed action logs
- Fight normal battles, elite hunts, and consecutive battles
- Challenge daily bosses, weekly bosses, and level bosses
- Farm dungeons for relics, light cones, and materials
- Use shops, boss exchanges, and mystery merchants for resources
- Push through breakthroughs, awakenings, and bonds for long-term goals
- Check your daily fortune before deciding what to farm

Unlike many demo-style terminal pet projects, `wangmiao-pet-game` focuses on:

**Long-term content with a complete gameplay loop.**

Not something you look at once, smile, and close the terminal.
You can log in every day, check on your pet, feed it, fight a few rounds, farm some gear, make a bit of progress, and slowly raise it over time.

---

## Why Start from Claude Code Buddy?

The recent community discussion around `Claude Code buddy` has proven something:

**Developers, terminal enthusiasts, and AI tool users have a natural interest in "having something that stays with you in the command line."**

`wangmiao-pet-game` isn't asking "are terminal pets fun?" — it's answering a different question:

**What happens when you take this seriously?**

My answer:

- It shouldn't just be cute
- It should have progression
- It should have growth feedback
- It should be able to chat
- It should be able to fight
- It should have bosses and long-term goals
- It should have gear, resources, dungeons, and daily loops
- It should make players want to come back every day

In other words:

**`Claude Code buddy` represents a mature terminal companion experience. `wangmiao-pet-game` extends that experience into a standalone game.**

---

## What's In The Game

- `40` pet species: Chinese zodiac + cute pets + divine beasts + warp-limited character templates
- `6` rarity tiers: Common, Rare, SR, Epic, Legendary, Mythic
- `64` skills: basic attacks, actives, buffs, debuffs, heals, passives, ultimates
- `56` monsters
- `11` daily bosses, `4` weekly bosses, `4` level bosses
- `9` relic sets, `18` light cone templates (including 8 five-star warp-limited)
- `6` dungeon types (T1-T10 tiers)
- `3` challenge tracks: weekly board + Endless Tower + rotating event dungeon

---

## Equipment / Pet Growth

![Equipment](images/中文/02-equipment.jpg)

![Pet Growth](images/中文/02-pet-growth.jpg)

---

## Core Gameplay

### Progression System

- **Guided Onboarding** — First-time players get phased introductions to raising, combat, dungeons, relics/light cones/traces, shops, and fortune
- **Feed** — Gain EXP, intimacy, and mood
- **Train** — Spend training tickets for fast EXP
- **Chat** — Responses vary by personality, mood, and time of day
- **Evolution** — Common → Rare → SR → Epic → Legendary → Mythic
- **Quick Leveling** — Spend materials to boost trailblazer level or pet level: +1, +10, max affordable, or one-click max
- **Player Level** — Account-level growth system independent of pet level, cap Lv.80

### Combat System

- **7 attributes, weakness break with toughness, team skill points (SP), energy and ultimate insertion**
- **Action value timeline with speed manipulation logs, paths, DoT stacking and detonation**
- **Hunt follow-up attacks and Destruction extra turns**
- **Pre-battle technique selection for team fights**
- **Color-coded battle reports, opening card preview, and "next to act" order hints**
- **Elemental anomalies** (Wet / Wind Shear / Shocked / Light Blessing / Corrosion) and multi-phase boss mechanics
- **4-pet team** — Up to 4 pets in battle, nameable teams, up to 5 presets

### Endgame Modes

Memory of Chaos (3-node chains + star rating), Pure Fiction (multi-wave + fictional damage scoring), Apocalyptic Phantom (boss + weakness environment); environment effects carry into combat; showcase pages auto-generated.

### Simulated Universe

Run-based roguelike mode: choose a path → progress through nodes (battle/elite/event/rest/trade/boss) → collect blessings and curios → defeat boss → settle rewards; 8 paths × 5 blessings × 3 tiers with real combat impact; path resonance and construct upgrades; 20 curios in 5 categories; 6 planar ornament sets; weekly scoring with 6-stage rewards (resets Monday 4:00 AM).

### Equipment: Relics / Light Cones / Traces

- **Relics**: 6 slots, main + sub stats + set bonuses; enhance and salvage loop
- **Light Cones**: 1 per pet, stats and passives in combat; enhance +1 / +10 / max affordable / one-click max (auto ascension)
- **Light Cone Cores** for forging or targeted exchange
- **Trace Upgrades** — Spend skill books and gold to enhance skill/ultimate/heal/debuff nodes; bulk upgrade to target or one-click max
- **Trace Specialization** — Balance / Burst / Sustain / Control / Tempo (unlocks at Lv.40)
- **Build Analysis** — Per-pet DPS/survival/control/speed thresholds + team archetype, main/sub DPS, SP/speed axis, gaps and light cone synergy

### Dungeons (T1-T10 Tiers)

- 💠 Relic Realm — Drops relics
- 🌟 Light Cone Tower — Drops light cone cores, chance to drop light cones
- 💰 Gold Ruins — Gold farming
- 📖 EXP Ruins — EXP farming
- 📚 Skill Ruins — Skill book farming
- 🧱 Material Ruins — Evolution and breakthrough materials

### Challenge Cycle

- 🏁 Weekly Challenge Board — Weekly and all-time records
- 🗼 Endless Tower — Long-term climb with milestone rewards
- 🎪 Event Dungeon — Rotating weekly theme with unique rewards

### Warp (Gacha)

Stellar Jade, Star Rail Passes / Special Passes; `160` jade per ticket (batch: 1/10/custom/max); Beginner banner (passes, 10-pull costs 8, max 50 pulls, guaranteed 5★ within 50), Standard banner (passes, 90/10 pity), Limited Character and Limited Light Cone banners (special passes, shared pity and guaranteed); first UP: Jing Yuan / Sparkle / Robin / Topaz, light cones: Before Dawn / Earthly Escapade / Flowing Nightglow / Fate Is Never Fair; duplicate pets add Eidolons, duplicate light cones add Superimposition.

### Other Systems

- **Collection Center** — Pet codex + monster codex + collection rewards + series achievements; divine contracts: defeat specific divine beast enemies to recruit them
- **Daily System** — Check-in, first-action rewards, daily battle missions
- **Catch-up Rewards** — Returners receive one-time catch-up resources after long absence
- **Shop** — Supply, relic, light cone, boss exchange, mystery merchant
- **Fortune** — Programmer terminal almanac × pet daily fortune, resets at 4:00 AM
- **Offline Rewards** — Up to 8 hours of offline earnings
- **Team Resonance** — Elemental bonds + team archetype hints (DoT team / follow-up team, etc.)
- **Profile / Help / Stats / Save Management** — Rename trailblazer, view system guide, account stats, backup / restore / export

---

## Shop

![Shop 1](images/中文/03-1-shop.jpg)

![Shop 2](images/中文/03-2-shop.jpg)

![Shop 3](images/中文/03-3-shop.jpg)

---

## Pet Utility Skills

| Skill | Description |
|---|---|
| 🕐 Time | Show current time |
| 🧮 Calculator | Supports `+ - * / ( ) %` |
| 🍽️ What to Eat | Random meal picker with add/remove |
| 📈 Stocks | Real-time watchlist |
| 🔥 Hot News | 18 platforms including Weibo, Douyin, Bilibili, GitHub |
| 📍 Location & Weather | IP location + live weather + daily forecast |

![Stocks](images/中文/06-stock.jpg)

---

## Fortune

![Fortune 1](images/中文/04-1-fortune.jpg)

![Fortune 2](images/中文/04-2-fortune.jpg)

---

## Battle

![Battle 1](images/中文/05-1-battle.jpg)

![Battle 2](images/中文/05-2-battle.jpg)

![Battle 3](images/中文/05-3-battle.jpg)

![Battle 4](images/中文/05-4-battle.jpg)

![Battle 5](images/中文/05-5-battle.jpg)

---

## Launch Mail & Redeem Codes

**System Mail**: Main menu **Mailbox** → Claim "Launch Gift" (once per save):

- Stellar Jade ×16000
- Four 5★ relic sets (Duke / Messenger / Dragon Bone / Paladin, 6 pieces each +0)
- Four limited light cones ×1 (Superimposition 1): Before Dawn / Earthly Escapade / Flowing Nightglow / Fate Is Never Fair

**Redeem Codes** (Settings → Enter redeem code):

```text
开服星琼补给甲
开服养成材料乙
开服光锥遗器材料丙
开服周常福利丁
```

- **甲 (A)**: Stellar Jade, Star Rail Passes, Special Passes
- **乙 (B)**: Breakthrough materials, evolution stones, skill books, awakening cores
- **丙 (C)**: Relic dust, light cone cores, gold
- **丁 (D)**: Weekly claimable (weekly materials)

---

## Who Is This For?

- People who like the terminal pet feel of `Claude Code buddy`
- CLI / terminal enthusiasts
- People who enjoy progression, stats, and growth feedback
- People who like farming dungeons and gear for long-term goals
- Anyone looking for a lightweight game that doesn't need a heavy client
- Anyone who wants to play for 2 minutes between work, study, or coding sessions
- Anyone who wants a digital pet that chats, grows, and fights

---

## Don't Know How to Code? Can You Still Install It?

Yes, and it's easy. Two steps:

### Step 1: Install Node.js

1. Go to the [Node.js download page](https://nodejs.org/en/download)
2. Download the **LTS (Long Term Support)** version
3. Run the installer, click "Next" through everything
4. Reopen your terminal after installation

Verify:

```bash
node -v
npm -v
```

### Step 2: Install the Game

```bash
npm install -g wangmiao-pet-game
wm
```

If you use pnpm:

```bash
pnpm add -g wangmiao-pet-game
wm
```

---

## Commands

```bash
wm          # Start game
wm p        # Start game
wm -v       # Show version
wm -h       # Show help
```

Full commands:

```bash
wangmiao-pet-game              # Start game
wangmiao-pet-game play         # Start game
wangmiao-pet-game --version    # Show version
wangmiao-pet-game --help       # Show help
```

---

## Save Data

```bash
~/.pet-cli/save.json
```

In-game main menu also provides:

- `💾 Save Management`: Create backup / restore backup / export readable JSON
- `📊 Stats Panel`: View account, pet, challenge, and resource overview
- `❓ Help`: Review resource descriptions, system guides, reset rules, and terminology

```bash
wm save-path    # Show save path
wm reset        # Reset save and start over
```

---

## Project Structure

```text
Claude-Code-buddy-game/
├── bin/
│   └── pet-game.js                # CLI entry (commander)
├── src/
│   ├── cli/
│   │   ├── display.js             # Terminal rendering & status display
│   │   ├── battleLog.js           # Battle log highlighting
│   │   └── menus/                 # Main / pet / battle / Boss / shop / bag / dungeon / endgame, etc.
│   ├── config/
│   │   ├── game.config.js         # Global numbers, resources, battle costs
│   │   ├── skills.config.js       # Skill master table
│   │   ├── skills/                # Per-family skill configs
│   │   ├── pets.config.js         # Pet template index
│   │   ├── pets/                  # Zodiac / cute / divine pet tables
│   │   ├── enemies.config.js      # Wild enemy template index
│   │   ├── enemies/               # Tiered enemies & battle extensions
│   │   ├── boss.config.js         # Boss pool
│   │   ├── endgame/               # Endgame modes & environments
│   │   ├── ShopConfig.js          # Shop shelves & prices
│   │   ├── unitLinkageRegistry.js # Unit linkage registry
│   │   ├── characterTemplates.js  # Character templates
│   │   ├── summonTemplates.js     # Summon templates
│   │   ├── skillScripts/          # Skill script registry
│   │   └── changelog.json         # Release changelog
│   ├── core/
│   │   ├── battle.js              # Battle engine entry
│   │   ├── battleEnvironment.js   # Battle environment effects
│   │   ├── battleModifiers.js     # buff / debuff / DOT / control
│   │   ├── battle*.js             # Timeline, toughness, ult, summons, etc.
│   │   ├── stats.js               # Stat calculation
│   │   ├── evolution.js           # Evolution logic
│   │   └── experience.js          # XP curves
│   ├── i18n/                      # zh / en copy
│   ├── logic/
│   │   ├── Equipment.js           # Relics / light cones define, roll, upgrade
│   │   └── EquipManager.js        # Equip, sets, gear stat aggregation
│   ├── models/
│   │   ├── SaveData.js            # Save schema creation
│   │   └── SaveDataNormalizer.js  # Save normalization
│   ├── services/
│   │   ├── BattleService.js
│   │   ├── BattleSettlement.js
│   │   ├── ChainBattleService.js
│   │   ├── TeamBattleService.js   # Squad battle orchestration
│   │   ├── TeamBattleSettlement.js
│   │   ├── teamBattleRunner.js
│   │   ├── endgameBattleService.js
│   │   ├── endgameStateService.js
│   │   ├── endgameSquad.js
│   │   ├── showcasePageService.js # Linkage showcase page
│   │   ├── BossService.js
│   │   ├── BondService.js
│   │   ├── BuildAnalysisService.js # Build analysis
│   │   ├── ChallengeService.js    # Cycle challenge / infinite tower / event dungeons
│   │   ├── CollectionService.js   # Pet / monster codex, collection rewards, series achievements
│   │   ├── DungeonService.js
│   │   ├── DivinePetService.js    # Divine pet contract & recruit
│   │   ├── FortuneService.js
│   │   ├── LightConeForgeService.js
│   │   ├── LoadoutService.js      # Gear loadouts
│   │   ├── RedeemService.js
│   │   ├── RelicService.js
│   │   ├── ResourceService.js
│   │   ├── ShopService.js
│   │   ├── SkillGrowthService.js  # Skill level / mastery
│   │   └── Utility / News / Location services
│   ├── storage/
│   │   ├── StorageAdapter.js
│   │   └── LocalStorage.js
│   ├── ui/
│   │   └── EquipmentMenu.js       # Equipment management UI
│   └── utils/
│       ├── Migrator.js            # Legacy save migration
│       ├── package.js             # Runtime package info
│       ├── path.js
│       ├── random.js
│       └── time.js
├── images/                        # README preview images
├── build.js
├── LICENSE
└── dist/                          # Build output
```

---

## Uninstall

```bash
npm uninstall -g wangmiao-pet-game
# or
pnpm remove -g wangmiao-pet-game
```

Your local save file is not removed automatically. Delete `~/.pet-cli/save.json` to fully clean up.

---

## FAQ

### `wm` command not found?

1. Reopen your terminal
2. Run the install command again
3. Try `wm -v`

### Does the game require internet?

Core gameplay and local saves work offline. Pet utility skills like news, weather, and stocks require internet.

### Where is my save file?

```bash
wm save-path
```

---

## License

This project is released under a **Learning-Only License**.

**Allowed:**

- Personal learning, research, and reading the source code
- Non-commercial local use, modification, and experimentation
- Educational sharing or teaching demos with attribution
- Derivative / secondary development (must retain the author name `wangmiaozero`)

**Prohibited:**

- Any commercial use (including but not limited to selling, paid distribution, commercial deployment, commercial services, or monetization via ads)
- Using this project, in whole or in part, in commercial products or closed-source commercial derivatives
- Redistributing after removing or altering copyright and license notices
- Derivative works that remove, replace, or omit credit to the original author

Copyright © wangmiaozero. All rights not expressly granted are reserved.

For commercial licensing, please contact the author.

---

## One Last Thing

Many people saw `Claude Code buddy` and thought the terminal companion feel was brilliant.

**`wangmiao-pet-game` takes that companion feel and turns it into a game you can actually play long-term.**

```bash
npm install -g wangmiao-pet-game
wm
```

Start today. Raise a pet that truly stays with you in your terminal.
