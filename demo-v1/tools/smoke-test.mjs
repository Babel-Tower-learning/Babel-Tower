/* =========================================================
   巴别塔 Babel Tower · 冒烟回归（命令行工具，不参与游戏运行）
   ---------------------------------------------------------
   用无头 Chrome/Edge 打开 index.html，逐个驱动核心机制，检查是否有
   JS 异常、状态是否走通、关键界面是否渲染。改完代码跑一条：

       node tools/smoke-test.mjs

   退出码 0 = 全过，1 = 有失败项。
   Chrome 不在默认路径时用环境变量指定：CHROME_PATH=...

   局限：这里大多是 element.click()（直接触发点击逻辑），不走真实鼠标，
   所以"按钮其实在屏幕外 / 被别的层盖住"这类问题一般测不出来 —— 弹层类界面
   另外用 hitOk() 做了命中检查，但新加的界面最好还是开浏览器亲眼看一遍。
   ========================================================= */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_FILE = pathToFileURL(join(ROOT, 'index.html')).href;

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const CHROME = CANDIDATES.find(p => existsSync(p));
if (!CHROME) {
  console.error('找不到 Chrome / Edge，请用环境变量 CHROME_PATH 指定可执行文件路径');
  process.exit(1);
}

let browser = null, profile = null;
let ws, nextId = 1;
const pending = new Map();
const pageErrors = [];

function chrome_exit(){
  try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close', params: {} })); } catch {}
  try { browser?.kill(); } catch {}
}
/* ---------- 启动无头浏览器（最多试 3 次） ----------
   调试端口交给 Chrome 自己挑（--remote-debugging-port=0），再从它的用户目录里的
   DevToolsActivePort 文件读出来。以前是自己随机挑 9400–9499 里的一个，可能撞上
   本机别的程序（例如 QQ 常驻监听 9410），一撞上就是"连不上调试端口"。 */
async function launch(){
  for (let attempt = 1; attempt <= 3; attempt++){
    profile = join(tmpdir(), 'babel-smoke-' + Date.now());
    browser = spawn(CHROME, [
      '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
      '--no-first-run', '--no-default-browser-check', '--disable-gpu',
      '--allow-file-access-from-files', '--window-size=1280,900', 'about:blank',
    ], { stdio: 'ignore' });
    browser.on('error', () => {});
    const portFile = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 120; i++){
      if (browser.exitCode !== null) break;                // 浏览器自己退出了：不再干等，换个用户目录重来
      if (existsSync(portFile)){
        const port = +readFileSync(portFile, 'utf8').split('\n')[0];
        if (port) return port;
      }
      await sleep(150);
    }
    console.error(`第 ${attempt} 次启动没有成功（${browser.exitCode === null ? '18 秒内没开调试端口' : '浏览器退出码 ' + browser.exitCode}），重试…`);
    chrome_exit();
  }
  return null;
}
async function devtoolsUrl(port){
  for (let i = 0; i < 60; i++){
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(150);
  }
  throw new Error('连不上无头浏览器的调试端口');
}
function send(method, params = {}){
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}

