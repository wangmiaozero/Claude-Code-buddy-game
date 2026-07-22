import { printBattleLog } from '../display.js';
import { getWarpVictoryCallouts } from '../../config/warp/ultimateCallouts.js';

export function printWarpVictoryVoices(combatants = [], winner = null) {
  if (winner !== 'player') return;
  const lines = getWarpVictoryCallouts(combatants);
  if (lines.length > 0) {
    printBattleLog(lines);
  }
}
