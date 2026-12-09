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
    taylorOk: quizOk, taylorUsed:false,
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
    const d = cardVals(c);
    const playable = B.energy >= d.cost && !B.ended;
    const r = (i - (n-1)/2) * 3.4;
    const y = Math.abs(i - (n-1)/2) * 7;
    return `<div class="card ${d.type} ${playable?'playable':''} ${B.energy<d.cost?'too-expensive':''} ${c.up?'upgraded':''}"
        style="--r:${r}deg; --y:${y}px" onclick="playCard(${c.id})">
      <div class="cost">${d.cost}</div>
      <div class="art">${d.emoji}</div>
      <div class="cname">${cardName(c)}<span class="spk" onclick="event.stopPropagation(); speak('${d.en}')">🔊</span></div>
      <div class="cdesc">${d.zh} · ${d.type==='atk'?'攻击':d.type==='def'?'防御':'技能'}<br>${d.desc.replace(/\{v\}/g, d.v)}</div>
    </div>`;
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
      ${B.taylorOk && !B.taylorUsed && !B.ended ? `<button class="taylor-btn res-chip" onclick="openTaylor()">🗼 塔之语 · 跟读拿奖励</button>`:''}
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
  toast(`🎉 胜利！金币 +${g}`);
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
let __sr = null;
function openTaylor(){
  const B=S.B; if(!B || !B.taylorOk || B.taylorUsed) return;
  const last = S._lastQuiz;                                 // 上一题若是单词图卡（没有句子），跟读时换成该词的例句
  const q = B.taylorSentence || (last && (last.s ? last : { ...last, s: questionFor(last.w).s || last.w }))
    || pick(SENT_POOLS[B.tier==='elite'?'elite':B.tier==='boss'?'boss':'enemy']);
  B.taylorUsed=true;
  const veil = document.createElement('div'); veil.className='dark-veil'; veil.id='taylor';
  veil.innerHTML = `<div class="modal" style="max-width:560px">
    <div class="tw-line" id="tw2"></div>
    <h2>🗼 塔之语 · 轮到你朗读</h2>
    <div class="sentence-card">${q.s.replace(new RegExp(`\\b${q.w}\\b`,'i'), m=>`<span class="hl">${m}</span>`)}</div>
    <div class="hint-medal">${q.img}</div>
    <div style="display:flex; gap:22px; justify-content:center; align-items:center; margin-top:6px;">
      <div class="mic-wrap">
        <button class="ghost" onclick="speak('${q.s.replace(/'/g,"\\'")}')">🔊 听示范</button>
        <span class="lbl">塔先读，你再读</span>
      </div>
      <div class="mic-wrap">
        <button class="mic-btn" id="mic" onclick="doRead('${q.s.replace(/'/g,"\\'")}', '${q.w}')">🎤</button>
        <span class="lbl">轮到我读</span>
      </div>
    </div>
    <div class="quiz-said" id="taylor-said">读出高亮的词就可以拿奖励！</div>
    <hr class="divider">
    <button class="ghost" onclick="closeTaylor(false)">放弃（无惩罚）</button>
  </div>`;
  document.body.appendChild(veil);
  B.taylorSentence = q;
  const tw = document.getElementById('tw2');
  const msg = 'Let the tower hear your voice!';
  let i = 0;
  const timer = setInterval(()=>{
    tw.textContent = msg.slice(0, ++i);
    if(i >= msg.length){ clearInterval(timer); tw.style.color='var(--purple)'; }
  }, 40);
  setTimeout(()=>speak(q.s), 600);
}
function doRead(sentence, keyWord){
  const said = document.getElementById('taylor-said');
  const mic = document.getElementById('mic');
  if(!SR){
    said.textContent = '（当前浏览器不支持语音识别——朗读后点下方按钮即可拿奖励）';
    mic.disabled = true;
    if(!document.getElementById('taylor-fb')){
      const fb = document.createElement('button'); fb.id='taylor-fb'; fb.className='primary'; fb.textContent='✅ 我读完了';
      fb.onclick = ()=>closeTaylor(true);
      said.after(fb);
    }
    return;
  }
  try{
    __sr = new SR(); __sr.lang='en-US'; __sr.interimResults=false; __sr.maxAlternatives=3;
    mic.classList.add('listening'); said.textContent='🎙️ 正在听……请大声朗读！';
    let got=false;
    __sr.onresult = ev => {
      const texts = Array.from(ev.results[0]).map(r=>r.transcript.toLowerCase());
      got = texts.some(t=>t.includes(keyWord.toLowerCase()));
      said.textContent = '塔听到了：『'+texts[0]+'』';
    };
    __sr.onerror = () => { said.textContent = '没听清……（可以再试，或点下方完成按钮）'; };
    __sr.onend = () => {
      mic.classList.remove('listening'); mic.textContent='🎤';
      if(got){ closeTaylor(true); }
      else if(!document.getElementById('taylor-fb')){
        said.textContent += ' —— 再试一次，或点「我读完了」：';
        const fb = document.createElement('button'); fb.id='taylor-fb'; fb.className='primary'; fb.textContent='✅ 我读完了';
        fb.onclick = ()=>closeTaylor(true);
        said.after(fb);
      }
    };
    __sr.start();
  }catch(e){ said.textContent='语音识别不可用：点击下方按钮完成朗读。'; }
}
function closeTaylor(ok){
  document.getElementById('taylor')?.remove();
  const B=S.B; if(!B) return;
  if(ok){
    B.atkBonus += BAL.taylorAtkBonus; B.block += BAL.taylorBlock;
    const w = B.taylorSentence?.w; if(w){ learn(w); BOOK.right(w); }
    S.quizStats.ok++;
    SFX.good();
    const p = foeCenter();
    FX.burst(p.x, p.y, PURPLE_BURST, 26, 5);
    toast(`🗼 塔听到了你的声音！护盾 +${BAL.taylorBlock}，本场攻击 +${BAL.taylorAtkBonus}`);
  }else{ S.quizStats.bad++; }
  render();
}