try {
  const PORT = await launch();
  if (!PORT) throw new Error('无头浏览器启动了 3 次都没成功：试试用 CHROME_PATH 指定另一个 Chrome / Edge');
  ws = new WebSocket(await devtoolsUrl(PORT));
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown')
      pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await send('Runtime.enable');
  await send('Page.enable');

  const loaded = new Promise(r => {
    const onLoad = e => {
      if (JSON.parse(e.data).method === 'Page.loadEventFired'){ ws.removeEventListener('message', onLoad); r(); }
    };
    ws.addEventListener('message', onLoad);
  });
  await send('Page.navigate', { url: URL_FILE });
  await Promise.race([loaded, sleep(15000)]);
  await sleep(1200);

  const evaluated = await send('Runtime.evaluate', {
    expression: String.raw`(async () => {
  const out = [];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const ok = (name, cond, extra) => out.push({ name, pass: !!cond, extra });
  // 弹层能不能点到：中心点的最上层元素就是它自己（定位写错的弹层会跑到屏幕外，或者被别的层盖住）
  const hitOk = el => { const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === el || el.contains(t)); };
  const errs = [];
  window.addEventListener('error', e => errs.push(e.message));

  // 1 标题页
  ok('标题页渲染', q('.logo-cn') && q('.logo-cn').textContent.includes('巴别塔'));
  ok('开始按钮存在', !!q('.cta'));

  // 2 开局
  q('.cta').click();
  await sleep(400);
  ok('点开始后进入地图', S.screen === 'map', S.screen);
  ok('序章弹出', !!q('#prologue'));
  ok('地图节点数 > 20', qa('.mnode').length > 20, qa('.mnode').length);
  ok('开局有可走节点', reachableIds().length > 0, reachableIds().length);
  ok('开局画出可走蓝线', qa('#routes .r-open path').length > 0, qa('#routes .r-open path').length);

  // 3 序章跳过（inline handler 里引用 const S，最容易炸）
  q('#prologue .ghost').click();
  await sleep(120);
  ok('跳过教学生效', !q('#prologue') && S.prologueSeen === true);

  // 4 识句
  const nodeId = reachableIds()[0];
  enterNode(nodeId);
  await sleep(1800);
  ok('识句弹层出现', qa('.overlay .opt').length === 3);
  ok('识句的选项在屏内、点得到', qa('.overlay .opt').every(hitOk));
  const quizW = S._lastQuiz && S._lastQuiz.w;
  ok('记录当前题目', !!quizW, quizW);
  const optEls = qa('.overlay .opt');
  const wrongOpt = optEls.find(b => b.textContent.trim() !== wordZh(quizW));
  const rightOpt = optEls.find(b => b.textContent.trim() === wordZh(quizW));
  ok('选项含正确答案', !!rightOpt);
  wrongOpt.click();
  await sleep(100);
  ok('答错选项碎裂', wrongOpt.classList.contains('dead'));
  ok('答错进生词本', BOOK.active().includes(quizW));
  rightOpt.click();
  await sleep(1400);
  ok('答对后进入战斗', S.screen === 'battle', S.screen);

  // 5 战斗
  ok('战斗初始化', S.B.hand.length === 5 && S.B.energy === BAL.energy, { hand: S.B.hand.length, energy: S.B.energy });
  ok('手牌默认不带图、不带喇叭', !qa('.hand .card').some(c => c.querySelector('.art, .spk')));
  const ci = S.B.hand.findIndex(c => CARDS[c.key].cost > 0);      // 挑一张要花能量的牌（尾针 Bee 是 0 费，点了能量不会变）
  const cost = CARDS[S.B.hand[ci].key].cost, e0 = S.B.energy;
  qa('.hand .card')[ci].click();
  await sleep(150);
  ok('出牌消耗能量', S.B.energy === e0 - cost, { before: e0, after: S.B.energy, cost });
  q('.endturn-btn').click();
  await sleep(1700);
  ok('结束回合后轮次推进', S.B.turn === 2 && !S.B.ended, { turn: S.B.turn });

  // 6 敌人护盾不累积
  const saved = S.B;
  S.B = { tier:'enemy', enemy:{ key:'cactus', name:'仙人掌', emoji:'🌵', hp:30, hpMax:30, block:0, str:0, idx:0,
          pattern:[{d:6},{a:8}] }, draw:[], hand:[], discard:[], energy:BAL.energy, block:0, str:0, turn:1,
          atkBonus:0, taylorOk:false, taylorUsed:false, firstAtkUsed:false, ended:false, over:false, tips:false };
  render();
  const blocks = [];
  for (let i = 0; i < 4; i++){
    blocks.push(S.B.enemy.block);
    q('.endturn-btn').click();
    await sleep(1600);
  }
  ok('敌人护盾按回合清零', blocks.every(b => b === 0 || b === 6) && blocks[3] === blocks[1], blocks.join('/'));
  S.B = saved;

  // 7 塔之语
  S.screen = 'battle'; S.B.taylorOk = true; S.B.taylorUsed = false; S.B.over = false; S.B.ended = false; render();
  ok('塔之语入口出现', !!q('.taylor-btn'));
  q('.taylor-btn').click();
  await sleep(300);
  ok('塔之语弹层出现', !!q('#taylor'));
  const atk0 = S.B.atkBonus, blk0 = S.B.block;
  closeTaylor(true);
  await sleep(100);
  ok('塔之语奖励结算', S.B.atkBonus === atk0 + BAL.taylorAtkBonus && S.B.block === blk0 + BAL.taylorBlock);

  // 战斗已经打完、奖励还没弹出来的那一小段空档：塔之语必须关掉，否则会留下一个关不掉的弹窗
  S.B.over = true; S.B.taylorUsed = false; render();
  ok('战斗结束后塔之语入口消失', !q('.taylor-btn'));
  openTaylor();
  ok('战斗结束后打不开塔之语', !q('#taylor'));

  // 8 机制三
  openCardReward();
  await sleep(300);
  ok('三选一出现', qa('#reward .card').length === 3);
  ok('三选一的卡牌不带图和喇叭、点得到', qa('#reward .card').every(c => !c.querySelector('.art, .spk')) && qa('#reward .card').every(hitOk));
  const deckBefore = S.deck.length, okBefore = S.quizStats.ok;
  q('#reward .card').click();
  await sleep(300);
  ok('选牌后弹出认词题', !!q('#cardquiz'));
  ok('认词题在屏内，选项和放弃按钮都点得到', qa('#cardquiz .opt').every(hitOk) && hitOk(q('#q-giveup')));
  ok('答题时遮住中文卡名', !/利爪|铁卫|尾针|夜瞳|翠屏|群袭|王吼|诡步|重拍|绽放|根须|轻翼|疾跳|同心|巨浪|轻跃/.test(q('#cardquiz').innerText || ''));
  ok('只有题面卡带提示图（其余卡面不带 emoji）', !!q('#cardquiz .card .art.hint') && !q('#cardquiz .spk'));
  const cardW = (q('#cardquiz .cname')?.textContent || '').trim().toLowerCase();
  const cqRight = qa('#cardquiz .opt').find(b => b.textContent.trim() === wordZh(cardW));
  ok('卡名题选项含答案', !!cqRight, cardW);
  if (cqRight) cqRight.click();
  await sleep(1500);
  ok('答对后卡入牌组', S.deck.length === deckBefore + 1);
  ok('选牌答对不混进"识句答对"', S.quizStats.ok === okBefore, { before: okBefore, after: S.quizStats.ok });

  // 放弃 = 不要这次奖励（策划案 §6.4）
  openCardReward(); await sleep(200);
  q('#reward .card').click(); await sleep(200);
  const giveW = (q('#cardquiz .cname')?.textContent || '').trim().toLowerCase();
  q('#q-giveup').click(); await sleep(200);
  ok('放弃认词题 = 放弃本次奖励，直接回地图', S.screen === 'map' && !q('#cardquiz') && !q('#reward'));
  ok('放弃的词记入生词本', !!giveW && BOOK.active().includes(giveW), giveW);

  // 9 宝箱 / 休息
  S.screen = 'chest';
  openChest(true);
  await sleep(150);
  const g0 = S.gold, r0 = S.relics.length, okChest = S.quizStats.ok;
  q('.panel button.primary').click();
  await sleep(150);
  ok('宝箱给遗物 + 金币', S.relics.length === r0 + 1 && S.gold > g0);
  ok('开箱不重复记"识句答对"', S.quizStats.ok === okChest);
  ok('遗物不混入已学词', ![...S.learned].some(w => RELICS[w]));
  S._restQuizOk = false; S.screen = 'rest'; S.hp = 20; render();
  await sleep(100);
  doRest('heal');
  await sleep(150);
  ok('休息回血', S.hp > 20, S.hp);

  // 10 升级 / 面板 / 结算
  S.screen = 'map'; render(); await sleep(100);
  showUpgradePicker(1);
  await sleep(200);
  ok('升级选择器出现', !!q('#upicker') && qa('#upicker .card').length > 0);
  ok('升级选择器里的卡不带 emoji', !qa('#upicker .art, #upicker .spk').length);
  q('#upicker .card').click();
  await sleep(200);
  ok('卡牌升级生效', S.deck.some(c => c.up));
  showDeck();
  await sleep(100);
  ok('牌组面板', qa('#deckview .card').length === S.deck.length);
  ok('牌组面板里的卡不带 emoji、带升级标记', !qa('#deckview .art, #deckview .spk').length && !!q('#deckview .card.upgraded'));
  q('#deckview button').click();
  showWordBook();
  await sleep(150);
  ok('生词本面板', !!q('#wordbook'));
  q('#wb-close').click();
  await sleep(100);

  // 生词复习：先答错再答对的，不算"一次就答对"
  BOOK.wrong('owl'); BOOK.wrong('seed');
  const nAct = BOOK.active().length;
  startReviewDrill(); await sleep(200);
  const w1 = q('#drill .hl').textContent;
  qa('#drill .opt').find(b => b.dataset.w !== w1).click();      // 先点错
  qa('#drill .opt').find(b => b.dataset.w === w1).click();      // 再点对
  await sleep(1300);
  while(q('#drill-skip')){ q('#drill-skip').click(); await sleep(150); }   // 其余全部跳过
  ok('复习统计只算一次就答对的', new RegExp('一次就答对 <b[^>]*>0</b> / ' + nAct + ' 个').test(q('#drill').innerHTML),
     q('#drill').innerText.replace(/\s+/g, ' ').slice(0, 50));
  q('#drill-done').click();
  await sleep(100);

  S.win = true; S.screen = 'end'; render();
  await sleep(150);
  ok('结算页渲染', !!q('.trophy') && !!q('.stat-row'));
  ok('结算页的词旁边不带 emoji', !qa('.word-chip').some(c => /\p{Extended_Pictographic}/u.test(c.textContent)));

  // 11 档案和两个学习段位
  PROFILE.reset(); BOOK.reset();
  ok('默认 L1，初始无熟悉度', PROFILE.getStage() === 'L1' && PROFILE.getFam('cat').s === 0);
  for(let i=0; i<4; i++) PROFILE.recordRight('cat', false);
  ok('无求助连对升至 S3 并封顶', PROFILE.isMastered('cat') && PROFILE.getFam('cat').s === 3);
  PROFILE.recordWrong('cat');
  ok('首错只记次数', PROFILE.getFam('cat').s === 3 && PROFILE.getFam('cat').miss === 1);
  PROFILE.recordWrong('cat');
  ok('连错退到 S0 保留次数', PROFILE.getFam('cat').s === 0 && PROFILE.getFam('cat').miss === 2);
  PROFILE.recordRight('cat', true);
  ok('求助答对只清连错', PROFILE.getFam('cat').s === 0 && PROFILE.getFam('cat').miss === 0);
  S.screen = 'title'; render();
  q('[data-stage=L0a]').click();
  q('#silent-mode').click();
  const profile = JSON.parse(localStorage.getItem('babel.profile.v1'));
  ok('标题切换 L0a 和课堂模式并保存', profile.stage === 'L0a' && profile.silentMode && PROFILE.isSilent());
  const quickQuiz = () => {
    q('#tw').click();
    return qa('#q-body .opt').find(b => b.textContent.trim() === wordZh(S._lastQuiz.w));
  };
  const phonicsWord = PHONICS_L0A[0].w;
  BOOK.wrong(phonicsWord);
  const reviewWeight = BAL.reviewWeight;
  BAL.reviewWeight = 1;
  startWordQuiz('enemy');
  const phonicsAnswer = quickQuiz();
  ok('L0a 快进后展示字母、例句与拼读选项', S._lastQuiz.w === phonicsWord &&
    q('.letter-badge').textContent.includes(phonicsWord) && q('.sentence-card').textContent.includes(PHONICS_L0A[0].sample) &&
    qa('#q-body .opt').length === 3 && qa('#q-body .opt').every(b => PHONICS_L0A.some(p => p.w === b.dataset.w)) &&
    phonicsAnswer?.dataset.w === phonicsWord && !q('.pre-reveal'));
  phonicsAnswer.click(); await sleep(850);
  ok('L0a 答对升级，与生词本同步', PROFILE.getFam(phonicsWord).s === 1 && BOOK.get(phonicsWord).streak === 1);
  startWordQuiz('shop');
  const secondAnswer = quickQuiz();
  ok('S1 默认藏图', q('.hint-medal').hidden && q('.show-hint'));
  q('.show-hint').click();
  ok('求助展开提示图', !q('.hint-medal').hidden);
  secondAnswer.click(); await sleep(850);
  ok('求助答对仍是 S1', PROFILE.getFam(phonicsWord).s === 1);
  BAL.reviewWeight = reviewWeight;
  q('[data-stage=L1]').click();
  BOOK.wrong('fox');
  showWordBook(); q('#wb-reset').click();
  ok('清空两个生词列表和存储，保留档案', !BOOK.active().length && !BOOK.mastered().length &&
    !localStorage.getItem('babel.wordbook.v1') && PROFILE.getFam(phonicsWord).s === 1 && !q('#wb-drill'));
  q('#wb-close').click();
  startRun();
  ok('重开后保留设置，重置药水和删卡次数', PROFILE.isSilent() && PROFILE.getStage() === 'L1' &&
     S.shopRemovedCount === 0 && !S.potions.length && qa('.potion-slot').length === BAL.maxPotions);
  ok('地图保证商店', S.map.nodes.some(n => n.type === 'shop') && q('.t-shop'));

  // 12 选牌迷雾和免考
  PROFILE.recordRight('wolf', false);
  pickReward('Wolf');
  ok('S1 选牌有塔雾', !!q('#cardquiz .fog-mask'));
  q('#cardquiz .show-hint').click();
  ok('拨开塔雾', !q('#cardquiz .fog-mask'));
  q('#cardquiz [data-w=wolf]').click(); await sleep(850);
  ok('拨雾答对收入牌组但不升阶', S.deck.at(-1).key === 'Wolf' && PROFILE.getFam('wolf').s === 1);
  PROFILE.recordRight('wolf', false);
  pickReward('Wolf');
  q('#cardquiz .listen').click();
  q('#cardquiz [data-w=wolf]').click();
  ok('S2 答对瞬间散雾，求助听音不升阶', !q('#cardquiz .fog-mask') && PROFILE.getFam('wolf').s === 2);
  await sleep(850);
  PROFILE.recordRight('wolf', false);
  const beforeTake = S.deck.length;
  pickReward('Wolf');
  ok('S3 免考', !q('#cardquiz .opt') && q('#cardquiz').innerText.includes('已掌握'));
  q('#take-card').click();
  ok('S3 直接收入牌组', S.deck.length === beforeTake + 1 && !q('#cardquiz'));

  // 13 战外与战内药水、星级、听音兜底
  S.hp = 25; S.potions = ['Dew','Shell']; render();
  qa('.potion-slot')[1].click();
  ok('战外不能使用护盾药水', S.potions.length === 2);
  q('.potion-slot').click();
  ok('战外回复生命', S.hp === 25 + POTIONS.Dew.effect.v && S.potions.length === 1);
  S._lastQuiz = { w:'cat', s:'A cat sleeps in sunlight.' };
  const sentence = S._lastQuiz;
  ok('语音评分按完整词、句子覆盖率和近音', taylorStars(sentence,'CATCH') === 1 &&
     taylorStars(sentence,'cat') === 2 && taylorStars(sentence,'sleeps in') === 2 &&
     taylorStars(sentence,'A CAT sleeps!') === 3 && taylorStars({w:'bee',alt:['be']},'Be!') === 3);
  startBattle('enemy', true);
  const battle = S.B, energy = battle.energy, turn = battle.turn;
  q('.potion-slot').click();
  ok('战内药水加盾', battle.block === POTIONS.Shell.effect.v);
  S.potions = ['Might','Wind']; render();
  q('.potion-slot').click(); q('.potion-slot').click();
  ok('力量和抽牌生效', battle.str === POTIONS.Might.effect.v && battle.hand.length === BAL.handSize + POTIONS.Wind.effect.v);
  S.potions = ['Flame','Echo']; render();
  const hp0 = battle.enemy.hp;
  q('.potion-slot').click(); q('.potion-slot').click();
  ok('烈焰伤害，未用塔之语不能喝回声', battle.enemy.hp === hp0 - POTIONS.Flame.effect.v && S.potions[0] === 'Echo');
  // 模拟浏览器播完示范，免依赖测试机语音包。
  const synth = window.speechSynthesis, originalSpeak = synth?.speak;
  let demo;
  if(synth) synth.speak = u => { demo = u; };
  openTaylor();
  ok('课堂模式跳过麦克风，无一键领奖', !q('#mic') && !q('#taylor-fb') && !q('#taylor .opt'));
  if(synth) synth.speak = originalSpeak;
  if(demo) demo.onend();
  else q('#taylor-demo').click();
  ok('示范后提供无图三选一与长按', qa('#taylor .opt').length === 3 && q('#taylor-hold') && !q('#taylor .hint-medal'));
  const atk = battle.atkBonus;
  q('#taylor [data-w=cat]').click();
  ok('自检只给标准奖励', battle.atkBonus === atk + BAL.taylorStar2Atk && !q('#taylor'));
  q('.potion-slot').click();
  ok('回声刷新塔之语且使用药水不耗回合能量', !battle.taylorUsed && battle.taylorOk && q('.taylor-btn') &&
    !S.potions.length && battle.energy === energy && battle.turn === turn);
  const shield = battle.block;
  openTaylor(); closeTaylor(true, 3);
  ok('三星给全额奖励', battle.block === shield + BAL.taylorStar3Block && battle.atkBonus === atk + BAL.taylorStar2Atk + BAL.taylorStar3Atk);
  backToMap();

  // 14 让可达节点依次走商店、未知事件，验证重绘和返回地图。
  function visit(type){
    const id = reachableIds()[0];
    S.map.byId[id].type = type;
    enterNode(id);
    return S.map.byId[id];
  }
  S.gold = 1000;
  visit('shop');
  const shelf = JSON.stringify(S._shop.items);
  render();
  const goods = S._shop.items;
  ok('入店无强制答题，货架稳定', !q('.overlay') && q('#shop-talk') && goods.length === 8 &&
    new Set(goods.filter(g => g.type === 'card').map(g => g.key)).size === 4 &&
    goods.filter(g => g.type === 'potion').length === 2 && JSON.stringify(goods) === shelf);
  q('#shop-talk').click();
  quickQuiz().click(); await sleep(850);
  ok('交谈答对全场八折', S._shop.quizDiscount && goods.every(g => shopPrice(g) === Math.round(g.base * .8)));
  q('#shop-talk').click();
  ok('商店使用同一句塔之语', activeTaylor?.q.w === S._lastQuiz.w && activeTaylor.mode === 'shop');
  closeTaylor(true);
  ok('商店叠加七折且仅一次', S._shop.taylorDiscount && !q('#shop-talk') && goods.every(g => shopPrice(g) === Math.round(g.base * .7)));
  const nDeck = S.deck.length, money = S.gold;
  q('.shop-item .buy').click();
  buyShopItem(0);
  ok('买卡直接入组，记词且不能重复购买', !q('#cardquiz') && !q('#reward') && S.deck.length === nDeck + 1 &&
    S.learned.has(goods[0].key.toLowerCase()) && S.gold === money - shopPrice(goods[0]));
  qa('.shop-item .buy')[4].click();
  qa('.shop-item .buy')[6].click();
  ok('购买药水和遗物', S.potions.includes(goods[4].key) && S.relics.includes(goods[6].key));
  qa('.shop-item .buy')[7].click();
  q('#remove-picker .card').click();
  ok('删卡每店限一次', S.deck.length === nDeck && S.shopRemovedCount === 1 && qa('.shop-item .buy')[7].disabled);
  q('#shop-leave').click();
  visit('shop');
  ok('下一家删卡加价', shopPrice(S._shop.items[7]) === BAL.shopRemoveBase + BAL.shopRemoveStep);
  S.deck = S.deck.slice(0, 5);
  qa('.shop-item .buy')[7].click();
  ok('至少保留五张牌', !q('#remove-picker') && S.shopRemovedCount === 1);
  q('#shop-leave').click();
  const weights = BAL.unknownWeights;
  BAL.unknownWeights = {event:1};
  const eventNode = visit('unknown');
  BAL.unknownWeights = weights;
  ok('未知节点展开为事件', eventNode.resolved === 'event' && S.screen === 'event' &&
    qa('.event-choices button').length === S._event.choices.length && !q('.overlay'));
  const choices = S._event.choices;
  const eventGold = S.gold, eventHp = S.hp;
  const index = choices.findIndex(c => c.quiz);
  qa('.event-choices button')[index < 0 ? 0 : index].click();
  if(index >= 0){
    quickQuiz();
    q('#q-skip').click();
    ok('事件跳过识句只给保底', S._event.result.text === choices[index].fail.text && S.gold >= eventGold && S.hp >= eventHp);
  }
  const after = S.gold;
  applyEventEffect({gold:100});
  render();
  ok('事件结算只生效一次', after === S.gold && q('.event-result') && !q('.event-choices'));
  q('.story-event .primary').click();
  ok('事件返回地图有节点图标', S.screen === 'map' && q('.mnode.t-event'));
  openEvent();
  S.hp = 30; S.potions = [];
  const prevRelics = S.relics.length;
  applyEventEffect({gold:5,heal:5,potion:'Dew',upgrade:1,relic:true,text:'奖励'});
  ok('事件复合奖励', S.gold === after + 5 && S.hp === 35 && S.potions[0] === 'Dew' &&
    S.deck.some(c => c.up) && S.relics.length === prevRelics + 1);
  q('.story-event .primary').click();

  ok('无未捕获异常', errs.length === 0, errs.join(' | '));
  return out;
})()`, returnByValue: true, awaitPromise: true, userGesture: true,
  });
  if(evaluated.exceptionDetails) throw new Error(evaluated.exceptionDetails.exception?.description || evaluated.exceptionDetails.text);
  const results = evaluated.result.value;

  const all = results.concat(pageErrors.length ? [{ name: '页面级异常', pass: false, extra: pageErrors.join(' | ') }] : []);
  const failed = all.filter(r => !r.pass);

  console.log(`\n巴别塔冒烟回归：${all.length - failed.length}/${all.length} 通过\n`);
  for (const r of all){
    const mark = r.pass ? '  ✓' : '  ✗';
    const extra = r.extra === undefined || r.extra === '' ? '' : '  ' + (typeof r.extra === 'string' ? r.extra : JSON.stringify(r.extra));
    console.log(`${mark} ${r.name}${extra}`);
  }
  if (failed.length) { console.log('\n有失败项，退出码 1\n'); process.exitCode = 1; }
  else console.log('\n全部通过\n');
} catch (e) {
  console.error('回归执行失败：', e.message);
  process.exitCode = 1;
} finally {
  chrome_exit();
  setTimeout(() => {
    try { rmSync(profile, { recursive: true, force: true }); } catch {}   // 用完清掉临时用户目录
    process.exit(process.exitCode || 0);
  }, 800);
}
