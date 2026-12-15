/* 识句、复习与选牌共用同一套选项和熟悉度记录。 */
function quizOptions(q){
  const pool = q.letter ? phonicsEntries.map(p => p.w) : Object.keys(WORDS);
  const meanings = new Set([wordZh(q.w)]), opts = [q.w];
  for(const w of shuffle(pool)){
    if(meanings.has(wordZh(w))) continue;
    meanings.add(wordZh(w));
    opts.push(w);
    if(opts.length === 3) break;
  }
  return shuffle(opts).map(w => `<button class="opt" data-w="${w}">${wordZh(w)}</button>`).join('');
}
function quizText(q){
  const badge = q.letter ? `<div class="letter-badge">${q.letter} · ${q.w}</div>` : '';
  const line = (q.s || q.w).replace(new RegExp(`\\b${q.w}\\b`, 'i'), x => `<span class="hl">${x}</span>`);
  return `<div class="sentence-card${q.s ? '' : ' wordcard'}">${badge}${line}</div>`;
}
function mountQuestion(el, q, { title = '🗼 塔的低语 · 识句', prompt, hint = true, showWord = true,
  fog = null, deferred = false, onRight, onWrong } = {}){
  const w = q.w, read = q.s || w, stage = PROFILE.getFam(w).s;
  el.innerHTML = `
    ${title ? `<h2 id="q-head">${title}</h2>` : ''}
    ${showWord ? quizText(q) : ''}
    <div class="quiz-help">
      <button class="ghost listen">🔊 ${stage >= 2 ? '听发音' : '再听一遍'}</button>
      ${stage && (hint || fog) ? `<button class="ghost show-hint">${fog ? '🌫️ 拨开迷雾看提示' : '💡 看提示图'}</button>` : ''}
    </div>
    ${hint ? `<div class="hint-medal" ${stage ? 'hidden' : ''}>${q.img}</div>` : ''}
    <div class="q-title">${prompt || (q.s ? '高亮的词是什么意思？' : '这个单词是什么意思？')}</div>
    <div class="opts">${quizOptions(q)}</div>
    <div class="quiz-said" id="quiz-said" aria-live="polite"></div>`;
  let solved = false, usedHelp = false;
  const said = el.querySelector('#quiz-said'), help = el.querySelector('.show-hint');
  function showHint(){
    fog?.remove();
    if(help) help.hidden = true;
    if(hint) el.querySelector('.hint-medal').hidden = false;
  }
  if(help) help.onclick = () => { usedHelp = true; showHint(); };
  el.querySelector('.listen').onclick = () => {
    if(stage >= 2) usedHelp = true;
    speak(read);
  };
  el.querySelectorAll('.opt').forEach(btn => {
    btn.onclick = () => {
      if(solved || btn.disabled) return;
      if(btn.dataset.w === w){
        solved = true;
        showHint();
        btn.classList.add('right');
        const r = btn.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height / 2, GOLD_BURST, 30, 6);
        SFX.good();
        speak(w);
        PROFILE.recordRight(w, usedHelp);
        const res = BOOK.right(w);
        if(res === 'mastered') S.review.mastered++;
        const next = PROFILE.getFam(w).s;
        const progress = next > stage ? ` · 升至 S${next}${next === 3 ? ' 已掌握' : ''}` : '';
        said.textContent = `${w} = ${wordZh(w)} ✓${progress}` + (res === 'mastered' ? ' · 生词复习完成' : '');
        onRight?.();
      } else {
        usedHelp = true;
        btn.disabled = true;
        btn.classList.add('dead');
        SFX.bad();
        PROFILE.recordWrong(w);
        BOOK.wrong(w);
        if(PROFILE.getFam(w).miss >= 2){
          showHint();
          said.textContent = '看看提示图，再听一次吧！';
          speak(read);
        } else {
          said.textContent = '再想想，这个词已记入生词本。';
        }
        onWrong?.();
      }
    };
  });
  const autoRead = () => { if(stage < 2) speak(read); };
  if(!deferred) autoRead();
  return autoRead;
}
const ALL_SENTS = [].concat(...Object.values(SENT_POOLS));
function questionFor(w, poolName){
  const phonics = phonicsEntries.find(p => p.w === w);
  if(phonics && (PROFILE.getStage() === 'L0a' || !WORDS[w])) return { ...phonics, s:phonics.sample };
  const qs = (SENT_POOLS[poolName] || ALL_SENTS).filter(x => x.w === w);
  return qs.length ? { ...pick(qs) } : { w, s:null, img:wordEmoji(w) };
}
function pickQuestion(poolName){
  const phonics = PROFILE.getStage() === 'L0a' && phonicsEntries.length > 0;
  const pool = phonics ? phonicsEntries : SENT_POOLS[poolName];
  const available = w => phonics ? pool.some(p => p.w === w) : !!WORDS[w];
  const act = BOOK.active().filter(available), r = Math.random();
  if(act.length && r < BAL.reviewWeight){
    const w = act.reduce((a,b) => (BOOK.get(a).last || 0) <= (BOOK.get(b).last || 0) ? a : b);
    return { ...questionFor(w, poolName), review:true };
  }
  const done = BOOK.mastered().filter(available);
  if(!act.length && done.length && r < BAL.masteredReviewChance) return { ...questionFor(pick(done), poolName), review:true };
  const fresh = pool.filter(q => !PROFILE.isMastered(q.w));
  const q = pick(fresh.length && r >= BAL.masteredReviewChance ? fresh : pool);
  return phonics ? { ...q, s:q.sample } : { ...q };
}
/* ---------- 机制一：识句 ---------- */
function startWordQuiz(poolName, onDone, onSkip){
  const q = pickQuestion(poolName);
  S._lastQuiz = q;
  if(q.review) S.review.seen++;
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="modal">
    <div class="tw-line" id="tw"></div>
    <div id="q-body" class="pre-reveal"></div>
    <button class="ghost pre-reveal" id="q-skip">跳过（无惩罚，直接继续）</button>
  </div>`;
  document.body.appendChild(ov);
  const m = ov.firstElementChild;
  const skip = m.querySelector('#q-skip');
  const autoRead = mountQuestion(m.querySelector('#q-body'), q, {
    title: q.review ? '📖 塔的低语 · 复习生词' : '🗼 塔的低语 · 识句',
    deferred:true,
    onRight: () => { skip.disabled = true; setTimeout(() => finish(true), 650); },
  });
  // 打字机 → 揭示（带兜底：标签在后台/计时器被节流时也必然揭示）
  const tw = m.querySelector('#tw');
  const msg = 'The tower shows unfamiliar words......';
  let i = 0, revealed = false, finished = false;
  const reveal = () => {
    if(revealed) return; revealed = true;
    clearInterval(timer);
    clearTimeout(deadline);
    tw.textContent = msg;
    tw.style.color = 'var(--gold)';
    m.querySelectorAll('.pre-reveal').forEach(el => { el.classList.remove('pre-reveal'); el.classList.add('reveal'); });
    autoRead();
  };
  const timer = setInterval(() => { tw.textContent = msg.slice(0, ++i); if(i >= msg.length) reveal(); }, 18);
  const deadline = setTimeout(reveal, 800);
  ov.addEventListener('click', e => {
    if(revealed) return;
    e.stopPropagation();
    reveal();
  }, true);
  function finish(ok, skipped){
    if(finished) return;
    finished = true;
    clearInterval(timer);
    clearTimeout(deadline);
    ov.remove();
    if(ok){ S.quizStats.ok++; learn(q.w); if(q.review) S.review.right++; }
    else S.quizStats.bad++;
    if(skipped && onSkip) return onSkip();
    onDone && onDone(ok);
  }
  skip.onclick = () => { BOOK.wrong(q.w); finish(false, true); };
}
