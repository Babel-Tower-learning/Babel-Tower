/* =========================================================
   巴别塔 Babel Tower · 通用界面件：美术槽、HUD、toast、横幅、飘字
   ========================================================= */
/* ---------- 美术资源槽：同名 PNG 放进 assets/map/ 就自动替换 emoji 占位 ----------
   节点图：enemy / elite / chest / rest / shop / unknown / boss（256×256 透明底 PNG，boss 可到 320）
   可选：compass.png（罗盘 256×256）、pawn.png（玩家标记 128×128）                    */
const ART = {};
function hasArt(src){
  if(!(src in ART)){
    ART[src] = false;
    const im = new Image();
    im.onload = () => {
      ART[src] = true;
      if(S.screen === 'map'){
        const y = document.getElementById('papy-scroll')?.scrollTop || 0;
        renderMap(false);
        const sc = document.getElementById('papy-scroll');
        if(sc){ sc.scrollTop = y; updateFades(sc); }
      } else if(S.screen !== 'title') render();
    };
    im.src = src;
  }
  return ART[src];
}
const nodeInfo = t => NODE_ART[t] || (t === 'event' ? {label:'奇遇', emoji:'📜'} : t === 'shop' ? {label:'商店', emoji:'🏪'} : NODE_ART.unknown);
const nodeArt = t => hasArt(`assets/map/${t}.png`) ? `<img src="assets/map/${t}.png" alt="">` : nodeInfo(t).emoji;
/* ---------- 卡面统一在这里画 ----------
   默认不带任何 emoji，只有卡名和效果（简约）。两个例外：
   · 放了 assets/cards/<卡名>.png（256×256 透明底），所有地方都显示这张卡面图；
   · 选牌学习的题面卡用 emoji 当"提示图"（策划案 §6.4：卡面插图即提示图）。       */
const TYPE_ZH = { atk:'攻击', def:'防御', skl:'技能' };
const cardDesc = d => `${d.zh} · ${TYPE_ZH[d.type]}<br>${d.desc.replace(/\{v\}/g, d.v)}`;
function cardHtml(c, { hint = false, name, desc, attrs = '', cls = '' } = {}){
  const d = cardVals(c), src = `assets/cards/${d.en}.png`, img = hasArt(src);
  return `<div class="card ${d.type}${img ? ' with-art' : ''}${c.up ? ' upgraded' : ''}${cls ? ' ' + cls : ''}" ${attrs}>
    <div class="cost">${d.cost}</div>
    ${img ? `<div class="art"><img src="${src}" alt=""></div>` : hint ? `<div class="art hint">${d.emoji}</div>` : ''}
    <div class="cname">${name || cardName(c)}</div>
    <div class="cdesc">${desc || cardDesc(d)}</div>
  </div>`;
}
function toast(msg){
  document.querySelectorAll('.toast').forEach(t=>t.remove());
  const t = document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(()=>{ t.style.transition='opacity .4s'; t.style.opacity='0'; setTimeout(()=>t.remove(),450); },1700);
}
function learn(word){ S.learned.add(word); }
function showBanner(text, foe=false){
  document.querySelectorAll('.banner').forEach(b=>b.remove());
  const d = document.createElement('div');
  d.className = 'banner' + (foe ? ' foe' : '');
  d.innerHTML = `<div class="inner">${text}</div>`;
  document.body.appendChild(d);
  setTimeout(()=>d.remove(), 1050);
}
function hitFlash(){
  const el = document.getElementById('hit-flash');
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
/* ---------- HUD ---------- */
function potionUnavailable(p){
  const B = S.B;
  if(S.screen !== 'battle') return p.outOfBattle ? '' : '仅限战斗中使用';
  if(!B || B.ended || B.over) return '请在自己的回合使用';
  if(p.effect.type === 'refreshTaylor' && !B.taylorUsed) return '先使用一次塔之语';
  return '';
}
function potionSlot(i){
  const p = S.potions[i] && POTIONS[S.potions[i]];
  if(!p) return '<button class="chip potion-slot" disabled>🧪 空</button>';
  const reason = potionUnavailable(p);
  return `<button class="chip potion-slot" title="${p.desc} · ${reason || '点击使用'}"
    aria-disabled="${!!reason}" onclick="usePotion(${i})">${p.emoji} ${p.zh}</button>`;
}
function grantPotion(key){
  if(S.potions.length >= BAL.maxPotions) return '药水栏已满';
  S.potions.push(key);
  return `获得 ${POTIONS[key].emoji} ${POTIONS[key].zh}`;
}
function usePotion(i){
  const p = S.potions[i] && POTIONS[S.potions[i]], B = S.B;
  if(!p || document.querySelector('.overlay, .dark-veil')) return;
  const reason = potionUnavailable(p);
  if(reason) return toast(reason);
  const {type, v} = p.effect;
  S.potions.splice(i, 1);
  switch(type){
    case 'heal': S.hp = Math.min(S.maxHp, S.hp + v); SFX.heal(); break;
    case 'block': B.block += v; SFX.block(); break;
    case 'draw': for(let n=0; n<v; n++) drawCard(); SFX.card(); break;
    case 'dmg': dealEnemy(v); break;
    case 'str': B.str += v; SFX.buff(); break;
    case 'refreshTaylor': B.taylorUsed = false; B.taylorOk = true; SFX.buff(); break;
  }
  render();
  if(type !== 'dmg' || !B.over) toast(`${p.emoji} ${p.desc}`);
}
function hud(){
  return `<div class="hud">
    <div class="chip">❤️ ${S.hp}<span class="muted">/${S.maxHp}</span></div>
    <div class="chip">🪙 ${S.gold}</div>
    <div class="chip btn" onclick="showDeck()" title="查看牌组">🂠 ${S.deck.length}</div>
    ${S.relics.map(r=>`<div class="chip" title="${RELICS[r].en}: ${RELICS[r].desc}">${RELICS[r].emoji} ${RELICS[r].zh}</div>`).join('')}
    <div class="potion-bar">${Array.from({length:BAL.maxPotions}, (_,i) => potionSlot(i)).join('')}</div>
    <div class="spacer"></div>
    <div class="chip" title="本局答对过的词">📖 ${S.learned.size}</div>
    <div class="chip btn" onclick="showWordBook()" title="生词本：答错的词会自动收录，之后优先再考">📕 ${BOOK.active().length}</div>
    <div class="chip btn" onclick="toggleMute()" title="音效开关">${S.mute?'🔇':'🔊'}</div>
  </div>`;
}
function toggleMute(){ S.mute = !S.mute; render(); }

/* ---------- 有弹层时锁住页面滚动（配合 css 里的 html.locked） ---------- */
(function lockScrollWithOverlays(){
  const sync = () => document.documentElement.classList.toggle(
    'locked', !!document.querySelector('.overlay, .dark-veil'));
  new MutationObserver(sync).observe(document.body, { childList:true, subtree:true });
  sync();
})();
