/* =========================================================
   巴别塔 Babel Tower · 路线图生成与地图界面
   ========================================================= */
/* ---------- 路线图生成（同杀戮尖塔：多条随机游走的路径叠成一张分岔路线图） ---------- */
const MAP_W = 7, MAP_H = 11, MAP_PATHS = 6;        // 7 列 × 11 层 + 塔顶 Boss，6 条路径
/* 各层节点类型权重（自下而上）；第 4 层必为宝箱，第 7、10 层必为休息 */
const ROW_TYPES = [
  {enemy:1}, {enemy:.75, unknown:.1, shop:.15}, {enemy:.6, unknown:.4},
  {chest:1},
  {enemy:.3, unknown:.2, elite:.3, shop:.2}, {enemy:.4, unknown:.3, elite:.3},
  {rest:1},
  {enemy:.3, unknown:.3, elite:.2, shop:.2}, {enemy:.3, unknown:.25, elite:.25, shop:.2},
  {rest:1},
  {enemy:.6, unknown:.4},
];
const hash = s => { let h = 7; for(const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
function weightedNode(weights){
  let x = Math.random();
  for(const [type, weight] of Object.entries(weights)) if((x -= weight) < 0) return type;
  return Object.keys(weights).at(-1);
}
function generateMap(){
  const edges = {}, used = new Set(), starts = new Set();
  const key = (c, r) => c + ',' + r;
  for(let p = 0; p < MAP_PATHS; p++){
    let c = Math.floor(Math.random() * MAP_W);
    while(starts.has(c)) c = (c + 1) % MAP_W;                // 各路径起点错开：开局就有多个岔路
    starts.add(c); used.add(key(c, 0));
    for(let r = 1; r < MAP_H; r++){
      const opts = [-1, 0, 1].map(d => c + d).filter(x => x >= 0 && x < MAP_W)
        .filter(x => x === c || !((edges[key(x, r - 1)] || []).includes(key(c, r))));   // 不与已有的路交叉
      const moves = opts.filter(x => x !== c);
      const next = moves.length && Math.random() < .7 ? pick(moves) : (opts.includes(c) ? c : pick(moves));
      (edges[key(c, r - 1)] = edges[key(c, r - 1)] || []).push(key(next, r));
      used.add(key(next, r)); c = next;
    }
  }
  const nodes = [], byId = {};
  used.forEach(k => {
    const [c, r] = k.split(',').map(Number);
    const type = weightedNode(ROW_TYPES[r]);
    byId[k] = { id:k, c, r, x:(c + .5) / MAP_W * 100, type, resolved:null };
    nodes.push(byId[k]);
  });
  if(!nodes.some(n => n.type === 'shop')) pick(nodes.filter(n => ROW_TYPES[n.r].shop)).type = 'shop';
  nodes.forEach(nd => { if(nd.r === MAP_H - 1) (edges[nd.id] = edges[nd.id] || []).push('B'); });   // 顶层全部通向 Boss
  byId.B = { id:'B', c:(MAP_W - 1) / 2, r:MAP_H, x:50, type:'boss', resolved:null };
  nodes.push(byId.B);
  return { nodes, byId, edges, first: nodes.filter(nd => nd.r === 0).map(nd => nd.id).sort() };
}
/* ---------- 地图：莎草纸藏宝图 ---------- */
const reachableIds = () => [...new Set(S.current ? (S.map.edges[S.current] || []) : S.map.first)];
function renderMap(unroll){
  const M = S.map, reach = reachableIds();
  const cur = S.current ? M.byId[S.current] : null;
  $app.innerHTML = `${hud()}
    <div class="papyrus${unroll ? ' unroll' : ''}">
      <div class="compass">${hasArt('assets/map/compass.png') ? '<img src="assets/map/compass.png" alt="">' : '🧭'}</div>
      <div class="papy-head">
        <div class="papy-title">巴别塔 · 第一层</div>
        <div class="papy-sub">${cur ? '顺着朱砂红线一路向上 · 点亮蓝墨水的节点可以前进' : '莎草纸上画着许多条岔路 —— 选一个发光的节点，出发！'}</div>
      </div>
      <div class="papy-view">
        <div class="papy-scroll" id="papy-scroll" onscroll="updateFades(this)">
          <div class="papy-map" id="papy-map"></div>
        </div>
        <i class="fade-top" id="fade-top"></i><i class="fade-bot" id="fade-bot"></i>
      </div>
      <div class="papy-legend">${Object.keys(NODE_ART).map(t => `<span><i>${nodeArt(t)}</i>${NODE_ART[t].label}</span>`).join('')}</div>
    </div>`;
  const sc = document.getElementById('papy-scroll'), mapEl = document.getElementById('papy-map');
  const narrow = $app.clientWidth < 560, pad = narrow ? 18 : 26;
  const availH = sc.clientHeight || 600;
  const fitRowH = Math.floor((availH - pad * 2) / (MAP_H + 1));
  const rowH = narrow ? Math.max(54, fitRowH) : Math.max(54, Math.min(92, fitRowH));
  const yOf = nd => pad + (MAP_H - nd.r + .5) * rowH;          // 第 0 层在最底部，越往上层数越大
  mapEl.style.height = `${(MAP_H + 1) * rowH + pad * 2}px`;
  mapEl.innerHTML = `
    <svg class="xboss" style="left:${M.byId.B.x}%;top:${yOf(M.byId.B)}px" viewBox="0 0 60 60" aria-hidden="true"><path d="M10 11l40 38M50 11L10 49" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>
    <svg class="routes" id="routes"></svg>
    ${M.nodes.map(nd => {
      const t = nd.resolved || nd.type, open = reach.includes(nd.id);
      const done = S.visited.includes(nd.id) && nd.id !== S.current;
      return `<div class="mnode t-${t}${open ? ' open' : ''}${done ? ' done' : ''}${nd.id === S.current ? ' here' : ''}"
        style="left:${nd.x.toFixed(2)}%;top:${yOf(nd)}px" title="${nodeInfo(t).label}"
        ${open ? `onclick="enterNode('${nd.id}')"` : ''}>${nodeArt(t)}</div>`;
    }).join('')}
    ${cur ? `<div class="pawn" style="left:${cur.x.toFixed(2)}%;top:${yOf(cur)}px">${hasArt('assets/map/pawn.png') ? '<img src="assets/map/pawn.png" alt="">' : '🧑‍🔬'}</div>` : ''}`;
  drawRoutes(rowH, pad);
  if(unroll){                                               // 刚打开地图：滚到玩家所在的那一层
    sc.scrollTop = yOf(cur || {r:0}) - sc.clientHeight * .62;
  }
  updateFades(sc);
}
function updateFades(sc){                                    // 没滚到头就显示渐隐提示
  const top = document.getElementById('fade-top'), bot = document.getElementById('fade-bot');
  if(!sc || !top || !bot) return;
  const max = sc.scrollHeight - sc.clientHeight;
  top.style.opacity = sc.scrollTop > 4 ? 1 : 0;
  bot.style.opacity = max - sc.scrollTop > 4 ? 1 : 0;
}
/* 墨迹路线：褐色墨点 = 没走过的路，朱砂红 = 走过的路，流动的蓝墨水 = 现在可以走 */
function drawRoutes(rowH, pad){
  const box = document.getElementById('papy-map'), svg = document.getElementById('routes');
  if(!box || !svg) return;
  const M = S.map, w = box.clientWidth, h = box.clientHeight;
  const px = nd => [nd.x / 100 * w, pad + (MAP_H - nd.r + .5) * rowH];
  const trav = new Set();
  for(let i = 1; i < S.visited.length; i++) trav.add(S.visited[i - 1] + '>' + S.visited[i]);
  // 修：还没出发时没有当前位置，六个起点的岔路都算"可走"
  const openEdge = new Set();
  for(const from of (S.current ? [S.current] : S.map.first))
    for(const to of (M.edges[from] || [])) openEdge.add(from + '>' + to);
  const out = {faint:'', done:'', open:''};
  for(const a in M.edges) for(const b of new Set(M.edges[a])){
    const [ax, ay] = px(M.byId[a]), [bx, by] = px(M.byId[b]);
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const bow = (hash(a + b) % 1000 / 1000 - .5) * len * .32;     // 每条路固定一个弯度，像手画的
    const nx = -dy / len * bow, ny = dx / len * bow;
    const c1x = ax + dx * .32 + nx, c1y = ay + dy * .32 + ny, c2x = ax + dx * .68 + nx, c2y = ay + dy * .68 + ny;
    const l1 = Math.hypot(c1x - ax, c1y - ay) || 1, l2 = Math.hypot(c2x - bx, c2y - by) || 1;
    const narrow = $app.clientWidth < 560;
    const rNorm = narrow ? 19 : 23, rBoss = narrow ? 27 : 34;
    const t1 = (a === 'B' ? rBoss : rNorm) + 5, t2 = (b === 'B' ? rBoss : rNorm) + 5;      // 墨线从节点圆外开始
    const sx = ax + (c1x - ax) / l1 * t1, sy = ay + (c1y - ay) / l1 * t1;
    const ex = bx + (c2x - bx) / l2 * t2, ey = by + (c2y - by) / l2 * t2;
    const d = `M${sx.toFixed(1)} ${sy.toFixed(1)}C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if(trav.has(a + '>' + b)) out.done += `<path d="${d}"/>`;
    else if(openEdge.has(a + '>' + b)) out.open += `<path d="${d}"/>`;
    else out.faint += `<path d="${d}"/>`;
  }
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<g class="r-faint">${out.faint}</g><g class="r-done">${out.done}</g><g class="r-open">${out.open}</g>`;
}
addEventListener('resize', () => {                            // 尺寸变化（如手机地址栏收起）时保持玩家正在看的位置
  if(S.screen !== 'map') return;
  const y = document.getElementById('papy-scroll')?.scrollTop || 0;
  renderMap(false);
  const sc = document.getElementById('papy-scroll');
  sc.scrollTop = y; updateFades(sc);
});
function enterNode(id){
  const node = S.map.byId[id];
  if(!node || !reachableIds().includes(id)) return;
  S.current = id; S.visited.push(id);
  let type = node.type;
  if(type === 'unknown'){                                    // ❓ 未知：进去才知道是什么
    type = weightedNode(BAL.unknownWeights);
    if(type === 'event' && (typeof EVENTS === 'undefined' || !EVENTS.length)) type = 'enemy';
    node.resolved = type;
    toast(`❓ 迷雾散开，这里是「${nodeInfo(type).label}」！`);
  }
  if(type==='shop') return openShop();
  if(type==='event') return openEvent();
  if(type==='enemy'||type==='elite'||type==='boss') return startWordQuiz(type, ok=>startBattle(type, ok));
  if(type==='chest'){
    if(Math.random() < BAL.quizChanceChest) return startWordQuiz('chest', ok=>openChest(ok), ()=>openChest(false));
    return openChest(false);
  }
  S._restQuizOk = false;                                      // 休息：识句答对则休息效果增强
  const go = ok => { S._restQuizOk = ok; S.screen = 'rest'; render(); };
  if(Math.random() < BAL.quizChanceRest) return startWordQuiz('rest', go, () => go(false));
  go(false);
}
