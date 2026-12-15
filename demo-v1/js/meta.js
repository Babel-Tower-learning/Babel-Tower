/* =========================================================
   巴别塔 Babel Tower · 机制三：选牌学习 + 宝箱 / 休息 / 升级 / 牌组
   ========================================================= */
/* ---------- 机制三：选牌学习 ---------- */
function openCardReward(){
  const keys = shuffle(CARD_POOL).slice(0, 3);
  const due = CARD_POOL.filter(k => BOOK.active().includes(k.toLowerCase()));
  if(due.length && Math.random() < BAL.cardReviewWeight && !keys.some(k => due.includes(k))) keys[Math.random() * 3 | 0] = pick(due);   // 生词对应的卡优先出现，顺手复习
  const ov = document.createElement('div'); ov.className='overlay'; ov.id='reward';
  ov.innerHTML = `<div class="modal spotlight">
    <div class="tw-line" id="tw3"></div>
    <h2>战利品 · 选择一张卡</h2>
    <p class="muted" style="font-size:13px">认出卡名里的单词即可带走，已掌握的词可直接领取</p>
    <div class="row-center" id="reward-cards">
      ${keys.map(k => cardHtml(newCard(k), { attrs: `style="--r:0deg; --y:0px" onclick="pickReward('${k}')"` })).join('')}
    </div>
    <button class="ghost" style="margin-top:10px" onclick="skipReward()">放弃本次奖励</button>
  </div>`;
  document.body.appendChild(ov);
  const tw = document.getElementById('tw3');
  const msg = 'Learn from your experiences......';
  let i = 0;
  const timer = setInterval(()=>{
    tw.textContent = msg.slice(0, ++i);
    if(i >= msg.length){ clearInterval(timer); tw.style.color='var(--gold)'; }
  }, 38);
}
function skipReward(){ document.getElementById('reward')?.remove(); backToMap(); }
function pickReward(key){
  if(document.getElementById('cardquiz')) return;
  const d = CARDS[key], w = key.toLowerCase(), stage = PROFILE.getFam(w).s;
  // 注意：弹层本身只能带 overlay 类。spotlight 会改变定位方式，只能加在里面的 modal 上
  const ov = document.createElement('div'); ov.className='overlay'; ov.id='cardquiz';
  ov.innerHTML = `<div class="modal card-zoom spotlight">
    <h2>认出它，带走它</h2>
    ${cardHtml(newCard(key), {
      hint: true,                                                     // 题面卡保留 emoji 当提示图
      name: d.en.replace(new RegExp(key, 'i'), m => `<span class="hl">${m}</span>`),
      desc: `？？？ · ${TYPE_ZH[d.type]}<br>${d.desc.replace(/\{v\}/g, d.v)}`,   // 遮住中文招式名，别让玩家看中文猜答案
      attrs: 'style="margin:44px auto 40px"',                         // 卡会放大 1.22 倍，上边距留够，别让费用宝石盖住标题
    })}
    <div id="q-body"></div>
    <button class="ghost" id="q-giveup">放弃本次奖励</button>
  </div>`;
  document.body.appendChild(ov);
  const body = ov.querySelector('#q-body'), giveUp = ov.querySelector('#q-giveup');
  function takeCard(){
    if(!ov.isConnected) return;
    ov.remove();
    document.getElementById('reward')?.remove();
    S.deck.push(newCard(key)); learn(w);
    toast(`新卡入手：${d.en} · ${d.zh}`);
    backToMap();
  }
  if(PROFILE.isMastered(w)){
    body.innerHTML = '<p class="quiz-said">✨ 该词已掌握 ✓</p><button class="ghost listen">🔊 听发音</button><button class="primary" id="take-card">收入牌组</button>';
    body.querySelector('.listen').onclick = () => speak(w);
    body.querySelector('#take-card').onclick = takeCard;
  } else {
    let fog = null;
    if(stage === 1 || stage === 2){
      fog = document.createElement('span');
      fog.className = 'fog-mask';
      fog.textContent = '？';
      ov.querySelector('.art').appendChild(fog);
    }
    mountQuestion(body, { w, s:null, img:d.emoji }, {
      title:'', prompt:`卡名 <b>${d.en}</b> 里的单词，是什么意思？`,
      hint:false, showWord:false, fog,
      onRight: () => { giveUp.disabled = true; setTimeout(takeCard, 650); },
    });
  }
  giveUp.onclick = () => {
    if(!PROFILE.isMastered(w)) BOOK.wrong(w);
    document.getElementById('reward')?.remove(); ov.remove();
    toast('已放弃本次奖励');
    backToMap();
  };
}
function backToMap(){ S.screen='map'; render(); }
/* ---------- 宝箱 ---------- */
function availableRelics(){ return Object.keys(RELICS).filter(r=>!S.relics.includes(r)); }
function grantRandomRelic(){                       // 从还没拿到的遗物里随机给一个，没有则返回 null
  const avail = availableRelics();
  if(!avail.length) return null;
  const r = pick(avail); S.relics.push(r); return r;
}
function openChest(quizOk){
  S.screen='chest'; S._chestQuizOk=quizOk;
  S._chestRelic = pick(availableRelics()) || null;    // 进宝箱时就定下这次给哪个，重渲染不会变
  render();
}
function renderChest(){
  const relic = S._chestRelic;
  const gold = S._chestQuizOk ? BAL.chestGoldBonus : BAL.chestGold;
  $app.innerHTML = `${hud()}
  <div class="panel" style="text-align:center; position:relative; overflow:hidden; padding-top:36px;">
    ${relic ? '<div class="rays"></div>' : ''}
    <div class="chest-art">🎁</div>
    <h2 style="margin-top:10px">宝箱开启了！</h2>
    ${S._chestQuizOk?'<p class="quiz-said">🗼 识句答对，宝箱加倍！</p>':''}
    ${relic ? `<p style="font-size:16px; margin:12px 0 4px">获得遗物：<b style="color:var(--gold-hi)">${RELICS[relic].emoji} ${RELICS[relic].en} · ${RELICS[relic].zh}</b><br>
      <span class="muted" style="font-size:13px">${RELICS[relic].desc}</span></p>` : ''}
    <p style="font-size:16px">金币 🪙 <b style="color:var(--gold-hi)">+${gold}</b></p>
    <button class="primary" onclick="takeChest()">收下 →</button>
  </div>`;
}
function takeChest(){
  if(S._chestRelic){ S.relics.push(S._chestRelic); S._chestRelic = null; }
  S.gold += S._chestQuizOk ? BAL.chestGoldBonus : BAL.chestGold;   // 答对的次数在识句结束时已经记过，这里不再记
  SFX.coin();
  backToMap();
}
/* ---------- 休息 ---------- */
function restHealAmount(){ return BAL.restHeal + (S.relics.includes('Honey')?BAL.honeyHeal:0) + (S._restQuizOk?BAL.restQuizBonus:0); }
function renderRest(){
  const bonus = S._restQuizOk;
  const heal = restHealAmount();
  $app.innerHTML = `${hud()}
  <div class="panel" style="text-align:center; padding-top:30px;">
    <div class="campfire">🔥</div>
    <h2 style="margin-top:8px">休息处</h2>
    ${bonus?'<p class="quiz-said">🗼 识句答对：本次休息效果增强！</p>':'<p class="muted">塔的火光让你暂时安全</p>'}
    <div class="row-center" style="margin-top:14px;">
      <button class="primary" onclick="doRest('heal')">🛌 休息（回复 ${heal} 点生命）</button>
      <button class="primary" onclick="doRest('upgrade')">⬆️ 锻炼卡牌（升级 1 张${bonus?'，额外再升 1 张':''}）</button>
    </div>
  </div>`;
}
function doRest(mode){
  if(mode==='heal'){
    const h = restHealAmount();
    S.hp = Math.min(S.maxHp, S.hp+h);
    SFX.heal();
    toast(`😴 回复了 ${h} 点生命`);
    backToMap();
  }else{
    showUpgradePicker(S._restQuizOk?2:1);
  }
}
function showUpgradePicker(n){
  const ups = S.deck.filter(c=>!c.up);
  const ov = document.createElement('div'); ov.className='overlay'; ov.id='upicker';
  ov.innerHTML = `<div class="modal">
    <h2>选择${n>1?' '+n+' 张':'一张'}卡牌升级</h2>
    ${ups.length ? `<div class="deck-list">${ups.map(c => {
      const d = cardVals(c);
      return cardHtml(c, {
        attrs: `onclick="upgradeCard(${c.id},${n})"`,
        desc: `${d.zh}<br>${d.desc.replace(/\{v\}/g,d.v)}<br><b style="color:#8a6a24">升级 → ${d.up}</b>`,
      });
    }).join('')}</div>`
    : '<p class="muted">没有可升级的卡牌了</p>'}
    <button style="margin-top:12px" onclick="document.getElementById('upicker').remove(); backToMap()">完成</button>
  </div>`;
  document.body.appendChild(ov);
}
function upgradeCard(id, n){
  const c = S.deck.find(x=>x.id===id); if(!c||c.up) return;
  c.up=true; SFX.good();
  toast(`⬆️ ${cardName(c)} 升级了！`);
  document.getElementById('upicker')?.remove();
  if(n>1 && S.deck.some(x=>!x.up)) showUpgradePicker(n-1);
  else backToMap();
}
/* ---------- 牌组查看 ---------- */
function showDeck(){
  const old = document.getElementById('deckview'); if(old) return;
  const ov = document.createElement('div'); ov.className='overlay'; ov.id='deckview';
  ov.innerHTML = `<div class="modal">
    <h2>我的牌组（${S.deck.length} 张）</h2>
    <p class="muted" style="font-size:12px; margin:0">点击卡牌可以听发音</p>
    <div class="deck-list">${S.deck.slice().sort((a,b)=>a.key.localeCompare(b.key)).map(c =>
      cardHtml(c, { attrs: `onclick="speak('${cardVals(c).en}')" title="点击听发音"` })).join('')}</div>
    <button style="margin-top:12px" onclick="document.getElementById('deckview').remove()">关闭</button>
  </div>`;
  document.body.appendChild(ov);
}
