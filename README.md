# 如果你喜欢 Claude Code buddy 的终端陪伴感，这里有一款真正能长期玩的中文宠物游戏

[English Version](README.en.md)

---

## 游戏画面预览

![预览 1](images/expectation/expectation-1.jpg)

![预览 2](images/expectation/expectation-2.jpg)

![预览 3](images/expectation/expectation-3.jpg)

![预览 4](images/expectation/expectation-4.jpg)

![预览 5](images/expectation/expectation-5.jpg)

![预览 6](images/expectation/expectation-6.jpg)

![预览 7](images/expectation/expectation-7.jpg)

![预览 8](images/expectation/expectation-8.jpg)

---

好吧，说实话，上面那些是我们的理想画面。

但这是一款 CLI 终端游戏，不是 3A 大作。终端里跑不出那种画面，我们也不打算骗你。

真实的游戏长这样 👇

![真实主菜单](images/中文/01-main-menu.jpg)

![真实战斗](images/中文/05-1-battle.jpg)

没有华丽的特效，没有 3D 建模，只有你和终端里那只会陪着你的宠物。

但说真的，玩起来比看起来上头得多。

---

如果你最近刷到过 `Claude Code` 的 `buddy` / 宠物讨论，你应该已经发现了一件事：

**大家并不排斥"在终端里养一个会陪你的小家伙"，甚至还挺吃这套。**

`Claude Code buddy` 让很多人第一次认真感受到：
终端里的陪伴感，原来可以做得这么自然。

而我想做的，是在这个方向上继续往前走一步，把这种"终端里有个会陪着你的存在"的感觉，延展成一款能长期玩的中文宠物养成游戏。

这就是 `wangmiao-pet-game`。

它不是对 `Claude Code` 的复刻，也不是一次性的体验展示。
它是一款离线单机 CLI 宠物养成游戏。你打开终端，就能领养一只宠物，给它起名字，喂它、训它、陪它聊天、带它打架、刷 Boss、穿装备、做成长，慢慢把它从普通养到神话。

如果你喜欢 `Claude Code buddy` 带来的那种感觉，但又想找一个**可以真正长期养、长期玩、长期推进的中文终端宠物游戏**，那这篇文章就是写给你的。

---

## 安装 / Install

```bash
npm install -g wangmiao-pet-game
# 或
pnpm add -g wangmiao-pet-game
```

不需要联网，不需要账号，安装后直接开玩。

---

## 主菜单 / 初见宠物

![主菜单 / 初见宠物](images/中文/01-main-menu.jpg)

---

## 这项目到底是什么？

一句话介绍：

**一个把"终端宠物"做成正式玩法的中文离线单机游戏。**

你在游戏里可以做这些事：

- 随机获得初始宠物，并亲自给它命名
- 喂食、训练、聊天，持续推进等级和亲密度
- 体验逐动作输出的回合制战斗
- 打普通战斗、精英狩猎、连续战斗
- 挑战每日 Boss、周本 Boss、等级 Boss
- 刷副本拿遗器、光锥和材料
- 通过商店、Boss 兑换、神秘商人补足养成资源
- 推进突破、觉醒、羁绊，把宠物养成真正的长期目标
- 每天看一次祈福签文，再决定今天适合刷什么

和很多偏展示型、短体验型的终端宠物项目不同，`wangmiao-pet-game` 的重点是：

**它是有长期内容和完整闭环的。**

不是看一眼、笑一下、关掉终端就结束。
而是你真的可以每天上线看它、养它、打几场、刷几件装备、做一点成长，然后慢慢把这只宠物养大。

---

## 为什么要从 Claude Code buddy 说起？

最近社区里围绕 `Claude Code buddy` 的讨论，实际上已经证明了一件事：

**开发者、终端玩家、AI 工具用户，对"命令行里有一个会陪着你的存在"这件事，是有天然兴趣的。**

而 `wangmiao-pet-game` 不是在讲"终端宠物有没有趣"，而是在回答另一个问题：

