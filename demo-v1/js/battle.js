/* =========================================================
   巴别塔 Babel Tower · 战斗循环 + 机制二：塔之语
   ========================================================= */
/* ---------- 战斗 ---------- */
function makeEnemy(tier){
  const key = tier==='boss' ? 'serpent' : tier==='elite' ? 'bear' : pick(ENEMY_POOL);
  const m = MONSTERS[key];
  return {key, ...m, hp:m.hp, hpMax:m.hp, block:0, str:0, idx:0};
}
function startBattle(tier, quizOk=false){
  const draw = shuffle(S.deck);
  S.B = {
    tier, enemy: makeEnemy(tier),
    draw, hand:[], discard:[],
    energy:BAL.energy, block:0, str:0,
    turn:1, atkBonus: quizOk?BAL.quizAtkBonus:0,
    taylorOk: quizOk, taylorUsed:false, taylorSentence:S._lastQuiz,
    firstAtkUsed:false, ended:false, over:false,
    tips: !S._battleTipShown,
  };
  S._battleTipShown = true;
  S.screen='battle';
  if(S.relics.includes('Herb')) S.B.block += BAL.herbBlock;
  for(let i=0;i<BAL.handSize;i++) drawCard();
  render();
  if(tier==='boss') SFX.boss();
  if(quizOk) toast(`🗼 塔之祝福：本场战斗攻击 +${BAL.quizAtkBonus}`);
}
function drawCard(){
  if(!S.B.draw.length){ S.B.draw = shuffle(S.B.discard); S.B.discard=[]; }
  if(S.B.draw.length) S.B.hand.push(S.B.draw.pop());
}
function cardVals(c){
  const d = CARDS[c.key]; return {...d, v: c.up ? d.up : d.v};
}
function cardName(c){ const d=CARDS[c.key]; return c.up ? d.en+'+' : d.en; }

