/**
 * English dictionary (merged entry)
 */
import { enBase } from './enBase.js';
import { enMenus } from './enMenus.js';
import { enBattle } from './enBattle.js';
import { enSystems } from './enSystems.js';
import { enRewards } from './enRewards.js';
import { enWarpUi } from './enWarpUi.js';
import { enEndgame } from './enEndgame.js';
import { enShop } from './enShop.js';
import { enMail } from './enMail.js';
import { enSimUniverse } from './enSimUniverse.js';
import { enBattleUi } from './enBattleUi.js';
import { enDungeon } from './enDungeon.js';
import { enChallenge } from './enChallenge.js';
import { enTechnique } from './enTechnique.js';
import { enOnboarding } from './enOnboarding.js';
import { enExtraUi } from './enExtraUi.js';
import { enServiceMsg } from './enServiceMsg.js';
import { enDeepUi } from './enDeepUi.js';
import { enBagUi } from './enBagUi.js';
import { enMiscUi } from './enMiscUi.js';
import { enBoss } from './enBoss.js';

export const en = {
  ...enBase, ...enMenus, ...enBattle, ...enSystems, ...enRewards, ...enWarpUi, ...enEndgame,
  ...enShop, ...enMail, ...enSimUniverse, ...enBattleUi, ...enDungeon, ...enChallenge, ...enTechnique, ...enOnboarding,
  ...enExtraUi, ...enServiceMsg, ...enDeepUi, ...enBagUi, ...enMiscUi, ...enBoss,
};