**如果把这件事认真做，会变成什么？**

我的答案是：

- 它应该不是只会卖萌
- 它应该有养成
- 它应该有成长反馈
- 它应该能聊天
- 它应该能战斗
- 它应该有 Boss 和长期目标
- 它应该有装备、资源、副本和日常循环
- 它应该让玩家愿意每天回来打开一次

换句话说：

**`Claude Code buddy` 代表的是一种成熟的终端陪伴体验，而 `wangmiao-pet-game` 选择把这种体验继续延展成一款独立游戏。**

---

## 现在能玩到什么

- `40` 种宠物：十二生肖 + 可爱萌宠 + 神兽系列 + 跃迁限定角色模板
- `6` 档稀有度：普通、稀有、SR、史诗、传说、神话
- `64` 个技能：普攻、主动、增益、减益、治疗、被动、大招
- `56` 种野怪
- `11` 个每日 Boss、`4` 个周本 Boss、`4` 个等级 Boss
- `9` 套遗器、`18` 把光锥模板（含跃迁限定两组共 8 把五星）
- `6` 个副本（T1-T10 分层）
- `3` 个周期挑战内容：周期排行 + 无限塔 + 特殊事件副本

---

## 装备 / 宠物成长

![装备](images/中文/02-equipment.jpg)

![宠物成长](images/中文/02-pet-growth.jpg)

---

## 核心玩法一览

### 养成系统

- **阶段式新手引导** — 首次开局会分阶段介绍养成、战斗、副本、遗器/光锥/行迹、商店和祈福，后续可在帮助菜单回看
- **喂食** — 提升经验、亲密度和心情
- **训练** — 消耗训练券，快速提升经验
- **聊天** — 根据性格、心情、时段触发不同回应
- **进化** — 普通 → 稀有 → SR → 史诗 → 传说 → 神话
- **养成加速** — 消耗漫游指南提升开拓者等级、消耗凝缩以太提升宠物等级：支持 +1、+10、用尽材料可达最高、一键拉满
- **玩家等级** — 独立于宠物等级的账号成长系统，上限 Lv.80

### 战斗系统

- **七属性、弱点与韧性削韧击破、全队战技点 SP、能量与插队终结技**
- **行动值时间轴与拉条/推条日志、命途、DoT 栈与引爆**
- **巡猎追击与毁灭再动**
- **编队战前可选秘技**
- **战报彩色分层、开战卡片预览与「即将行动」顺序提示**
- **元素异常**（潮湿 / 风痕 / 感电 / 光佑 / 蚀暗）与 Boss 多阶段机制
- **四宠编队** — 最多 4 只宠物同场，编队可命名，最多 5 套预设

### 终局演武

主菜单入口：混沌回忆（三连节点+评星）、虚构叙事（多波次+虚构伤害积分）、末日幻影（首领+弱点环境）；环境效果进战斗；联动展示页自动生成。

### 模拟宇宙

run-based 探索玩法：选择命途 → 逐节点推进（战斗/精英/事件/休整/交易/Boss）→ 获得祝福与奇物 → 击败 Boss → 结算；8 命途×5 祝福×3 档真实影响战斗；命途回响与构音升级；20 件奇物分 5 类；6 套位面饰品掉落；周常积分 6 阶段奖励（周一 4:00 重置）。

### 装备系统：遗器 / 光锥 / 行迹

- **遗器**：6 部位，主副词条 + 套装；强化与分解闭环
- **光锥**：每只 1 把，属性与被动进战斗；强化支持 +1 / +10 / 材料封顶 / 一键拉满（自动突破）
- **光锥核心**可铸造或定向兑换
- **行迹升级** — 用技能书和金币强化战技/终结技/治疗/妨害等节点；支持批量升到目标级或一键拉满
- **行迹专精** — 均衡 / 爆发 / 续航 / 控场 / 节奏（Lv.40 解锁）
- **构筑分析** — 单宠输出/生存/控场/速度阈值 + 编队流派、主副C、SP/速度轴、缺位与光锥契合

