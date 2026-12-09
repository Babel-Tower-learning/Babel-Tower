/* =========================================================
   巴别塔 Babel Tower · 冒烟回归（命令行工具，不参与游戏运行）
   ---------------------------------------------------------
   用无头 Chrome/Edge 打开 index.html，逐个驱动核心机制，检查是否有
   JS 异常、状态是否走通、关键界面是否渲染。改完代码跑一条：

       node tools/smoke-test.mjs

   退出码 0 = 全过，1 = 有失败项。
   Chrome 不在默认路径时用环境变量指定：CHROME_PATH=...
   ========================================================= */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { existsSync } from 'node:fs';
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

const PORT = 9400 + Math.floor(Math.random() * 100);
const PROFILE = join(tmpdir(), 'babel-smoke-' + Date.now());

const browser = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu',
  '--allow-file-access-from-files', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

let ws, nextId = 1;
const pending = new Map();
const pageErrors = [];

async function devtoolsUrl(){
  for (let i = 0; i < 120; i++){
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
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
  ws = new WebSocket(await devtoolsUrl());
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
  const q = s => document.querySelector(s);
  const ok = (name, cond, extra) => out.push({ name, pass: !!cond, extra });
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
  ok('地图节点数 > 20', document.querySelectorAll('.mnode').length > 20, document.querySelectorAll('.mnode').length);
  ok('开局有可走节点', reachableIds().length > 0, reachableIds().length);
  ok('开局画出可走蓝线', document.querySelectorAll('#routes .r-open path').length > 0,
     document.querySelectorAll('#routes .r-open path').length);

  // 3 序章跳过（inline handler 里引用 const S，最容易炸）
  q('#prologue .ghost').click();
  await sleep(120);
  ok('跳过教学生效', !q('#prologue') && S.prologueSeen === true);

  // 4 识句
  const nodeId = reachableIds()[0];
  enterNode(nodeId);
  await sleep(1800);
  ok('识句弹层出现', document.querySelectorAll('.overlay .opt').length === 3);
  const quizW = S._lastQuiz && S._lastQuiz.w;
  ok('记录当前题目', !!quizW, quizW);
  const optEls = [...document.querySelectorAll('.overlay .opt')];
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
  document.querySelector('.card.playable').click();
  await sleep(150);
  ok('出牌消耗能量', S.B.energy < BAL.energy, S.B.energy);
  document.querySelector('.endturn-btn').click();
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
    document.querySelector('.endturn-btn').click();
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

  // 8 机制三
  S.B.over = true;
  openCardReward();
  await sleep(300);
  ok('三选一出现', document.querySelectorAll('#reward .card').length === 3);
  const deckBefore = S.deck.length;
  document.querySelector('#reward .card').click();
  await sleep(300);
  ok('选牌后弹出认词题', !!q('#cardquiz'));
  ok('答题时遮住中文卡名', !/猫爪|犬守|蜂刺|叶盾|狼群|狮吼|狡狐|蚁力|鲸浪|鹿鸣/.test(q('#cardquiz').innerText || ''));
  const cardW = (q('#cardquiz .cname')?.textContent || '').replace('🔊', '').replace('+', '').trim().toLowerCase();
  const cqRight = [...document.querySelectorAll('#cardquiz .opt')].find(b => b.textContent.trim() === wordZh(cardW));
  ok('卡名题选项含答案', !!cqRight, cardW);
  if (cqRight) cqRight.click();
  await sleep(1500);
  ok('答对后卡入牌组', S.deck.length === deckBefore + 1);

  // 9 宝箱 / 休息
  S.screen = 'chest';
  openChest(true);
  await sleep(150);
  const g0 = S.gold, r0 = S.relics.length;
  q('.panel button.primary').click();
  await sleep(150);
  ok('宝箱给遗物 + 金币', S.relics.length === r0 + 1 && S.gold > g0);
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
  ok('升级选择器出现', !!q('#upicker') && document.querySelectorAll('#upicker .card').length > 0);
  document.querySelector('#upicker .card').click();
  await sleep(200);
  ok('卡牌升级生效', S.deck.some(c => c.up));
  showDeck();
  await sleep(100);
  ok('牌组面板', document.querySelectorAll('#deckview .card').length === S.deck.length);
  document.querySelector('#deckview button').click();
  showWordBook();
  await sleep(150);
  ok('生词本面板', !!q('#wordbook'));
  q('#wb-close').click();
  await sleep(100);
  S.win = true; S.screen = 'end'; render();
  await sleep(150);
  ok('结算页渲染', !!q('.trophy') && !!q('.stat-row'));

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
}
function chrome_exit(){
  try { ws?.send(JSON.stringify({ id: 999999, method: 'Browser.close', params: {} })); } catch {}
  browser.kill();
  setTimeout(() => process.exit(process.exitCode || 0), 300);
}
