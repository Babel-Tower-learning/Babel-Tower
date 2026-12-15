/* =========================================================
   巴别塔 Babel Tower · 静态内容表（词 / 句 / 卡 / 怪 / 遗物 / 节点 / 序章）—— 内容同学只需要改这个文件
   ========================================================= */
/* ---------- 词库（生物学家领域 · L1） ---------- */
const WORDS = {
  cat:['猫','🐈'], dog:['狗','🐕'], bird:['鸟','🐦'], fish:['鱼','🐟'],
  tree:['树','🌳'], flower:['花','🌸'], fox:['狐','🦊'], bear:['熊','🐻'],
  bee:['蜂','🐝'], frog:['蛙','🐸'], owl:['猫头鹰','🦉'], ant:['蚁','🐜'],
  wolf:['狼','🐺'], lion:['狮','🦁'], rabbit:['兔','🐇'], snake:['蛇','🐍'],
  deer:['鹿','🦌'], duck:['鸭','🦆'], whale:['鲸','🐳'], mouse:['鼠','🐭'],
  leaf:['叶','🍃'], seed:['种子','🌱'], grass:['草','🌿'], mushroom:['蘑菇','🍄'],
};
const RELICS = {
  Feather:{emoji:'🪶', en:'Feather', zh:'轻羽', desc:'每回合第一张攻击牌伤害 +2'},
  Honey:  {emoji:'🍯', en:'Honey', zh:'蜜糖', desc:'休息时额外回复 5 点生命'},
  Herb:   {emoji:'🌿', en:'Herb', zh:'草药', desc:'每场战斗开始时获得 4 点护盾'},
};
/* ---------- 自然拼读 L0a · 26 个字母 ---------- */
const PHONICS_L0A = [
  { id:'L0a_a', letter:'A', sound:'a', w:'apple', zh:'苹果', img:'🍎', sample:'A is for apple.', stage:'L0a', alt:['a','apple'] },
  { id:'L0a_b', letter:'B', sound:'b', w:'ball', zh:'球', img:'⚽', sample:'B is for ball.', stage:'L0a', alt:['b','ball'] },
  { id:'L0a_c', letter:'C', sound:'c', w:'cat', zh:'猫', img:'🐈', sample:'C is for cat.', stage:'L0a', alt:['c','cat','k'] },
  { id:'L0a_d', letter:'D', sound:'d', w:'dog', zh:'狗', img:'🐕', sample:'D is for dog.', stage:'L0a', alt:['d','dog'] },
  { id:'L0a_e', letter:'E', sound:'e', w:'egg', zh:'蛋', img:'🥚', sample:'E is for egg.', stage:'L0a', alt:['e','egg'] },
  { id:'L0a_f', letter:'F', sound:'f', w:'fish', zh:'鱼', img:'🐟', sample:'F is for fish.', stage:'L0a', alt:['f','fish'] },
  { id:'L0a_g', letter:'G', sound:'g', w:'goat', zh:'山羊', img:'🐐', sample:'G is for goat.', stage:'L0a', alt:['g','goat'] },
  { id:'L0a_h', letter:'H', sound:'h', w:'hat', zh:'帽子', img:'🎩', sample:'H is for hat.', stage:'L0a', alt:['h','hat'] },
  { id:'L0a_i', letter:'I', sound:'i', w:'insect', zh:'昆虫', img:'🐛', sample:'I is for insect.', stage:'L0a', alt:['i','insect'] },
  { id:'L0a_j', letter:'J', sound:'j', w:'juice', zh:'果汁', img:'🧃', sample:'J is for juice.', stage:'L0a', alt:['j','juice'] },
  { id:'L0a_k', letter:'K', sound:'k', w:'kite', zh:'风筝', img:'🪁', sample:'K is for kite.', stage:'L0a', alt:['k','kite'] },
  { id:'L0a_l', letter:'L', sound:'l', w:'lion', zh:'狮子', img:'🦁', sample:'L is for lion.', stage:'L0a', alt:['l','lion'] },
  { id:'L0a_m', letter:'M', sound:'m', w:'moon', zh:'月亮', img:'🌙', sample:'M is for moon.', stage:'L0a', alt:['m','moon'] },
  { id:'L0a_n', letter:'N', sound:'n', w:'nest', zh:'鸟巢', img:'🪺', sample:'N is for nest.', stage:'L0a', alt:['n','nest'] },
  { id:'L0a_o', letter:'O', sound:'o', w:'octopus', zh:'章鱼', img:'🐙', sample:'O is for octopus.', stage:'L0a', alt:['o','octopus'] },
  { id:'L0a_p', letter:'P', sound:'p', w:'pig', zh:'猪', img:'🐖', sample:'P is for pig.', stage:'L0a', alt:['p','pig'] },
  { id:'L0a_q', letter:'Q', sound:'q', w:'queen', zh:'女王', img:'👑', sample:'Q is for queen.', stage:'L0a', alt:['q','queen'] },
  { id:'L0a_r', letter:'R', sound:'r', w:'rabbit', zh:'兔子', img:'🐇', sample:'R is for rabbit.', stage:'L0a', alt:['r','rabbit'] },
  { id:'L0a_s', letter:'S', sound:'s', w:'sun', zh:'太阳', img:'☀️', sample:'S is for sun.', stage:'L0a', alt:['s','sun'] },
  { id:'L0a_t', letter:'T', sound:'t', w:'tree', zh:'树', img:'🌳', sample:'T is for tree.', stage:'L0a', alt:['t','tree'] },
  { id:'L0a_u', letter:'U', sound:'u', w:'umbrella', zh:'雨伞', img:'☂️', sample:'U is for umbrella.', stage:'L0a', alt:['u','umbrella'] },
  { id:'L0a_v', letter:'V', sound:'v', w:'van', zh:'面包车', img:'🚐', sample:'V is for van.', stage:'L0a', alt:['v','van'] },
  { id:'L0a_w', letter:'W', sound:'w', w:'whale', zh:'鲸鱼', img:'🐳', sample:'W is for whale.', stage:'L0a', alt:['w','whale'] },
  { id:'L0a_x', letter:'X', sound:'x', w:'box', zh:'盒子', img:'📦', sample:'X is for box.', stage:'L0a', alt:['x','box','ks'] },
  { id:'L0a_y', letter:'Y', sound:'y', w:'yo-yo', zh:'悠悠球', img:'🪀', sample:'Y is for yo-yo.', stage:'L0a', alt:['y','yo-yo','yoyo'] },
  { id:'L0a_z', letter:'Z', sound:'z', w:'zebra', zh:'斑马', img:'🦓', sample:'Z is for zebra.', stage:'L0a', alt:['z','zebra'] },
];
const wordZh = w => {
  const key = String(w).toLowerCase();
  if (WORDS[w]) return WORDS[w][0];
  if (WORDS[key]) return WORDS[key][0];
  const p = PHONICS_L0A.find(item => item.w.toLowerCase() === key);
  if (p) return p.zh;
  if (RELICS[w]) return RELICS[w].zh;
  return w;
};
const wordEmoji = w => {
  const key = String(w).toLowerCase();
  if (WORDS[w]) return WORDS[w][1];
  if (WORDS[key]) return WORDS[key][1];
  const p = PHONICS_L0A.find(item => item.w.toLowerCase() === key);
  if (p) return p.img;
  if (RELICS[w]) return RELICS[w].emoji;
  return '📘';
};

