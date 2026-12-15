/* =========================================================
   巴别塔 Babel Tower · 页面：标题 / 序章 / 结算 / 生词本 + 渲染路由
   ========================================================= */
let __screen = null;
function render(){
  $app.classList.toggle('on-map', S.screen === 'map');
  $app.classList.remove('screen-enter'); void $app.offsetWidth; $app.classList.add('screen-enter');
  if(S.screen !== __screen){ __screen = S.screen; scrollTo(0, 0); }   // 换界面时回到页面顶部：小屏上战斗页会被往下滚，不回顶下一屏就顶到半截
  if(S.screen==='title') return renderTitle();
  if(S.screen==='map') return renderMap(true);
  if(S.screen==='battle') return renderBattle();
  if(S.screen==='rest') return renderRest();
  if(S.screen==='chest') return renderChest();
  if(S.screen==='shop') return renderShop();
  if(S.screen==='event') return renderEvent();
  if(S.screen==='end') return renderEnd();
}
/* ---------- 标题页 ---------- */
function renderTitle(){
  $app.innerHTML = `
  <div class="title-page screen-enter">
    <div class="logo-tower">🏰</div>
    <div class="logo-cn">巴别塔</div>
    <div class="logo-en">BABEL · TOWER</div>
    <div class="title-sub">杀戮尖塔式卡牌爬塔 · 英语零起点学习游戏</div>
    <div><span class="tag">角色：生物学家 🌼</span><span class="tag">一层约 15 分钟</span><span class="tag">零基础可玩</span></div>
    <div class="study-settings">
      <div class="study-label">学习段位</div>
      <div class="stage-switch">
        <button data-stage="L0a" aria-pressed="${PROFILE.getStage()==='L0a'}" ${phonicsEntries.length ? '' : 'disabled'} onclick="PROFILE.setStage('L0a'); renderTitle()">L0a 自然拼读<small>${phonicsEntries.length ? '零基础起步' : '未加载拼读词库'}</small></button>
        <button data-stage="L1" aria-pressed="${PROFILE.getStage()==='L1'}" onclick="PROFILE.setStage('L1'); renderTitle()">L1 基础单词<small>生物词汇</small></button>
      </div>
      <button id="silent-mode" role="switch" aria-checked="${PROFILE.isSilent()}" onclick="PROFILE.setSilent(!PROFILE.isSilent()); renderTitle()">🔇 课堂静音模式 · 免开麦 <i></i></button>
    </div>
    <button class="primary cta" onclick="startRun()">开始爬塔 ▶</button>
    ${BOOK.active().length || BOOK.mastered().length ? `<div style="margin-top:14px"><button onclick="showWordBook()">📕 生词本里有 ${BOOK.active().length} 个词待复习</button></div>` : ''}
    <p class="footer-note">师生共创项目 · Demo v2 · 词表随正式版扩展至完整自然拼读课程</p>
  </div>`;
}
function startRun(){
  S.maxHp=BAL.maxHp; S.hp=BAL.maxHp; S.gold=0; S.deck=START_DECK.map(k=>newCard(k));
  S.potions=[]; S.shopRemovedCount=0; S._shop=null; S._event=null; S._lastQuiz=null;
  S.relics=[]; S.current=null; S.visited=[]; S.map=generateMap();
  S.learned=new Set(); S.quizStats={ok:0,bad:0}; S.review={seen:0,right:0,mastered:0}; S.battlesWon=0; S.B=null;
  S.screen='map'; render();
  if(!S.prologueSeen) showPrologue();
}
/* ---------- 序章 ---------- */
function showPrologue(){ S.prologueStep=0; renderPrologue(); }
function renderPrologue(){
  const p = PROLOGUE[S.prologueStep];
  const last = S.prologueStep===PROLOGUE.length-1;
  const ov = document.createElement('div'); ov.className='overlay'; ov.id='prologue';
  ov.innerHTML = `<div class="modal">
    <h2>${p.t}</h2><hr class="divider">
    <div class="prologue-step">${p.d}</div><hr class="divider">
    <button class="primary" onclick="prologueNext()">${last?'开始冒险 ▶':'下一步 →'}</button>
    <span style="display:inline-block; width:12px"></span>
    <button class="ghost" onclick="document.getElementById('prologue').remove(); S.prologueSeen=true">跳过教学</button>
    <div class="pro-dots">${PROLOGUE.map((_,i)=>`<i class="${i===S.prologueStep?'on':''}"></i>`).join('')}</div>
  </div>`;
  document.body.appendChild(ov);
}
function prologueNext(){
  S.prologueSeen=true;
  document.getElementById('prologue')?.remove();
  S.prologueStep++;
  if(S.prologueStep < PROLOGUE.length) renderPrologue();
}
/* ---------- 结算 ---------- */
function renderEnd(){
  const win = S.win;
  const learned = [...S.learned].filter(w => WORDS[w] || phonicsEntries.some(q => q.w === w));
  const relics = S.relics;                       // 修：遗物直接读 S.relics，不再混进 S.learned
  const due = BOOK.active();
  const chip = w => `<span class="word-chip" onclick="speak('${w}')" title="点击听发音">${w} · ${wordZh(w)}</span>`;
  $app.innerHTML = `
  <div class="panel screen-enter" style="text-align:center; margin-top:4vh; padding-top:30px; position:relative; overflow:hidden;">
    ${win?'<div class="rays"></div>':''}
    <div class="${win?'trophy':'campfire'}">${win?'🏆':'🌙'}</div>
    <h1 style="font-size:30px; ${win?'':'color:var(--muted)'}">${win?'你击败了塔灵巨蛇，登顶第一层！':'这次倒在了半路……'}</h1>
    <p class="muted">${win?'塔尖传来低语：Well done, little linguist.':'塔会记住你走过的每一步。'}</p>
    <hr class="divider">
    <h2 style="font-size:20px">本局学到的词（${learned.length}）</h2>
    <div class="word-chips">${learned.map(chip).join('') || '<span class="muted">这一局还没有答对单词，再试一次吧</span>'}</div>
    ${relics.length ? `<p class="muted" style="font-size:13px">获得的遗物：${relics.map(w => `${RELICS[w].en}（${RELICS[w].zh}）`).join('、')}</p>` : ''}
    ${due.length ? `<hr class="divider"><h2 style="font-size:20px">生词本里还要复习（${due.length}）</h2><div class="word-chips">${due.map(chip).join('')}</div>` : ''}
    <p class="muted" style="font-size:12px; margin-top:8px">点单词可以听发音。答错的词会留在生词本里，下次进塔优先再考。</p>
    <hr class="divider">
    <div class="stat-row">
      <div class="stat-box"><b>${S.battlesWon}</b><span>战斗胜利</span></div>
      <div class="stat-box"><b>${S.quizStats.ok}</b><span>识句答对</span></div>
      <div class="stat-box"><b>${S.review.mastered}</b><span>生词掌握</span></div>
      <div class="stat-box"><b>${S.gold}</b><span>金币</span></div>
    </div>
    <p style="margin-top:20px"><button class="primary cta" style="font-size:17px; padding:13px 40px" onclick="startRun()">🔁 再来一局</button>
      <button onclick="showWordBook()">📕 查看生词本</button>
      <button onclick="S.screen='title'; render()">返回标题</button></p>
    <p class="footer-note">Demo v2 · 词表会随正式版扩展至完整自然拼读课程（L0）与教材句（L4）</p>
  </div>`;
}
/* ---------- 生词本面板 与 集中复习（回归训练） ---------- */
function showWordBook(){
  document.getElementById('wordbook')?.remove();
  const act = BOOK.active().map(w => ({ w, ...BOOK.get(w) })).sort((a, b) => a.streak - b.streak || (a.last || 0) - (b.last || 0));
  const mas = BOOK.mastered(), inBattle = S.screen === 'battle';
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'wordbook';
  ov.innerHTML = `<div class="modal">
    <h2>📕 生词本</h2>
    <p class="muted" style="font-size:13px; line-height:1.7">识句、选牌时答错或跳过的词会自动记在这里，塔之后会优先再考你。<br>连续答对 2 次就算掌握。点单词可以听发音。</p>
    <hr class="divider">
    ${act.length ? `<div class="q-title">待复习 ${act.length} 个</div>
      <div class="word-chips">${act.map(e => `<span class="word-chip" onclick="speak('${e.w}')" title="点击听发音">${e.w} · ${e.zh}<small>${e.streak ? '答对 ' + e.streak + '/2' : '还没答对过'}</small></span>`).join('')}</div>`
    : '<p class="muted">现在没有要复习的生词。</p>'}
    ${mas.length ? `<hr class="divider"><div class="q-title">已掌握 ${mas.length} 个</div>
      <div class="word-chips dim">${mas.map(w => `<span class="word-chip" onclick="speak('${w}')" title="点击听发音">${w} · ${wordZh(w)}</span>`).join('')}</div>` : ''}
    <hr class="divider">
    <div class="row-center">
      ${act.length && !inBattle ? `<button class="primary" id="wb-drill">开始复习（${act.length} 个）</button>` : ''}
      <button id="wb-close">关闭</button>
    </div>
    <button class="ghost" id="wb-reset">🗑️ 清空生词本</button>
    ${act.length && inBattle ? '<p class="muted" style="font-size:12px; margin-top:8px">战斗结束后可以集中复习</p>' : ''}
  </div>`;
  document.body.appendChild(ov);
  ov.querySelector('#wb-close').onclick = () => ov.remove();
  ov.querySelector('#wb-reset').onclick = () => { BOOK.reset(); render(); showWordBook(); };
  const drill = ov.querySelector('#wb-drill');
  if(drill) drill.onclick = () => { ov.remove(); startReviewDrill(); };
}
function startReviewDrill(){
  const list = shuffle(BOOK.active());
  if(!list.length) return;
  const stat = { right:0, total:list.length };
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'drill';
  ov.innerHTML = '<div class="modal"><div id="drill-body"></div></div>';
  document.body.appendChild(ov);
  const body = ov.querySelector('#drill-body');
  let idx = 0;
  const next = () => {
    if(idx >= list.length){                                  // 全部过完一遍
      const left = BOOK.active().length;
      body.innerHTML = `<div class="trophy">📖</div><h2>复习完成</h2>
        <p style="font-size:16px">这次一次就答对 <b style="color:var(--gold-hi)">${stat.right}</b> / ${stat.total} 个${left ? `，还有 ${left} 个词留在生词本里` : '，生词本清空了！'}</p>
        <p class="muted" style="font-size:13px">下次进塔，它们还会再出现。</p>
        <button class="primary" id="drill-done" style="margin-top:10px">好的</button>`;
      SFX.win();
      body.querySelector('#drill-done').onclick = () => { ov.remove(); render(); };
      return;
    }
    const q = questionFor(list[idx++]);
    body.innerHTML = `<div class="tw-line" style="color:var(--gold)">Review time!</div>
      <h2>📖 生词复习 · 第 ${idx} / ${list.length} 个</h2>
      <div id="q-body"></div>
      <button class="ghost" id="drill-skip">跳过这个</button>`;
    let miss = false;                                            // 先答错再答对的不算"一次就答对"
    mountQuestion(body.querySelector('#q-body'), q, { title: '', onWrong: () => { miss = true; }, onRight: () => { if(!miss) stat.right++; body.querySelector('#drill-skip').disabled = true; setTimeout(next, 650); } });
    body.querySelector('#drill-skip').onclick = next;
  };
  next();
}
