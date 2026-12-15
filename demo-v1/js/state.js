/* =========================================================
   巴别塔 Babel Tower · 运行状态与生词本
   ========================================================= */
// 兼容尚未更新内容表的离线副本，不在逻辑层另造词条或道具。
const phonicsEntries = typeof PHONICS_L0A === 'undefined' ? [] : PHONICS_L0A;
const potionKeys = typeof POTION_POOL === 'undefined' ? [] : POTION_POOL;
/* 词条熟悉度独立于单局和生词本。禁用本地存储时仍可在当前页面学习。 */
const PROFILE = (() => {
  const KEY = 'babel.profile.v1';
  const initial = () => ({ stage:'L1', silentMode:false, fam:{} });
  let data = initial();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if(saved?.stage === 'L0a') data.stage = 'L0a';
    data.silentMode = saved?.silentMode === true;
    if(saved?.fam && typeof saved.fam === 'object' && !Array.isArray(saved.fam)) data.fam = saved.fam;
  } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  function getFam(w){
    const f = data.fam[w];
    return { s:[0,1,2,3].includes(f?.s) ? f.s : 0, miss:Number.isInteger(f?.miss) && f.miss > 0 ? f.miss : 0 };
  }
  return {
    getStage: () => data.stage,
    setStage(st){ if(st === 'L0a' || st === 'L1'){ data.stage = st; save(); } },
    isSilent: () => data.silentMode,
    setSilent(v){ data.silentMode = !!v; save(); },
    getFam,
    recordRight(w, usedHelp){
      const { s } = getFam(w);
      data.fam[w] = { s:usedHelp ? s : Math.min(3, s + 1), miss:0 };
      save();
    },
    recordWrong(w){
      const f = getFam(w);
      if(++f.miss >= 2) f.s = 0;
      data.fam[w] = f;
      save();
    },
    isMastered: w => getFam(w).s >= 3,
    reset(){ data = initial(); try { localStorage.removeItem(KEY); } catch {} },
  };
})();
/* ---------- 生词本（跨局保存）：答错的词自动收录，之后优先再考；连续答对 2 次算掌握 ---------- */
const BOOK = (() => {
  const KEY = 'babel.wordbook.v1';
  let data = { words:{}, mastered:{} };        // words: 待复习 {zh, streak, wrong, last}；mastered: 已掌握 {zh}
  try{ const raw = localStorage.getItem(KEY); if(raw) data = Object.assign(data, JSON.parse(raw)); }catch(e){}
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(data)); }catch(e){} };
  return {
    active: () => Object.keys(data.words),
    mastered: () => Object.keys(data.mastered),
    get: w => data.words[w] || data.mastered[w],
    save,
    reset(){ data = { words:{}, mastered:{} }; try { localStorage.removeItem(KEY); } catch {} },
    wrong(w){                                              // 答错或跳过：收录，进度清零
      delete data.mastered[w];
      const e = data.words[w] || { zh:wordZh(w), streak:0, wrong:0 };
      e.wrong++; e.streak = 0; e.last = Date.now(); data.words[w] = e; save();
    },
    right(w){                                              // 答对：连对 2 次移入“已掌握”
      const e = data.words[w]; if(!e) return null;
      e.streak++; e.last = Date.now();
      if(e.streak >= BAL.masterStreak){ data.mastered[w] = { zh:e.zh }; delete data.words[w]; save(); return 'mastered'; }
      save(); return 'progress';
    },
  };
})();
/* ---------- 游戏状态 ---------- */
const S = {
  screen:'title',
  maxHp:BAL.maxHp, hp:BAL.maxHp, gold:0,
  deck:[], relics:[], potions:[], shopRemovedCount:0,
  _shop:null, _event:null, _lastQuiz:null,
  current:null, visited:[], map:null,   // map：本局随机生成的路线图
  learned:new Set(),
  quizStats:{ok:0, bad:0},
  review:{seen:0, right:0, mastered:0},     // 本局的生词回归记录
  battlesWon:0,
  B:null,
  prologueSeen:false, prologueStep:0,
  mute:false,
};
let uid = 0;
const newCard = (key, up=false) => ({key, up, id:++uid});
const shuffle = a => {a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]];} return a;};
const pick = a => a[Math.random()*a.length|0];
const $app = document.getElementById('app');
