/* =========================================================
   巴别塔 Babel Tower · 数值配置
   ---------------------------------------------------------
   调平衡只改这个文件；卡牌 / 怪物的逐条数值在 js/data.js。
   改完建议跑一次 node tools/balance-sim.mjs 看胜率。
   ========================================================= */
const BAL = {
  /* ---------- 玩家 ---------- */
  maxHp: 75,              // 初始最大生命
  energy: 3,              // 每回合能量
  handSize: 5,            // 每回合抽牌数

  /* ---------- 奖励 ---------- */
  quizAtkBonus: 2,        // 识句答对 → 本场战斗攻击 +N
  get taylorBlock(){ return this.taylorStar2Block; }, // 兼容旧版标准奖
  get taylorAtkBonus(){ return this.taylorStar2Atk; },
  taylorStar3Coverage: 0.6, taylorStar2Coverage: 0.35,
  taylorStar3Block: 8, taylorStar3Atk: 2,
  taylorStar2Block: 5, taylorStar2Atk: 1,
  goldNormal: 8,          // 普通战斗金币
  goldElite: 20,          // 精英金币
  goldBoss: 50,           // 关底金币
  chestGold: 25,          // 宝箱金币
  chestGoldBonus: 50,     // 宝箱识句答对时的金币
  eliteRelicChance: 1,    // 精英掉落遗物的概率（文档 §5.1：精英必掉遗物）

  /* ---------- 商店、药水与未知节点 ---------- */
  shopCardCommon: 50, shopCardRare: 95, shopRelic: 125,
  shopRemoveBase: 50, shopRemoveStep: 25,
  shopQuizDiscount: 0.2, shopTaylorDiscount: 0.1,
  maxPotions: 2, potionDropNormal: 0.25, potionDropElite: 0.5,
  unknownWeights: { event: 0.5, enemy: 0.25, shop: 0.15, chest: 0.1 },

  /* ---------- 休息 ---------- */
  restHeal: 14,
  restQuizBonus: 6,       // 识句答对 → 额外回血
  honeyHeal: 5,           // 遗物「蜜糖」

  /* ---------- 遗物效果 ---------- */
  featherBonus: 2,        // 每回合第一张攻击牌 +N
  herbBlock: 4,           // 战斗开始护盾

  /* ---------- 识句触发概率（按节点） ---------- */
  quizChanceChest: 0.6,
  quizChanceRest: 0.6,

  /* ---------- 生词本 / 出题权重 ---------- */
  masterStreak: 2,        // 连续答对 N 次算掌握
  reviewWeight: 0.55,     // 抽题时优先抽生词的概率
  masteredReviewChance: 0.1,   // 没有任何生词时，温故已掌握词的概率
  cardReviewWeight: 0.6,  // 卡牌奖励里优先出现生词对应卡的概率
};

// 识句失败或跳过只给保底，不扣资源。普通事件选项仍可有交易成本。
function eventConsolation(effect){
  if(!(effect.gold < 0 || effect.heal < 0)) return effect;
  const gold = Math.max(0, effect.gold || 0), heal = Math.max(0, effect.heal || 0);
  return { ...effect, gold, heal, text:gold || heal ? '你读懂了其中一部分，收下了一份小礼物。' : '你记下了这段古语，下次再来试试吧。' };
}
