/* =========================================================
   巴别塔 Babel Tower · 数值模拟器（命令行工具，不参与游戏运行）
   ---------------------------------------------------------
   直接读取 js/data.js 与 js/balance.js，按战斗规则跑 N 局，输出胜率曲线。
   改完数值后跑一遍，确认"该难的地方难、该松的地方松"。

     node tools/balance-sim.mjs
     node tools/balance-sim.mjs --runs 5000 --quiz 0.7   # --quiz 是表格里较低那一档的识句答对率
     node tools/balance-sim.mjs --ai attack      # 只出攻击牌、完全不防御
   ========================================================= */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (file, names, bindings = {}) => {
  const src = readFileSync(join(ROOT, 'js', file), 'utf8');
  return new Function(...Object.keys(bindings), `${src}\nreturn { ${names.join(', ')} };`)(...Object.values(bindings));
};
const { BAL, eventConsolation } = load('balance.js', ['BAL','eventConsolation']);
const D = load('data.js', ['WORDS', 'RELICS', 'SENT_POOLS', 'CARDS', 'CARD_POOL', 'START_DECK', 'MONSTERS', 'ENEMY_POOL', 'POTIONS', 'POTION_POOL', 'EVENTS']);

const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const RUNS = +arg('runs', 3000);
const QUIZ = +arg('quiz', 0.7);                 // 表格里"识句答对率"较低的那一档（另一档固定是 100%）
let AI = arg('ai', 'greedy');
let Q = QUIZ;                                   // 当前这一行实际使用的识句答对率（fight / runOne 读它）

/* ---------- 地图（与 js/map.js 同规则） ---------- */
const rnd = n => Math.random() * n | 0;
const pickR = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 复用浏览器端的生成器（含商店保底）和权重抽取，忽略窗口缩放监听。
const { MAP_H, generateMap, weightedNode } = load('map.js', ['MAP_H','generateMap','weightedNode'], {
  pick:pickR, addEventListener:() => {},
});

