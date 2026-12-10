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

  const results = (await send('Runtime.evaluate', {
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
  const ci = S.B.hand.findIndex(c => CARDS[c.key].cost > 0);      // 挑一张要花能量的牌（蜂刺 Bee 是 0 费，点了能量不会变）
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
  ok('答题时遮住中文卡名', !/猫爪|犬守|蜂刺|叶盾|狼群|狮吼|狡狐|蚁力|鲸浪|鹿鸣|巨掌|绽放|根须|轻羽|疾跳/.test(q('#cardquiz').innerText || ''));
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

  ok('无未捕获异常', errs.length === 0, errs.join(' | '));
  return out;
})()`, returnByValue: true, awaitPromise: true, userGesture: true,
  })).result.value;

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
