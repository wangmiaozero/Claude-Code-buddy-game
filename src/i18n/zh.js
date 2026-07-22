/**
 * 中文字典（合并入口）
 */
import { zhBase } from './zhBase.js';
import { zhMenus } from './zhMenus.js';
import { zhBattle } from './zhBattle.js';
import { zhSystems } from './zhSystems.js';
import { zhRewards } from './zhRewards.js';
import { zhWarpUi } from './zhWarpUi.js';
import { zhEndgame } from './zhEndgame.js';
import { zhShop } from './zhShop.js';
import { zhMail } from './zhMail.js';
import { zhSimUniverse } from './zhSimUniverse.js';
import { zhBattleUi } from './zhBattleUi.js';
import { zhDungeon } from './zhDungeon.js';
import { zhChallenge } from './zhChallenge.js';
import { zhTechnique } from './zhTechnique.js';
import { zhOnboarding } from './zhOnboarding.js';
import { zhExtraUi } from './zhExtraUi.js';
import { zhServiceMsg } from './zhServiceMsg.js';
import { zhDeepUi } from './zhDeepUi.js';
import { zhBagUi } from './zhBagUi.js';
import { zhMiscUi } from './zhMiscUi.js';
import { zhBoss } from './zhBoss.js';

export const zh = {
  ...zhBase, ...zhMenus, ...zhBattle, ...zhSystems, ...zhRewards, ...zhWarpUi, ...zhEndgame,
  ...zhShop, ...zhMail, ...zhSimUniverse, ...zhBattleUi, ...zhDungeon, ...zhChallenge, ...zhTechnique, ...zhOnboarding,
  ...zhExtraUi, ...zhServiceMsg, ...zhDeepUi, ...zhBagUi, ...zhMiscUi, ...zhBoss,
};