function renderBattle(){
  const B = S.B, e = B.enemy;
  const intent = e.pattern[e.idx % e.pattern.length];
  const intentCls = 'a' in intent ? 'atk' : 'd' in intent ? 'dfc' : 'buf';
  const intentTxt = 'a' in intent ? `⚔️ 攻击 ${intent.a + e.str}` : 'd' in intent ? `🛡️ 防御 ${intent.d}` : `⬆️ 力量 +${intent.b}`;
  const n = B.hand.length;
  const hand = B.hand.map((c,i)=>{
    const d = cardVals(c), playable = B.energy >= d.cost && !B.ended;
    return cardHtml(c, {
      cls: `${playable?'playable':''} ${B.energy<d.cost?'too-expensive':''}`,
      attrs: `style="--r:${(i - (n-1)/2) * 3.4}deg; --y:${Math.abs(i - (n-1)/2) * 7}px" onclick="playCard(${c.id})"`,
    });
  }).join('');
  $app.innerHTML = `${hud()}
  <div class="panel battle-stage">
    <div class="battle-top" style="display:flex; gap:12px;">
      <div class="fighter" id="me">
        <div class="avatar">🧑‍🔬</div>
        <div class="fname">生物学家（你）</div>
        <div class="hpbar mine"><i style="width:${Math.max(0,S.hp/S.maxHp*100)}%"></i></div>
        <div class="hpnum">❤️ ${Math.max(0,S.hp)} / ${S.maxHp}${B.block?`　🛡️ ${B.block}`:''}</div>
        <div class="buffs">${B.str?`💪 力量 +${B.str}　`:''}${B.atkBonus?`🗼 塔之祝福 +${B.atkBonus}`:''}</div>
      </div>
      <div class="fighter" id="foe">
        <div class="avatar">${e.emoji}</div>
        <div class="fname">${e.name}</div>
        <div class="hpbar ene"><i style="width:${Math.max(0,e.hp/e.hpMax*100)}%"></i></div>
        <div class="hpnum">❤️ ${Math.max(0,e.hp)} / ${e.hpMax}${e.block?`　🛡️ ${e.block}`:''}</div>
        <div class="intent ${intentCls}">意图：${intentTxt}</div>
        <div class="buffs">${e.str?`💪 力量 +${e.str}`:''}</div>
      </div>
    </div>
    <div class="battle-mid">
      <div class="energy-orb">${B.energy}<small>/${BAL.energy} ⚡</small></div>
      <div class="res-chip">🌀 第 ${B.turn} 回合</div>
      ${B.taylorOk && !B.taylorUsed && !B.ended && !B.over ? `<button class="taylor-btn res-chip" onclick="openTaylor()">🗼 塔之语 · 跟读拿奖励</button>`:''}
      <button class="endturn-btn" ${B.ended?'disabled':''} onclick="endTurn()">结束回合 ⏭</button>
    </div>
    ${B.tips?`<div class="battle-tip">💡 点击卡牌打出 · 留意敌人意图 · 打不过就多堆 🛡️ 护盾</div>`:''}
    <div class="hand">${hand}</div>
    <div style="display:flex; justify-content:space-between; margin-top:8px;">
      <div class="pile-chip">抽牌堆<b>${B.draw.length}</b></div>
      <div class="pile" style="align-self:center">${B.tips?'':'　'}</div>
      <div class="pile-chip">弃牌堆<b>${B.discard.length}</b></div>
    </div>
  </div>`;
}
function floatAt(sel, text, cls=''){
  const host = document.querySelector(sel); if(!host) return;
  const f = document.createElement('div'); f.className='float-dmg '+cls; f.textContent=text;
  f.style.left = (28+Math.random()*44)+'%'; f.style.top='26%';
  host.style.position='relative'; host.appendChild(f);
  setTimeout(()=>f.remove(),1000);
}
function foeCenter(){
  const foe = document.getElementById('foe');
  if(!foe) return {x:innerWidth/2, y:innerHeight/3};
  const r = foe.getBoundingClientRect();
  return {x: r.left + r.width/2, y: r.top + r.height/2.4};
}
function playCard(cid){
  const B = S.B; if(B.ended || B.over) return;
  const ci = B.hand.findIndex(c=>c.id===cid); if(ci<0) return;
  const c = B.hand[ci]; const d = cardVals(c);
  if(B.energy < d.cost){ toast('⚡ 能量不够了'); SFX.bad(); return; }
  SFX.card();
  B.energy -= d.cost;
  B.hand.splice(ci,1); B.discard.push(c);
  const isAtk = d.type==='atk';
  const bonus = B.str + (isAtk?B.atkBonus:0) + (isAtk && S.relics.includes('Feather') && !B.firstAtkUsed ? (B.firstAtkUsed=true,BAL.featherBonus) : 0);
  if('hits' in d && d.hits>1){
    for(let i=0;i<d.hits;i++) setTimeout(()=>dealEnemy(d.v + bonus), i*180);
  }else if(d.type==='atk'){ dealEnemy(d.v + bonus); }
  if(d.type==='def'){ B.block += d.v; SFX.block(); floatAt('#me','+'+d.v+' 🛡️','block'); }
  if(c.key==='Bear'){ B.block += d.v; SFX.block(); floatAt('#me','+'+d.v+' 🛡️','block'); }
  if(c.key==='Flower'||c.key==='Deer'){ const h=d.v; S.hp=Math.min(S.maxHp,S.hp+h); SFX.heal(); floatAt('#me','+'+h+' ❤️','heal'); }
  if(c.key==='Deer'){ B.block += d.up?4:3; }
  if(c.key==='Ant'){ B.str += d.v; SFX.buff(); floatAt('#me','💪 +'+d.v,'buff'); }
  if(c.key==='Owl'||c.key==='Fox'){ for(let i=0;i<d.v;i++) drawCard(); }
  render();
}
function dealEnemy(raw){
  const B=S.B, e=B.enemy;
  if(B.over || e.hp<=0) return;
  const dmg = Math.max(0, raw - e.block);
  if(e.block>0){ e.block=Math.max(0,e.block-raw); }
  e.hp -= dmg;
  SFX.hit();
  const p = foeCenter();
  FX.burst(p.x, p.y, RED_BURST, 14, 4);
  floatAt('#foe', '-'+dmg);
  const foe = document.getElementById('foe');
  if(foe){ foe.classList.add('shake','flash'); setTimeout(()=>foe.classList.remove('shake','flash'),330); }
  if(e.hp<=0) return winBattle();
}
function endTurn(){
  const B=S.B, e=B.enemy; if(B.ended || B.over) return;
  B.ended=true; render();
  showBanner('敌方回合', true);
  setTimeout(()=>{
    if(B.over || S.B !== B) return;
    B.discard.push(...B.hand); B.hand=[];
    const intent = e.pattern[e.idx % e.pattern.length];
    e.block = 0;                                   // 修：敌人护盾只维持到它自己的下一个回合（原来是永久累积）
    if('a' in intent){
      const raw = intent.a + e.str;
      const dmg = Math.max(0, raw - B.block);
      if(B.block>0) B.block=Math.max(0,B.block-raw);
      S.hp -= dmg;
      SFX.hit(); hitFlash();
      floatAt('#me','-'+dmg);
      const me = document.getElementById('me');
      if(me){ me.classList.add('shake'); setTimeout(()=>me.classList.remove('shake'),330); }
      if(S.hp<=0) return lose();
      toast(`${e.emoji} ${e.name.split(' ')[0]}攻击了 ${raw} 点（护盾抵挡后 ${dmg}）`);
    }else if('d' in intent){ e.block += intent.d; SFX.block(); toast(`${e.emoji} 敌人进入防御 🛡️ +${intent.d}`); }
    else if('b' in intent){ e.str += intent.b; SFX.buff(); toast(`${e.emoji} 敌人变强了 💪 +${intent.b}`); }
    e.idx++;
    setTimeout(()=>{
      B.turn++; B.ended=false; B.energy=BAL.energy; B.block=0; B.firstAtkUsed=false;
      for(let i=0;i<BAL.handSize;i++) drawCard();
      render();
      showBanner('你的回合');
    }, 700);
  }, 650);
}
function winBattle(){
  const B=S.B;
  if(B.over) return;
  B.over=true;
  if(activeTaylor?.owner === B) closeTaylor(false);
  S.battlesWon++;
  const g = B.tier==='boss' ? BAL.goldBoss : B.tier==='elite' ? BAL.goldElite : BAL.goldNormal;
  S.gold += g;
  if(B.tier==='boss'){
    SFX.win();
    const p = foeCenter();
    FX.burst(p.x, p.y, GOLD_BURST, 60, 9);
    S.screen='end'; S.win=true; render(); return;
  }
  SFX.coin();
  const chance = B.tier === 'elite' ? BAL.potionDropElite : BAL.potionDropNormal;
  const drop = potionKeys.length && Math.random() < chance ? ' · ' + grantPotion(pick(potionKeys)) : '';
  toast(`🎉 胜利！金币 +${g}${drop}`);
  if(B.tier==='elite' && Math.random() < BAL.eliteRelicChance){       // 文档 §5.1：精英掉遗物
    const r = grantRandomRelic();
    if(r) setTimeout(()=>toast(`🏺 精英掉落遗物：${RELICS[r].emoji} ${RELICS[r].en} · ${RELICS[r].zh}`), 900);
  }
  setTimeout(()=>{ openCardReward(); }, 800);
}
function lose(){
  SFX.lose();
  S.screen='end'; S.win=false; render();
}
/* ---------- 机制二：塔之语 ---------- */
const taylorWords = text => text.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || [];
function taylorStars(q, transcript){
  const heard = new Set(taylorWords(transcript));
  const hit = [q.w, ...(q.alt || [])].some(alt => {
    const words = taylorWords(alt);
    return words.length && words.every(w => heard.has(w));
  });
  const words = [...new Set(taylorWords(q.s || q.w))];
  // 字母示例句仍按字母或示例词评分；未标段位的节点句子按整句评分。
  if(q.letter || /^L[01]/.test(q.stage || '') || words.length <= 1) return hit ? 3 : 1;
  const target = q.w.toLowerCase();
  const coverage = words.filter(w => heard.has(w) || (w === target && hit)).length / words.length;
  if(hit && coverage >= BAL.taylorStar3Coverage) return 3;
  return hit || coverage >= BAL.taylorStar2Coverage ? 2 : 1;
}
let activeTaylor = null;
function openTaylor(mode = 'battle', onShopReward = null){
  const shop = mode === 'shop', owner = shop ? S._shop : S.B;
  if(activeTaylor || S.screen !== mode || !owner || owner.taylorUsed) return;
  if(shop ? !owner.quizDiscount : (!owner.taylorOk || owner.ended || owner.over)) return;
  const q = owner.taylorSentence || S._lastQuiz || pickQuestion(shop ? 'shop' : owner.tier);
  owner.taylorSentence = q;
  owner.taylorUsed = true;
  const veil = document.createElement('div');
  veil.className = 'dark-veil'; veil.id = 'taylor';
  veil.innerHTML = `<div class="modal">
    <div class="tw-line">Let the tower hear your voice!</div>
    <h2>🗼 塔之语</h2>
    ${quizText(q)}
    <button id="taylor-demo">🔊 听示范</button>
    <div id="taylor-task"></div>
    <div class="quiz-said" id="taylor-said" aria-live="polite"></div>
    <hr class="divider">
    <button class="ghost" onclick="closeTaylor(false)">放弃（无惩罚）</button>
  </div>`;
  document.body.appendChild(veil);
  const t = activeTaylor = {
    mode, owner, q, veil, onShopReward, failures:0,
    task:veil.querySelector('#taylor-task'), said:veil.querySelector('#taylor-said'),
    demo:veil.querySelector('#taylor-demo'),
  };
  t.demo.onclick = () => speak(q.s || q.w);
  if(!SR || PROFILE.isSilent() || navigator.onLine === false) return taylorFallback(t);
  t.task.innerHTML = '<button class="mic-btn" id="mic" aria-label="开始跟读">🎤</button>';
  t.task.querySelector('#mic').onclick = doRead;
  t.said.textContent = '听完示范，点击麦克风跟读。';
  speak(q.s || q.w);
}
function doRead(){
  const t = activeTaylor, mic = t?.task.querySelector('#mic');
  if(!mic || mic.disabled) return;
  mic.disabled = true;
  t.demo.disabled = true;
  mic.classList.add('listening');
  t.said.textContent = '🎙️ 正在听……';
  let stars = 1, done = false;
  function finish(){
    if(done || activeTaylor !== t) return;
    done = true;
    t.recognition = null;
    mic.disabled = t.demo.disabled = false;
    mic.classList.remove('listening');
    if(stars >= 2) return closeTaylor(true, stars);
    if(++t.failures >= 2) return taylorFallback(t);
    t.said.textContent = '⭐ 勇敢开口了！再试一次，慢慢读。';
  }
  try {
    window.speechSynthesis?.cancel();
    const sr = t.recognition = new SR();
    sr.lang = 'en-US'; sr.interimResults = false; sr.maxAlternatives = 3;
    sr.onresult = ev => {
      for(const r of Array.from(ev.results[0])) stars = Math.max(stars, taylorStars(t.q, r.transcript));
    };
    sr.onerror = sr.onend = finish;
    sr.start();
  } catch { finish(); }
}

