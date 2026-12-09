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
const wordZh = w => (WORDS[w] ? WORDS[w][0] : (RELICS[w] ? RELICS[w].zh : w));
const wordEmoji = w => (WORDS[w] ? WORDS[w][1] : (RELICS[w] ? RELICS[w].emoji : '📘'));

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
};
/* ---------- 卡牌 ---------- */
const CARDS = {
  Cat:  {en:'Cat', zh:'猫爪', emoji:'🐈', type:'atk', cost:1, desc:'造成 {v} 点伤害', v:6, up:9},
  Dog:  {en:'Dog', zh:'犬守', emoji:'🐕', type:'def', cost:1, desc:'获得 {v} 点护盾', v:5, up:8},
  Bee:  {en:'Bee', zh:'蜂刺', emoji:'🐝', type:'atk', cost:0, desc:'造成 {v} 点伤害', v:3, up:5},
  Owl:  {en:'Owl', zh:'智枭', emoji:'🦉', type:'skl', cost:1, desc:'抽 {v} 张牌', v:2, up:3},
  Leaf: {en:'Leaf', zh:'叶盾', emoji:'🍃', type:'def', cost:1, desc:'获得 {v} 点护盾', v:4, up:6},
  Wolf: {en:'Wolf', zh:'狼群', emoji:'🐺', type:'atk', cost:1, desc:'造成 {v}×2 点伤害（2 次）', v:4, up:6, hits:2},
  Lion: {en:'Lion', zh:'狮吼', emoji:'🦁', type:'atk', cost:2, desc:'造成 {v} 点伤害', v:12, up:16},
  Fox:  {en:'Fox', zh:'狡狐', emoji:'🦊', type:'skl', cost:1, desc:'抽 {v} 张牌', v:2, up:3},
  Bear: {en:'Bear', zh:'巨掌', emoji:'🐻', type:'atk', cost:2, desc:'造成 {v} 点伤害，获得 {v} 点护盾', v:8, up:11},
  Flower:{en:'Flower', zh:'绽放', emoji:'🌸', type:'skl', cost:1, desc:'回复 {v} 点生命', v:4, up:6},
  Tree: {en:'Tree', zh:'根须', emoji:'🌳', type:'def', cost:2, desc:'获得 {v} 点护盾', v:12, up:16},
  Bird: {en:'Bird', zh:'轻羽', emoji:'🐦', type:'def', cost:0, desc:'获得 {v} 点护盾', v:3, up:5},
  Rabbit:{en:'Rabbit', zh:'疾跳', emoji:'🐇', type:'atk', cost:0, desc:'造成 {v} 点伤害', v:4, up:6},
  Ant:  {en:'Ant', zh:'蚁力', emoji:'🐜', type:'skl', cost:1, desc:'本场战斗力量 +{v}（攻击牌都增强）', v:1, up:2},
  Whale:{en:'Whale', zh:'鲸浪', emoji:'🐳', type:'atk', cost:2, desc:'造成 {v} 点伤害', v:9, up:12},
  Deer: {en:'Deer', zh:'鹿鸣', emoji:'🦌', type:'skl', cost:1, desc:'回复 {v} 点生命，获得 {v} 点护盾', v:3, up:4},
};
const CARD_POOL = ['Wolf','Lion','Fox','Bear','Flower','Tree','Bird','Rabbit','Ant','Whale','Deer'];
const START_DECK = ['Cat','Cat','Cat','Dog','Dog','Dog','Bee','Bee','Owl','Leaf'];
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
};
/* ---------- 序章 ---------- */
const PROLOGUE = [
  {t:'📜 巴别塔的传说', d:'很久以前，人们说着相同的语言，合力建起一座高塔。塔尖传来的消息突然断绝——人们从此听不懂彼此的言语，高塔沦为神话。<br>数千年后，<b>你</b>捡到了一本描绘这座塔的书，回到塔底，一探究竟。'},
  {t:'🗺️ 在地图上前进', d:'莎草纸上画着许多条<b>岔路</b>，每局都不一样。点击<b>发光的节点</b>前进：⚔️ 是战斗（战前不知道会遇上谁）、🎁 宝箱、🔥 休息、👹 精英、❓ 未知，沿着路一直走到塔顶的 ☠️。'},
  {t:'⚔️ 战斗：像杀戮尖塔一样', d:'每回合 <b>3 点能量</b>，抽 5 张牌。点击卡牌打出（攻击/防御/技能），注意敌人头上的<b>意图</b>。卡牌效果全用<b>图标 + 中文</b>表达，零基础也能玩。'},
  {t:'📖 学英语：塔的三种低语', d:'① <b>识句</b>：进入节点时塔会展示英语句子——答对有奖励，答错无惩罚（错误选项会碎裂消失）。<br>② <b>塔之语</b>：识句后可跟读句子，开口就有奖励！<br>③ <b>选牌学习</b>：拿卡时认一认卡上的单词。'},
];