/* ---------- 战斗（与 js/battle.js 同规则） ---------- */
function fight(deck, tier, hp, relics, quizOk, potions){
  const mk = tier === 'boss' ? 'serpent' : tier === 'elite' ? 'bear' : pickR(D.ENEMY_POOL);
  const m = D.MONSTERS[mk];
  const e = { hp:m.hp, block:0, str:0, idx:0, pattern:m.pattern };
  const draw = shuffle(deck), hand = [], discard = [];
  const B = { energy:BAL.energy, block:0, str:0 };
  let atkBonus = quizOk ? BAL.quizAtkBonus : 0;
  // 识句成功时假设完成一次标准档自检。回声药水刷新后再完成一次。
  const standardReward = () => { B.block += BAL.taylorStar2Block; atkBonus += BAL.taylorStar2Atk; };
  if(quizOk) standardReward();
  let firstAtkUsed = false;
  if (relics.includes('Herb')) B.block += BAL.herbBlock;
  const drawCard = () => { if (!draw.length){ draw.push(...shuffle(discard)); discard.length = 0; } if (draw.length) hand.push(draw.pop()); };
  for (let i = 0; i < BAL.handSize; i++) drawCard();

  const cardOf = k => D.CARDS[k];
  const hit = raw => { const dmg = Math.max(0, raw - e.block); if (e.block > 0) e.block = Math.max(0, e.block - raw); e.hp -= dmg; };

  let guard = 0;
  while (e.hp > 0 && hp > 0 && guard++ < 400){
    const nextIntent = e.pattern[e.idx % e.pattern.length];
    for(let i = potions.length - 1; i >= 0 && e.hp > 0; i--){
      const {type, v} = D.POTIONS[potions[i]].effect;
      if(type === 'heal'){
        if(hp > BAL.maxHp - v) continue;
        hp += v;
      } else if(type === 'block'){
        if(!nextIntent.a || nextIntent.a + e.str <= B.block) continue;
        B.block += v;
      } else if(type === 'draw'){
        for(let j=0; j<v; j++) drawCard();
      } else if(type === 'str') B.str += v;
      else if(type === 'dmg') hit(v);
      else if(type === 'refreshTaylor' && quizOk) standardReward();
      else continue;
      potions.splice(i, 1);
    }
    let acted = true;
    while (acted && e.hp > 0 && hp > 0){
      acted = false;
      const intent = e.pattern[e.idx % e.pattern.length];
      const incoming = 'a' in intent ? intent.a + e.str : 0;
      const playable = hand.map((k, i) => ({ k, i })).filter(o => cardOf(o.k).cost <= B.energy);
      if (!playable.length) break;

      let choice;
      if (AI === 'random'){ choice = pickR(playable); if (Math.random() < .15) break; }
      else if (AI === 'attack'){
        const atks = playable.filter(o => cardOf(o.k).type === 'atk');
        if (!atks.length) break;
        choice = atks[0];
      } else {
        const score = o => {
          const c = cardOf(o.k), val = c.v;
          if (c.type === 'atk'){ const raw = val * (c.hits || 1) + B.str + atkBonus + (relics.includes('Feather') && !firstAtkUsed ? BAL.featherBonus : 0);
            return 100 + Math.min(e.hp + e.block, raw) + (raw >= e.hp + e.block ? 500 : 0); }
          if (c.type === 'def') return 50 + Math.min(val, Math.max(0, incoming - B.block)) * 2;
          if (o.k === 'Ant') return 45;
          if (o.k === 'Flower') return hp < BAL.maxHp - 10 ? 60 : 5;
          if (o.k === 'Deer') return hp < BAL.maxHp - 10 ? 55 : 40;
          if (o.k === 'Owl' || o.k === 'Fox') return 30;
          return 10;
        };
        playable.sort((a, b) => score(b) - score(a));
        choice = playable[0];
        if (score(choice) <= 10 && incoming === 0) break;
      }

      const c = cardOf(choice.k), k = choice.k;
      B.energy -= c.cost;
      hand.splice(choice.i, 1); discard.push(k);
      const isAtk = c.type === 'atk';
      const bonus = B.str + (isAtk ? atkBonus : 0) + (isAtk && relics.includes('Feather') && !firstAtkUsed ? (firstAtkUsed = true, BAL.featherBonus) : 0);
      if (c.hits > 1){ for (let i = 0; i < c.hits; i++) hit(c.v + bonus); }
      else if (isAtk) hit(c.v + bonus);
      if (c.type === 'def') B.block += c.v;
      if (k === 'Bear') B.block += c.v;
      if (k === 'Flower' || k === 'Deer') hp = Math.min(BAL.maxHp, hp + c.v);
      if (k === 'Deer') B.block += c.up ? 4 : 3;
      if (k === 'Ant') B.str += c.v;
      if (k === 'Owl' || k === 'Fox') for (let i = 0; i < c.v; i++) drawCard();
      acted = true;
    }
    if (e.hp <= 0) break;

    discard.push(...hand); hand.length = 0;
    const intent = e.pattern[e.idx % e.pattern.length];
    e.block = 0;                                   // 敌人护盾只维持到它自己的下一个回合
    if ('a' in intent){
      const raw = intent.a + e.str, dmg = Math.max(0, raw - B.block);
      if (B.block > 0) B.block = Math.max(0, B.block - raw);
      hp -= dmg;
      if (hp <= 0) break;
    } else if ('d' in intent) e.block += intent.d;
    else if ('b' in intent) e.str += intent.b;
    e.idx++;
    B.energy = BAL.energy; B.block = 0; firstAtkUsed = false;
    for (let i = 0; i < BAL.handSize; i++) drawCard();
  }
  return { won: e.hp <= 0, hp, turns: guard };
}