/* ---------- 识句题库（按节点分池） ---------- */
const SENT_POOLS = {
  enemy:[
    {s:'The cat sleeps in the sun.', w:'cat', img:'🐈'},
    {s:'A dog runs to the tree.', w:'dog', img:'🐕'},
    {s:'The bird sings in the tree.', w:'bird', img:'🐦'},
    {s:'A frog sits on a leaf.', w:'frog', img:'🐸'},
    {s:'The bee flies to the flower.', w:'bee', img:'🐝'},
    {s:'A fish swims in the river.', w:'fish', img:'🐟'},
    {s:'A fox hides in the tall grass.', w:'fox', img:'🦊'},
    {s:'The owl wakes up at night.', w:'owl', img:'🦉'},
    {s:'A rabbit jumps over the log.', w:'rabbit', img:'🐇'},
    {s:'The ant carries a heavy seed.', w:'ant', img:'🐜'},
    {s:'A deer runs through the trees.', w:'deer', img:'🦌'},
    {s:'The duck swims with her babies.', w:'duck', img:'🦆'},
    {s:'A mouse hides under a leaf.', w:'mouse', img:'🐭'},
    {s:'The mushroom grows in the dark.', w:'mushroom', img:'🍄'},
  ],
  elite:[
    {s:'The bear is big and strong.', w:'bear', img:'🐻'},
    {s:'A wolf howls at the moon.', w:'wolf', img:'🐺'},
    {s:'The snake moves without legs.', w:'snake', img:'🐍'},
    {s:'A lion roars in the night.', w:'lion', img:'🦁'},
    {s:'The wolf hunts under the moon.', w:'wolf', img:'🐺'},
  ],
  boss:[
    {s:'The lion is the king of beasts.', w:'lion', img:'🦁'},
    {s:'The whale is the biggest animal.', w:'whale', img:'🐳'},
    {s:'A bear guards the tower gate.', w:'bear', img:'🐻'},
  ],
  chest:[
    {s:'Open the box and find the seed.', w:'seed', img:'🌱'},
    {s:'The chest hides a red flower.', w:'flower', img:'🌸'},
  ],
  rest:[
    {s:'Rest under the big tree.', w:'tree', img:'🌳'},
    {s:'The grass is soft and green.', w:'grass', img:'🌿'},
    {s:'A green leaf falls to the ground.', w:'leaf', img:'🍃'},
  ],
  shop:[
    {s:'I want to buy this seed.', w:'seed', img:'🌱', alt:['seeds']},
    {s:'The fox sells a red flower.', w:'fox', img:'🦊', alt:['foxes']},
    {s:'How much is this green leaf?', w:'leaf', img:'🍃', alt:['leaves']},
    {s:'The owl knows every price.', w:'owl', img:'🦉', alt:['owls']},
    {s:'Trade your gold for a mushroom.', w:'mushroom', img:'🍄', alt:['mushrooms']},
    {s:'A small bird guards the shop.', w:'bird', img:'🐦', alt:['birds']},
    {s:'The bee brings sweet honey here.', w:'bee', img:'🐝', alt:['bees']},
  ],
  unknown:[
    {s:'A soft voice whispers near the tree.', w:'tree', img:'🌳', alt:['trees']},
    {s:'The old stone shows a wolf.', w:'wolf', img:'🐺', alt:['wolves']},
    {s:'Blue light shines on the grass.', w:'grass', img:'🌿', alt:['grasses']},
    {s:'A hidden door waits for the deer.', w:'deer', img:'🦌', alt:['deer']},
    {s:'The moon watches a lonely frog.', w:'frog', img:'🐸', alt:['frogs']},
    {s:'Strange words float like a leaf.', w:'leaf', img:'🍃', alt:['leaves']},
  ],
};
/* ---------- 随机事件 ---------- */
const EVENTS = [
  {
    id: 'ancient_stone',
    title: '古老的残碑',
    emoji: '🪨',
    text: '石碑上刻着一段模糊的古语，旁边散落着几枚闪亮的金币……',
    choices: [
      {
        label: '📖 解读碑文（识句挑战）',
        quiz: true,
        ok: { gold: 35, heal: 5, text: '碑文亮起金光！你读懂了古语，收获金币与祝福。' },
        fail: { gold: 10, text: '虽然没完全读懂，你还是捡起了碑旁的散落金币。' }
      },
      {
        label: '🪙 只拿走表面金币',
        effect: { gold: 20, text: '你稳妥地收下了金币，继续向上攀登。' }
      }
    ]
  },
  {
    id: 'lost_alchemy',
    title: '失落的炼金台',
    emoji: '🧪',
    text: '藤蔓缠绕的炼金台上，几瓶药水还在轻轻冒泡，一张配方被压在瓶底。',
    choices: [
      {
        label: '📜 念出配方（识句挑战）',
        quiz: true,
        ok: { potion: true, gold: 10, text: '配方与瓶中的气泡一同亮起，你成功取走了一瓶药水！' },
        fail: { gold: -5, text: '念错一个词，药水噗地变成清水，还弄丢了几枚金币。' }
      },
      {
        label: '🧪 直接拿走一瓶药水',
        effect: { potion: true, text: '你拿走了一瓶还温热的药水。' }
      }
    ]
  },
  {
    id: 'firefly_spring',
    title: '萤火泉眼',
    emoji: '✨',
    text: '幽蓝的泉水边飞舞着萤火虫，水面浮出一行发光的字，像在邀请你开口。',
    choices: [
      {
        label: '🌊 读出泉边咒语（识句挑战）',
        quiz: true,
        ok: { heal: 12, gold: 10, text: '咒语化作暖流，伤口愈合，泉底还浮起几枚金币。' },
        fail: { heal: 3, text: '咒语断断续续，只换来一点点泉水的抚慰。' }
      },
      {
        label: '💧 捧水洗脸',
        effect: { heal: 8, text: '清凉的泉水洗去疲惫，你恢复了少许生命。' }
      }
    ]
  },
  {
    id: 'forgotten_stele',
    title: '遗忘的残碑',
    emoji: '🗿',
    text: '半埋于土中的残碑上，古老的符号排列成句，似乎在等待有人把它读完。',
    choices: [
      {
        label: '🔍 破译残碑（识句挑战）',
        quiz: true,
        ok: { upgrade: true, text: '残碑化作一道光，融进了你的一张卡牌！' },
        fail: { gold: 5, text: '你只认出了几个符号，倒是从碑缝里摸出一枚金币。' }
      },
      {
        label: '📋 拓印碑文',
        effect: { gold: 15, text: '你把碑文拓在纸上，卖给路过的学者，换得一些金币。' }
      }
    ]
  },
  {
    id: 'tree_traveler',
    title: '古树下的旅人',
    emoji: '🌳',
    text: '一位披着斗篷的旅人坐在古树下，膝上摊着一本写满陌生句子的旧书。',
    choices: [
      {
        label: '💬 听懂旅人的话（识句挑战）',
        quiz: true,
        ok: { relic: true, text: '旅人笑着把一件旧物送给你，说是给读懂故事的人的礼物。' },
        fail: { heal: -3, gold: 20, text: '你误解了他的意思，旅人叹了口气，还是塞给你几枚金币。' }
      },
      {
        label: '🍞 与他交换干粮',
        effect: { heal: 5, gold: -10, text: '你用十枚金币换了一块热面包，吃下后精神一振。' }
      }
    ]
  },
];
/* ---------- 卡牌 ---------- */
const CARDS = {
  Cat:  {en:'Cat', zh:'利爪', emoji:'🐈', type:'atk', cost:1, desc:'造成 {v} 点伤害', v:6, up:9, rarity:'common'},
  Dog:  {en:'Dog', zh:'铁卫', emoji:'🐕', type:'def', cost:1, desc:'获得 {v} 点护盾', v:5, up:8, rarity:'common'},
  Bee:  {en:'Bee', zh:'尾针', emoji:'🐝', type:'atk', cost:0, desc:'造成 {v} 点伤害', v:3, up:5, rarity:'common'},
  Owl:  {en:'Owl', zh:'夜瞳', emoji:'🦉', type:'skl', cost:1, desc:'抽 {v} 张牌', v:2, up:3, rarity:'common'},
  Leaf: {en:'Leaf', zh:'翠屏', emoji:'🍃', type:'def', cost:1, desc:'获得 {v} 点护盾', v:4, up:6, rarity:'common'},
  Wolf: {en:'Wolf', zh:'群袭', emoji:'🐺', type:'atk', cost:1, desc:'造成 {v}×2 点伤害（2 次）', v:4, up:6, hits:2, rarity:'common'},
  Lion: {en:'Lion', zh:'王吼', emoji:'🦁', type:'atk', cost:2, desc:'造成 {v} 点伤害', v:12, up:16, rarity:'rare'},
  Fox:  {en:'Fox', zh:'诡步', emoji:'🦊', type:'skl', cost:1, desc:'抽 {v} 张牌', v:2, up:3, rarity:'common'},
  Bear: {en:'Bear', zh:'重拍', emoji:'🐻', type:'atk', cost:2, desc:'造成 {v} 点伤害，获得 {v} 点护盾', v:8, up:11, rarity:'rare'},
  Flower:{en:'Flower', zh:'绽放', emoji:'🌸', type:'skl', cost:1, desc:'回复 {v} 点生命', v:4, up:6, rarity:'common'},
  Tree: {en:'Tree', zh:'根须', emoji:'🌳', type:'def', cost:2, desc:'获得 {v} 点护盾', v:12, up:16, rarity:'rare'},
  Bird: {en:'Bird', zh:'轻翼', emoji:'🐦', type:'def', cost:0, desc:'获得 {v} 点护盾', v:3, up:5, rarity:'common'},
  Rabbit:{en:'Rabbit', zh:'疾跳', emoji:'🐇', type:'atk', cost:0, desc:'造成 {v} 点伤害', v:4, up:6, rarity:'common'},
  Ant:  {en:'Ant', zh:'同心', emoji:'🐜', type:'skl', cost:1, desc:'本场战斗力量 +{v}（攻击牌都增强）', v:1, up:2, rarity:'rare'},
  Whale:{en:'Whale', zh:'巨浪', emoji:'🐳', type:'atk', cost:2, desc:'造成 {v} 点伤害', v:9, up:12, rarity:'rare'},
  Deer: {en:'Deer', zh:'轻跃', emoji:'🦌', type:'skl', cost:1, desc:'回复 {v} 点生命，获得 {v} 点护盾', v:3, up:4, rarity:'rare'},
};
const CARD_POOL = ['Wolf','Lion','Fox','Bear','Flower','Tree','Bird','Rabbit','Ant','Whale','Deer'];
const START_DECK = ['Cat','Cat','Cat','Dog','Dog','Dog','Bee','Bee','Owl','Leaf'];
/* ---------- 药水 ---------- */
const POTIONS = {
  Dew:   { id:'Dew', emoji:'🧪', en:'Life Dew', zh:'生命露水', desc:'回复 15 点生命', outOfBattle:true, price:40, effect:{ type:'heal', v:15 } },
  Shell: { id:'Shell', emoji:'🛡️', en:'Shell Brew', zh:'坚壳药剂', desc:'本回合获得 12 点护盾', outOfBattle:false, price:35, effect:{ type:'block', v:12 } },
  Wind:  { id:'Wind', emoji:'🍃', en:'Wind Vial', zh:'疾风试剂', desc:'立即抽 3 张牌', outOfBattle:false, price:40, effect:{ type:'draw', v:3 } },
  Flame: { id:'Flame', emoji:'🔥', en:'Flame Flask', zh:'烈焰瓶', desc:'对敌人造成 12 点伤害', outOfBattle:false, price:40, effect:{ type:'dmg', v:12 } },
  Might: { id:'Might', emoji:'💪', en:'Might Tonic', zh:'力量精华', desc:'本场战斗力量 +2', outOfBattle:false, price:45, effect:{ type:'str', v:2 } },
  Echo:  { id:'Echo', emoji:'🔮', en:'Echo Potion', zh:'回声药水', desc:'立即刷新一次本场「塔之语」使用机会', outOfBattle:false, price:50, effect:{ type:'refreshTaylor', v:1 } },
};
const POTION_POOL = Object.keys(POTIONS);
/* ---------- 怪物 ---------- */
const MONSTERS = {
  rat:  {name:'鼠贼 Rat', emoji:'🐀', hp:34, pattern:[{a:9},{a:8}], tier:'enemy'},
  frog: {name:'蛙卫 Frog', emoji:'🐸', hp:40, pattern:[{a:9},{d:6},{a:11}], tier:'enemy'},
  moth: {name:'蛾法师 Moth', emoji:'🦋', hp:30, pattern:[{b:2},{a:9},{a:9}], tier:'enemy'},
  boar: {name:'野猪 Boar', emoji:'🐗', hp:44, pattern:[{a:10},{b:2},{a:14}], tier:'enemy'},
  cactus:{name:'仙人掌 Cactus', emoji:'🌵', hp:36, pattern:[{d:7},{a:11}], tier:'enemy'},
  bear: {name:'熊伯 Bear', emoji:'🐻', hp:64, pattern:[{a:15},{d:9},{a:21}], tier:'elite', gold:20},
  serpent:{name:'塔灵巨蛇 Serpent', emoji:'🐉', hp:105, pattern:[{a:13},{a:12},{d:10},{a:24}], tier:'boss', gold:50},
};
const ENEMY_POOL = ['rat','frog','moth','boar','cactus'];
const NODE_ART = {
  enemy:{label:'敌人', emoji:'⚔️'}, elite:{label:'精英', emoji:'👹'}, chest:{label:'宝箱', emoji:'🎁'},
  rest:{label:'休息', emoji:'🔥'}, unknown:{label:'未知', emoji:'❓'}, boss:{label:'关底', emoji:'☠️'},
  shop:{label:'商店', emoji:'🏪'},
};
/* ---------- 序章 ---------- */
const PROLOGUE = [
  {t:'📜 巴别塔的传说', d:'很久以前，人们说着相同的语言，合力建起一座高塔。塔尖传来的消息突然断绝——人们从此听不懂彼此的言语，高塔沦为神话。<br>数千年后，<b>你</b>捡到了一本描绘这座塔的书，回到塔底，一探究竟。'},
  {t:'🗺️ 在地图上前进', d:'莎草纸上画着许多条<b>岔路</b>，每局都不一样。点击<b>发光的节点</b>前进：⚔️ 是战斗（战前不知道会遇上谁）、🎁 宝箱、🔥 休息、👹 精英、❓ 未知，沿着路一直走到塔顶的 ☠️。'},
  {t:'⚔️ 战斗：像杀戮尖塔一样', d:'每回合 <b>3 点能量</b>，抽 5 张牌。点击卡牌打出（攻击/防御/技能），注意敌人头上的<b>意图</b>。卡牌效果全用<b>图标 + 中文</b>表达，零基础也能玩。'},
  {t:'📖 学英语：塔的三种低语', d:'① <b>识句</b>：进入节点时塔会展示英语句子——答对有奖励，答错无惩罚（错误选项会碎裂消失）。<br>② <b>塔之语</b>：识句后可跟读句子，开口就有奖励！<br>③ <b>选牌学习</b>：拿卡时认一认卡上的单词。'},
];
