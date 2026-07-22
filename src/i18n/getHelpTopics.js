/**
 * 帮助主题：随语言返回中文或英文正文
 */
import { getLang } from './index.js';
import { HELP_TOPICS } from '../cli/menus/helpTopics.js';
import { HELP_TOPICS_EN } from './helpContent.en.js';

export function getHelpTopics() {
  return getLang() === 'en' ? HELP_TOPICS_EN : HELP_TOPICS;
}