### 副本挑战（T1-T10 分层）

- 💠 遗器秘境 — 掉落遗器
- 🌟 光锥塔 — 掉落光锥核心，有概率直掉光锥
- 💰 金币矿场 — 专注产出金币
- 📖 经验秘境 — 专注产出经验
- 📚 技能书副本 — 专注产出技能书
- 🧱 综合材料副本 — 进化材料、突破材料

### 周期挑战

- 🏁 周期挑战排行 — 本周记录 + 历史记录
- 🗼 无限塔 — 长线爬塔，首通和重复挑战奖励不同
- 🎪 特殊事件副本 — 每周轮换主题，独立奖励池

### 跃迁（抽卡）

星琼、星轨通票 / 星轨专票；`160` 星琼换票（支持批量：1/10/自定义/按星琼最大张数）；新手池（通票、10 连按 8 张计、最多 50 抽、50 抽内 5★）、常驻池（通票、90/10 保底）、限定角色池与限定光锥池（专票、共享保底与大保底）；首期 UP：景元 / 花火 / 知更鸟 / 砂金，光锥：拂晓之前 / 游戏尘寰 / 夜色流光满溢 / 命运从未公平；重复伙伴加星魂、重复光锥加叠影。

### 其他系统

- **收藏图鉴** — 宠物图鉴 + 怪物图鉴 + 收藏奖励 + 系列成就；神兽契约：击败指定神兽敌人后可招募神兽
- **每日系统** — 签到、首次互动奖励、每日战斗任务
- **回流补给** — 长时间离线后再次登录会自动补发追赶资源
- **商店** — 补给、遗器、光锥、Boss 兑换、神秘商人
- **祈福** — 程序员终端黄历 × 宠物日签，每日 4:00 重置
- **挂机收益** — 离线最长结算 8 小时
- **编队共鸣** — 元素羁绊 + 队伍流派提示（持续伤害队 / 追击队等）
- **个人信息 / 帮助 / 数据面板 / 存档管理** — 修改开拓者名字、查看系统说明、账号统计，备份 / 恢复 / 导出

---

## 商店

![商店 1](images/中文/03-1-shop.jpg)

![商店 2](images/中文/03-2-shop.jpg)

![商店 3](images/中文/03-3-shop.jpg)

---

## 宠物工具技能

| 技能 | 说明 |
|---|---|
| 🕐 时间 | 查看当前时间 |
| 🧮 计算器 | 支持 `+ - * / ( ) %` |
| 🍽️ 今天吃什么 | 默认候选：肯德基 / 大食堂 / 泡面；支持随机、新增、删除 |
| 📈 股票 | 自选股实时行情 |
| 🔥 热搜 | 微博、抖音、B站、GitHub 等 18 个平台 |
| 📍 定位与天气 | IP 定位 + 实况天气 + 逐日预报 |

![股票行情](images/中文/06-stock.jpg)

---

## 祈福

![祈福 1](images/中文/04-1-fortune.jpg)

![祈福 2](images/中文/04-2-fortune.jpg)

---

## 战斗

![战斗 1](images/中文/05-1-battle.jpg)

![战斗 2](images/中文/05-2-battle.jpg)

![战斗 3](images/中文/05-3-battle.jpg)

![战斗 4](images/中文/05-4-battle.jpg)

![战斗 5](images/中文/05-5-battle.jpg)

---

## 开服邮件与兑换码

**系统邮件**：主菜单 **邮箱** → 领取「开服赠礼」一封（每存档一次）：

- 星琼 ×16000
- 四套 5★ 遗器套装（大公 / 信使 / 龙骨 / 圣骑士，各 6 部位 +0）
- 四把限定光锥各 1（叠影 1）：拂晓之前 / 游戏尘寰 / 夜色流光满溢 / 命运从未公平

**兑换码**（设置 → 输入兑换码）：

```text
开服星琼补给甲
开服养成材料乙
开服光锥遗器材料丙
开服周常福利丁
```

