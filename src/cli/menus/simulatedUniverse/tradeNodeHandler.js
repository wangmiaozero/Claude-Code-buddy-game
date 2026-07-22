/**
 * 模拟宇宙 — 交易站：可连续购买直至主动离开（星铁商店式）
 */
import chalk from 'chalk';
import { promptActionMenu, isMainMenuSignal, MAIN_MENU_SIGNAL } from '../../menuUtils.js';
import { pressEnterToContinue } from '../battleMenuUtils.js';
import { generateBlessingChoices } from '../../../services/simulatedUniverse/BlessingService.js';
import { generateShopCurios } from '../../../services/simulatedUniverse/CurioService.js';
import { addBlessing, addCurio, adjustRunGold } from '../../../services/simulatedUniverse/RunService.js';
import { promptBlessingPick } from './blessingPicker.js';
import { formatBlessing, formatCurio } from './displayHelpers.js';

function getDiscount(run) {
  return 1 - (run.curios.find(c => c.effects?.shopDiscount)?.effects?.shopDiscount || 0);
}

function ensureTradeOffer(run) {
  if (run.tradeOffer?.slots?.length) return run;
  const ownedCurioIds = run.curios.map(c => c.id);
  const shopCurios = generateShopCurios(2, ownedCurioIds);
  const ownedBlessingIds = run.blessings.map(b => b.id);
  const bChoices = generateBlessingChoices(run.chosenPath, ownedBlessingIds);
  const discount = getDiscount(run);
  const curioPrice = Math.floor(120 * discount);
  const blessingPrice = Math.floor(80 * discount);
  const slots = shopCurios.map(item => ({
    kind: 'curio', item, price: curioPrice, sold: false,
  }));
  return {
    ...run,
    tradeOffer: {
      slots,
      blessingPrice,
      blessingChoices: bChoices,
      blessingSold: false,
      healPrice: 60,
      healSold: false,
    },
  };
}

function stripTradeOffer(run) {
  const { tradeOffer, ...rest } = run;
  return rest;
}

/**
 * @returns {Promise<{ run: object, signal?: symbol }>}
 */
export async function handleTradeNodeLoop(run) {
  run = ensureTradeOffer(run);
  const offer = run.tradeOffer;

  while (true) {
    console.log(chalk.bold.hex('#FFA500')('\n── 交易站 ──'));
    console.log(chalk.gray(`当前金币：${chalk.yellow(run.gold)}`));

    const choices = [];
    for (let i = 0; i < offer.slots.length; i++) {
      const s = offer.slots[i];
      if (s.sold) {
        choices.push({
          name: chalk.gray(`（已售罄）${s.item.name}`),
          value: { type: 'sold' },
        });
        continue;
      }
      choices.push({
        name: `${formatCurio(s.item)} ${chalk.yellow(`[${s.price}金]`)}`,
        value: { type: 'curio', index: i },
      });
    }
    if (offer.blessingChoices?.length > 0) {
      const tag = offer.blessingSold ? chalk.gray('（已购买）') : '';
      choices.push({
        name: `${tag}购买祝福 ${chalk.yellow(`[${offer.blessingPrice}金]`)}`,
        value: offer.blessingSold ? { type: 'sold' } : { type: 'blessing' },
      });
    }
    const healTag = offer.healSold ? chalk.gray('（已使用）') : '';
    choices.push({
      name: `${healTag}恢复（全队 HP 恢复 30%）${chalk.yellow(`[${offer.healPrice}金]`)}`,
      value: offer.healSold ? { type: 'sold' } : { type: 'heal' },
    });
    choices.push({ name: chalk.cyan('离开交易站'), value: { type: 'leave' } });

    const pick = await promptActionMenu('选择购买', choices);
    if (isMainMenuSignal(pick)) return { run: stripTradeOffer(run), signal: MAIN_MENU_SIGNAL };
    if (pick === 'back' || pick?.type === 'leave') {
      return { run: stripTradeOffer(run) };
    }
    if (pick?.type === 'sold') {
      console.log(chalk.gray('该商品已售罄。'));
      await pressEnterToContinue();
      continue;
    }

    if (pick?.type === 'curio') {
      const slot = offer.slots[pick.index];
      if (slot.sold) continue;
      if (run.gold < slot.price) {
        console.log(chalk.red(`金币不足！需要 ${slot.price} 金，当前 ${run.gold}。`));
        await pressEnterToContinue();
        continue;
      }
      run = adjustRunGold(run, -slot.price);
      run = addCurio(run, slot.item);
      slot.sold = true;
      console.log(chalk.green(`购买奇物：${slot.item.name}`));
      await pressEnterToContinue();
      continue;
    }

    if (pick?.type === 'blessing') {
      if (run.gold < offer.blessingPrice) {
        console.log(chalk.red(`金币不足！需要 ${offer.blessingPrice} 金。`));
        await pressEnterToContinue();
        continue;
      }
      run = adjustRunGold(run, -offer.blessingPrice);
      const { blessing, signal } = await promptBlessingPick(offer.blessingChoices);
      if (signal) {
        run = adjustRunGold(run, offer.blessingPrice);
        return { run: stripTradeOffer(run), signal };
      }
      if (blessing) {
        run = addBlessing(run, blessing);
        offer.blessingSold = true;
        console.log(chalk.green(`购买祝福：${blessing.name}`));
      }
      await pressEnterToContinue();
      continue;
    }

    if (pick?.type === 'heal') {
      if (run.gold < offer.healPrice) {
        console.log(chalk.red(`金币不足！需要 ${offer.healPrice} 金。`));
        await pressEnterToContinue();
        continue;
      }
      run = adjustRunGold(run, -offer.healPrice);
      run = { ...run, carryState: null };
      offer.healSold = true;
      console.log(chalk.green('全队 HP 已恢复 30%！'));
      await pressEnterToContinue();
      continue;
    }
  }
}
