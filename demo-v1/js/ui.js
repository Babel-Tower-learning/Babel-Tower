/* =========================================================
   巴别塔 Babel Tower · 通用界面件：美术槽、HUD、toast、横幅、飘字
   ========================================================= */
/* ---------- 美术资源槽：同名 PNG 放进 assets/map/ 就自动替换 emoji 占位 ----------
   节点图：enemy / elite / chest / rest / unknown / boss（256×256 透明底 PNG，boss 可到 320）
   可选：compass.png（罗盘 256×256）、pawn.png（玩家标记 128×128）                    */
const ART = {};
function hasArt(src){
  if(!(src in ART)){
    ART[src] = false;
    const im = new Image();
    im.onload = () => { ART[src] = true; if(S.screen !== 'title') render(); };
    im.src = src;
  }
  return ART[src];
}
const nodeArt = t => hasArt(`assets/map/${t}.png`) ? `<img src="assets/map/${t}.png" alt="">` : NODE_ART[t].emoji;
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
function hud(){
  return `<div class="hud">
    <div class="chip">❤️ ${S.hp}<span class="muted">/${S.maxHp}</span></div>
    <div class="chip">🪙 ${S.gold}</div>
    <div class="chip btn" onclick="showDeck()" title="查看牌组">🂠 ${S.deck.length}</div>
    ${S.relics.map(r=>`<div class="chip" title="${RELICS[r].en}: ${RELICS[r].desc}">${RELICS[r].emoji} ${RELICS[r].zh}</div>`).join('')}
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
