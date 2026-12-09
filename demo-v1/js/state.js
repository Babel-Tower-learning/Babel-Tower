/* =========================================================
   巴别塔 Babel Tower · 运行状态与生词本
   ========================================================= */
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
  deck:[], relics:[],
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