- **甲**：星琼、星轨通票、星轨专票（便于跃迁）
- **乙**：突破材料、进化石、技能书、觉醒核心（行迹/晋阶向）
- **丙**：遗器尘埃、光锥核心、金币（强化/铸造）
- **丁**：每周可领一次（周常材料）

---

## 适合什么样的人玩？

- 喜欢 `Claude Code buddy` 这种终端宠物感觉的人
- 喜欢 CLI / 终端氛围的人
- 喜欢养成、数值、成长反馈的人
- 喜欢刷本、刷装备、做长期推进的人
- 想找一个不需要重客户端的轻量游戏的人
- 想在工作、学习、开发间隙打开玩两分钟的人
- 想养一只"会聊天、会成长、会打架"的数字宠物的人

---

## 不懂开发，能装吗？

可以，而且不难。两步搞定：

### 第一步：安装 Node.js

1. 打开 [Node.js 官网下载页](https://nodejs.org/en/download)
2. 下载 **LTS（长期支持版）**
3. 双击安装包，一路点"下一步"
4. 安装完成后，重新打开终端

验证安装：

```bash
node -v
npm -v
```

### 第二步：安装游戏

```bash
npm install -g wangmiao-pet-game
wm
```

如果你平时用 pnpm：

```bash
pnpm add -g wangmiao-pet-game
wm
```

---

## 启动命令

```bash
wm          # 开始游戏
wm p        # 开始游戏
wm -v       # 显示版本
wm -h       # 显示帮助
```

完整命令：

```bash
wangmiao-pet-game              # 开始游戏
wangmiao-pet-game play         # 开始游戏
wangmiao-pet-game --version    # 显示版本
wangmiao-pet-game --help       # 显示帮助
```

---

## 存档

```bash
~/.pet-cli/save.json
```

游戏内主菜单也提供：

- `💾 存档管理`：创建备份 / 恢复备份 / 导出可读 JSON
- `📊 数据面板`：查看账号、宠物、挑战和资源概况
- `❓ 帮助`：回看资源说明、系统介绍、重置规则和术语

```bash
wm save-path    # 查看存档路径
wm reset        # 重置存档
```

---

## 项目结构

```text
Claude-Code-buddy-game/
├── bin/
│   └── pet-game.js                # CLI 入口（commander）
├── src/
│   ├── cli/
│   │   ├── display.js             # 终端渲染与状态展示
│   │   ├── battleLog.js           # 战斗日志高亮
│   │   └── menus/                 # 主菜单 / 宠物 / 战斗 / Boss / 商店 / 背包 / 副本 / 终局演武等
│   ├── config/
│   │   ├── game.config.js         # 全局数值、资源、战斗消耗
│   │   ├── skills.config.js       # 技能总表
│   │   ├── skills/                # 技能分族配置
│   │   ├── pets.config.js         # 宠物模板汇总
│   │   ├── pets/                  # 生肖 / 萌宠 / 神兽分表
│   │   ├── enemies.config.js      # 野怪模板汇总
│   │   ├── enemies/               # 分层野怪与战斗扩展
│   │   ├── boss.config.js         # Boss 池
│   │   ├── endgame/               # 终局模式与环境目录（modesCatalog / environmentCatalog）
│   │   ├── ShopConfig.js          # 商店货架与价格
│   │   ├── unitLinkageRegistry.js # 单位联动注册
│   │   ├── characterTemplates.js  # 角色模板
│   │   ├── summonTemplates.js     # 召唤模板
│   │   ├── skillScripts/          # 技能脚本注册
│   │   └── changelog.json         # 发版日志
│   ├── core/
│   │   ├── battle.js              # 战斗引擎入口
│   │   ├── battleEnvironment.js   # 战斗环境效果
│   │   ├── battleModifiers.js     # buff / debuff / DOT / 控制
│   │   ├── battle*.js             # 时间轴、韧性、终结技、召唤等拆分模块
│   │   ├── stats.js               # 属性计算
│   │   ├── evolution.js           # 进化逻辑
│   │   └── experience.js          # 经验曲线
│   ├── i18n/                      # 中英文文案
│   ├── logic/
│   │   ├── Equipment.js           # 遗器 / 光锥定义、生成、强化
│   │   └── EquipManager.js        # 穿戴、套装、装备属性汇总
│   ├── models/
│   │   ├── SaveData.js            # 存档结构创建
│   │   └── SaveDataNormalizer.js  # 存档规范化
│   ├── services/
│   │   ├── BattleService.js
│   │   ├── BattleSettlement.js
│   │   ├── ChainBattleService.js
│   │   ├── TeamBattleService.js   # 编队战调度
│   │   ├── TeamBattleSettlement.js
│   │   ├── teamBattleRunner.js
│   │   ├── endgameBattleService.js
│   │   ├── endgameStateService.js
│   │   ├── endgameSquad.js
│   │   ├── showcasePageService.js # 联动展示页
│   │   ├── BossService.js
│   │   ├── BondService.js
│   │   ├── BuildAnalysisService.js # 构筑分析
│   │   ├── ChallengeService.js    # 周期挑战 / 无限塔 / 事件副本
│   │   ├── CollectionService.js   # 宠物图鉴 / 怪物图鉴 / 收藏奖励 / 系列成就
│   │   ├── DungeonService.js
│   │   ├── DivinePetService.js    # 神兽契约与神兽招募
│   │   ├── FortuneService.js
│   │   ├── LightConeForgeService.js
│   │   ├── LoadoutService.js      # 装备方案
│   │   ├── RedeemService.js
│   │   ├── RelicService.js
│   │   ├── ResourceService.js
│   │   ├── ShopService.js
│   │   ├── SkillGrowthService.js  # 技能升级 / 专精
│   │   └── Utility / News / Location 系列服务
│   ├── storage/
│   │   ├── StorageAdapter.js
│   │   └── LocalStorage.js
│   ├── ui/
│   │   └── EquipmentMenu.js       # 装备管理 UI
│   └── utils/
│       ├── Migrator.js            # 旧档迁移
│       ├── package.js             # 运行时包信息读取
│       ├── path.js
│       ├── random.js
│       └── time.js
├── images/                        # README 预览图
├── build.js
├── LICENSE
└── dist/                          # 构建产物
```

---

## 卸载

```bash
npm uninstall -g wangmiao-pet-game
# 或
pnpm remove -g wangmiao-pet-game
```

存档文件不会自动删除，如需彻底清除请手动删除 `~/.pet-cli/save.json`。

---

## 常见问题

### 输入 `wm` 提示找不到命令？

1. 重新打开终端
2. 再执行一次安装命令
3. 再输入 `wm -v`

### 游戏要联网吗？

核心养成和本地存档不依赖联网。新闻、天气、股票等宠物工具技能需要联网。

### 存档在哪里？

```bash
wm save-path
```

---

## 许可证

本项目采用 **学习用途专用许可（Learning-Only License）**。

**允许：**

- 个人学习、研究、阅读源码
- 非商业的本地运行、修改与实验
- 在注明来源的前提下，用于学习分享、教学演示
- 二次开发（须保留作者名字 `wangmiaozero`）

**禁止：**

- 任何形式的商业使用（包括但不限于售卖、收费分发、商用部署、商业服务、广告变现）
- 将本项目整体或部分用于商业产品、闭源商用二次开发
- 移除或篡改版权与许可声明后再次发布
- 二次开发时抹去、替换或不标注原作者名字

版权所有 © wangmiaozero。保留所有未明确授予的权利。

如需商用授权，请联系作者另行协商。

---

## 最后

很多人看到 `Claude Code buddy`，会觉得那种终端陪伴感很妙。

**`wangmiao-pet-game` 选择把这种陪伴继续做成一款真的能长期玩的宠物游戏。**

```bash
npm install -g wangmiao-pet-game
wm
```

从今天开始，在你的终端里，养一只真正会陪着你的宠物。
