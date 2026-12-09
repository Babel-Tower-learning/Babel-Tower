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
  taylorBlock: 6,         // 塔之语奖励：护盾
  taylorAtkBonus: 1,      // 塔之语奖励：本场攻击
  goldNormal: 8,          // 普通战斗金币
  goldElite: 20,          // 精英金币
  goldBoss: 50,           // 关底金币
  chestGold: 25,          // 宝箱金币
  chestGoldBonus: 50,     // 宝箱识句答对时的金币
  eliteRelicChance: 1,    // 精英掉落遗物的概率（文档 §5.1：精英必掉遗物）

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