/* 自检先听示范。系统没有可用语音时，允许确认已看过示范，再完成同样的任务。 */
function taylorFallback(t){
  const {task, said, q, demo} = t;
  task.innerHTML = '<div class="stars">⭐⭐ 听音自检 · 标准奖励</div>';
  said.textContent = t.failures ? '⭐ 继续试试听音辨词吧，先听示范。' : '先听示范，再选择释义或按住跟读。';
  demo.disabled = true;
  let ready = false;
  function unlock(){
    if(ready || activeTaylor !== t) return;
    ready = true;
    clearTimeout(t.timeout);
    demo.disabled = false;
    t.veil.querySelector('.sentence-card').hidden = true;
    said.textContent = '刚才的目标词是什么意思？';
    task.insertAdjacentHTML('beforeend', `<div class="opts">${quizOptions(q)}</div>
      <button id="taylor-hold">或按住跟读 1.5 秒</button>`);
    for(const btn of task.querySelectorAll('.opt')){
      btn.onclick = () => {
        if(activeTaylor !== t) return;
        if(btn.dataset.w === q.w) return closeTaylor(true);
        btn.disabled = true;
        said.textContent = '⭐ 再听一遍，换个选项试试。';
        speak(q.s || q.w);
      };
    }
    const hold = task.querySelector('#taylor-hold');
    let start = null, pointer = null;
    hold.onpointerdown = e => {
      if(e.button !== 0 || start !== null) return;
      hold.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      start = performance.now();
      hold.classList.add('holding');
      said.textContent = '读完后松开按钮。';
    };
    hold.onpointerup = e => {
      if(e.pointerId !== pointer || start === null || activeTaylor !== t) return;
      if(performance.now() - start >= 1500) return closeTaylor(true);
      said.textContent = '再来一次，等金色进度填满再松开。';
    };
    hold.onlostpointercapture = hold.onpointercancel = e => {
      if(e.pointerId !== pointer) return;
      start = pointer = null;
      hold.classList.remove('holding');
    };
    hold.oncontextmenu = e => e.preventDefault();
  }
  function manual(){
    if(activeTaylor !== t || ready) return;
    clearTimeout(t.timeout);
    said.textContent = '示范音频暂不可用，请先默读上面的示范。';
    demo.disabled = false;
    demo.textContent = '已看示范，开始自检';
    demo.onclick = () => {
      demo.textContent = '🔊 重听示范';
      demo.onclick = () => speak(q.s || q.w);
      unlock();
    };
  }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(q.s || q.w);
    u.lang = 'en-US'; u.rate = .85;
    if(voice) u.voice = voice;
    u.onend = unlock; u.onerror = manual;
    t.timeout = setTimeout(manual, 8000);
    speechSynthesis.speak(u);
  } catch { manual(); }
}
function closeTaylor(ok, stars = 2){
  const t = activeTaylor;
  if(!t) return;
  activeTaylor = null;
  clearTimeout(t.timeout);
  t.recognition?.abort();
  window.speechSynthesis?.cancel();
  t.veil.remove();
  const shop = t.mode === 'shop', B = S.B;
  if(S.screen !== t.mode || (shop ? S._shop !== t.owner : B !== t.owner || B.over)) return;
  if(ok && stars >= 2){
    learn(t.q.w);
    BOOK.right(t.q.w);
    S.quizStats.ok++;
    SFX.good();
    const rating = stars === 3 ? '⭐⭐⭐' : '⭐⭐';
    if(shop){
      t.owner.taylorDiscount = true;
      t.onShopReward?.();
      toast(`${rating} 全场 7 折！`);
    } else {
      const atk = stars === 3 ? BAL.taylorStar3Atk : BAL.taylorStar2Atk;
      const block = stars === 3 ? BAL.taylorStar3Block : BAL.taylorStar2Block;
      B.atkBonus += atk; B.block += block;
      const p = foeCenter();
      FX.burst(p.x, p.y, PURPLE_BURST, 26, 5);
      toast(`${rating} 护盾 +${block}，本场攻击 +${atk}`);
    }
  } else S.quizStats.bad++;
  render();
}
