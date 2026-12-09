/* =========================================================
   巴别塔 Babel Tower · 机制一：识句 / 生词复习出题
   ========================================================= */
/* ---------- 出题：句子（或单词图卡）+ 提示图 + 三个中文选项 ----------
   答错的选项会消失。答错立刻记入生词本，答对算一次复习（连对 2 次掌握）。 */
function mountQuestion(el, q, { title = '🗼 塔的低语 · 识句', prompt, hint = true, showWord = true, onRight, onWrong } = {}){
  const w = q.w, read = q.s || w;
  const opts = shuffle([w, ...shuffle(Object.keys(WORDS).filter(x => x !== w)).slice(0, 2)]);
  el.innerHTML = `
    ${title ? `<h2 id="q-head">${title}</h2>` : ''}
    ${q.s ? `<div class="sentence-card">…${q.s.replace(new RegExp(`\\b${w}\\b`, 'i'), x => `<span class="hl">${x}</span>`)}…</div>`
          : showWord ? `<div class="sentence-card wordcard"><span class="hl">${w}</span></div>` : ''}
    <div><button class="ghost" onclick="speak('${read.replace(/'/g, "\\'")}')">🔊 再听一遍</button></div>
    ${hint ? `<div class="hint-medal">${q.img}</div>` : ''}
    <div class="q-title">${prompt || (q.s ? '高亮的词是什么意思？' : '这个单词是什么意思？')}</div>
    <div class="opts">${opts.map(x => `<button class="opt" data-w="${x}">${wordZh(x)}</button>`).join('')}</div>
    <div class="quiz-said" id="quiz-said"></div>`;
  let solved = false;
  const said = el.querySelector('#quiz-said');
  el.querySelectorAll('.opt').forEach(btn => {
    btn.onclick = () => {
      if(solved) return;
      if(btn.dataset.w === w){
        solved = true;
        btn.classList.add('right');
        const r = btn.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height / 2, GOLD_BURST, 30, 6);
        SFX.good();
        speak(w);
        const res = BOOK.right(w);
        if(res === 'mastered') S.review.mastered++;
        said.textContent = `${w} = ${wordZh(w)} ✓` + (res === 'mastered' ? '　生词掌握了！' : res === 'progress' ? '　再答对 1 次就掌握了' : '');
        onRight && onRight();
      }else{
        btn.classList.add('dead');
        SFX.bad();
        BOOK.wrong(w);
        said.textContent = '再想想。这个词已记入生词本，之后还会再考。';
        speak('try again');
        onWrong && onWrong();
      }
    };
  });
}
const ALL_SENTS = [].concat(...Object.values(SENT_POOLS));
/* 给某个词配一道题：有句子用句子，没有就用单词图卡 */
function questionFor(w){
  const qs = ALL_SENTS.filter(x => x.w === w);
  return qs.length ? { ...pick(qs) } : { w, s:null, img:wordEmoji(w) };
}
/* 抽题：有一半多的概率先考生词本里最久没考的词（回归训练）；没有生词时偶尔温故已掌握的词 */
function pickQuestion(poolName){
  const act = BOOK.active(), r = Math.random();
  if(act.length && r < BAL.reviewWeight){
    const w = act.reduce((a, b) => (BOOK.get(a).last || 0) <= (BOOK.get(b).last || 0) ? a : b);
    return { ...questionFor(w), review:true };
  }
  const done = BOOK.mastered();
  if(!act.length && done.length && r < BAL.masteredReviewChance) return { ...questionFor(pick(done)), review:true };
  return pick(SENT_POOLS[poolName]);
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
  mountQuestion(m.querySelector('#q-body'), q, {
    title: q.review ? '📖 塔的低语 · 复习生词' : '🗼 塔的低语 · 识句',
    onRight: () => setTimeout(() => finish(true), 1100),
  });
  // 打字机 → 揭示（带兜底：标签在后台/计时器被节流时也必然揭示）
  const tw = m.querySelector('#tw');
  const msg = 'The tower shows unfamiliar words......';
  let i = 0, revealed = false;
  const reveal = () => {
    if(revealed) return; revealed = true;
    tw.style.color = 'var(--gold)';
    m.querySelectorAll('.pre-reveal').forEach(el => { el.classList.remove('pre-reveal'); el.classList.add('reveal'); });
    speak(q.s || q.w);
  };
  const timer = setInterval(() => { tw.textContent = msg.slice(0, ++i); if(i >= msg.length){ clearInterval(timer); reveal(); } }, 38);
  setTimeout(reveal, 1600);
  function finish(ok, skipped){
    clearInterval(timer);
    ov.remove();
    if(ok){ S.quizStats.ok++; learn(q.w); if(q.review) S.review.right++; }
    else S.quizStats.bad++;
    if(skipped && onSkip) return onSkip();
    onDone && onDone(ok);
  }
  m.querySelector('#q-skip').onclick = () => { BOOK.wrong(q.w); finish(false, true); };
}