/* ---------- 一局 ---------- */
function cardScore(k){
  const c = D.CARDS[k];
  if (c.type === 'atk') return (c.v * (c.hits || 1)) / Math.max(.5, c.cost) + (c.hits ? 3 : 0);
  if (c.type === 'def') return c.v / Math.max(.5, c.cost) * .8;
  return (c.v || 1) + 6;
}
function runOne(){
  const relics = [], potions = [];
  let gold = 0;
  const addPotion = key => {
    if(potions.length < BAL.maxPotions) potions.push(D.POTIONS[key] ? key : pickR(D.POTION_POOL));
  };
  let deck = D.START_DECK.slice();
  let hp = BAL.maxHp, hpMin = hp, fights = 0, relicsGot = 0;
  const M = generateMap();
  const rank = { rest:0, chest:1, unknown:2, shop:2, enemy:3, elite:4 };
  let cur = null;

  const afterWin = tier => {
    gold += tier === 'elite' ? BAL.goldElite : BAL.goldNormal;
    if(Math.random() < (tier === 'elite' ? BAL.potionDropElite : BAL.potionDropNormal)) addPotion();
    if (tier === 'elite' && Math.random() < BAL.eliteRelicChance){
      const avail = Object.keys(D.RELICS).filter(r => !relics.includes(r));
      if (avail.length){ relics.push(pickR(avail)); relicsGot++; }
    }
    if (Math.random() > .95) return;                       // 5% 放弃奖励
    const keys = shuffle(D.CARD_POOL).slice(0, 3);
    keys.sort((a, b) => cardScore(b) - cardScore(a));
    deck = deck.concat([keys[0]]);
  };

  for (let r = 0; r < MAP_H; r++){
    const cands = (cur ? M.edges[cur] : M.first).filter(id => id !== 'B').map(id => M.byId[id]);
    if (!cands.length) break;
    const node = cands.slice().sort((a, b) => (rank[a.type] ?? 3) - (rank[b.type] ?? 3))[0];
    cur = node.id;
    let t = node.type;
    if (t === 'unknown') t = weightedNode(BAL.unknownWeights);
    const quizOk = Math.random() < Q;
    if (t === 'enemy' || t === 'elite'){
      fights++;
      const res = fight(deck, t, hp, relics, quizOk, potions);
      if (!res.won) return { win:false, reachedBoss:false, hpMin:0, fights, deck, relicsGot };
      hp = res.hp; hpMin = Math.min(hpMin, hp);
      afterWin(t);
    } else if (t === 'rest'){
      hp = Math.min(BAL.maxHp, hp + BAL.restHeal + (relics.includes('Honey') ? BAL.honeyHeal : 0) + (quizOk && Math.random() < BAL.quizChanceRest ? BAL.restQuizBonus : 0));
    } else if (t === 'shop'){
      // 简化购买策略：有空位时只买得起的药水。
      const rate = quizOk ? 1 - BAL.shopQuizDiscount - BAL.shopTaylorDiscount : 1;
      for(let i=0; i<2 && potions.length < BAL.maxPotions; i++){
        const key = pickR(D.POTION_POOL), cost = Math.round(D.POTIONS[key].price * rate);
        if(gold >= cost){ gold -= cost; addPotion(key); }
      }
    } else if (t === 'event'){
      // 优先解读铭文；仅计入金币、生命、药水和遗物，不模拟卡牌升级。
      const choices = pickR(D.EVENTS).choices;
      const c = choices.find(c => c.quiz) || choices[0];
      const reward = c.quiz ? (quizOk ? c.ok : eventConsolation(c.fail)) : c.effect;
      gold = Math.max(0, gold + (reward.gold || 0));
      hp = Math.max(1, Math.min(BAL.maxHp, hp + (reward.heal || 0)));
      if(reward.potion) addPotion(reward.potion);
      if(reward.relic){
        const key = D.RELICS[reward.relic] ? reward.relic : pickR(Object.keys(D.RELICS).filter(k => !relics.includes(k)));
        if(key && !relics.includes(key)){ relics.push(key); relicsGot++; }
      }
    } else if (t === 'chest'){
      gold += quizOk && Math.random() < BAL.quizChanceChest ? BAL.chestGoldBonus : BAL.chestGold;
      const relic = Object.keys(D.RELICS).find(x => !relics.includes(x));
      if (relic){ relics.push(relic); relicsGot++; }
    }
  }
  const hpBoss = hp;
  const boss = fight(deck, 'boss', hp, relics, Math.random() < Q, potions);
  return { win:boss.won, reachedBoss:true, hpBoss, hpMin:Math.min(hpMin, boss.hp), fights:fights + 1, deck, relicsGot };
}

/* ---------- 统计 ---------- */
const avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : 0;
const rows = [];
for (const ai of AI === 'all' ? ['greedy', 'attack', 'random'] : [AI]){
  for (const q of [QUIZ, 1.0]){
    AI = ai; Q = q;                                   // fight() / runOne() 读的是这两个变量
    let wins = 0, reached = 0, bossHp = [], hpMin = [], fights = 0, deckN = 0, relics = 0;
    for (let i = 0; i < RUNS; i++){
      const r = runOne();
      if (r.reachedBoss){ reached++; bossHp.push(r.hpBoss); }
      if (r.win) wins++;
      hpMin.push(r.hpMin); fights += r.fights; deckN += r.deck.length; relics += r.relicsGot;
    }
    rows.push({
      AI: ai, 识句答对: (q * 100) + '%',
      打到Boss: (reached / RUNS * 100).toFixed(1) + '%',
      '到Boss均血': `${avg(bossHp)}/${BAL.maxHp}`,
      通关率: (wins / RUNS * 100).toFixed(1) + '%',
      战斗数: (fights / RUNS).toFixed(1),
      终牌组: (deckN / RUNS).toFixed(1),
      遗物: (relics / RUNS).toFixed(1),
    });
  }
}
console.log(`\n模拟 ${RUNS} 局 / 识句成功后完成标准档跟读，商店只买药水 / 识句答对率 ${Math.round(QUIZ * 100)}% 与 100% / 玩家最大生命 ${BAL.maxHp}\n`);
if (typeof console.table === 'function') console.table(rows); else console.log(rows);
