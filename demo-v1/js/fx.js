/* =========================================================
   巴别塔 Babel Tower · 粒子与光效（星空 / 萤火 / 爆发）
   ========================================================= */
/* ---------- 粒子引擎（背景萤火 + 前景爆发） ---------- */
const FX = (() => {
  const bg = document.getElementById('fx'), top = document.getElementById('fx-top');
  const bctx = bg.getContext('2d'), tctx = top.getContext('2d');
  let stars = [], motes = [], bursts = [];
  const DPR = Math.min(devicePixelRatio || 1, 2);
  function resize(){
    [bg, top].forEach(c => {
      c.width = innerWidth * DPR; c.height = innerHeight * DPR;
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
      c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0);
    });
    stars = Array.from({length:90}, () => ({
      x: Math.random()*innerWidth, y: Math.random()*innerHeight*.9,
      r: Math.random()*1.2 + .3, p: Math.random()*Math.PI*2, sp: Math.random()*.9 + .4,
    }));
  }
  function seedMotes(){
    motes = Array.from({length:26}, () => ({
      x: Math.random()*innerWidth, y: Math.random()*innerHeight,
      v: Math.random()*.3 + .08, r: Math.random()*2 + .8,
      c: Math.random() < .65 ? '232,197,106' : '140,165,235',
      p: Math.random()*6.28,
    }));
  }
  function burst(x, y, palette, n=22, power=5){
    for (let i=0;i<n;i++){
      const a = Math.random()*Math.PI*2, v = Math.random()*power + 1.5;
      bursts.push({ x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 2,
        life: 1, decay: Math.random()*.015 + .012,
        r: Math.random()*3 + 1.5,
        c: palette[Math.random()*palette.length | 0] });
    }
  }
  function tick(){
    const w = innerWidth, h = innerHeight;
    // 背景
    bctx.clearRect(0, 0, w, h);
    const t = performance.now()/1000;
    for (const s of stars){
      const tw = .3 + .7 * Math.abs(Math.sin(s.p + t * s.sp));
      bctx.fillStyle = `rgba(220,228,255,${tw * .8})`;
      bctx.beginPath(); bctx.arc(s.x, s.y, s.r, 0, 6.29); bctx.fill();
    }
    for (const m of motes){
      m.y -= m.v; m.x += Math.sin(t + m.p) * .18;
      if (m.y < -8){ m.y = h + 8; m.x = Math.random()*w; }
      const glow = .35 + .3 * Math.sin(t*2 + m.p);
      bctx.fillStyle = `rgba(${m.c},${glow})`;
      bctx.beginPath(); bctx.arc(m.x, m.y, m.r, 0, 6.29); bctx.fill();
      bctx.fillStyle = `rgba(${m.c},${glow*.15})`;
      bctx.beginPath(); bctx.arc(m.x, m.y, m.r*3.5, 0, 6.29); bctx.fill();
    }
    // 前景爆发
    tctx.clearRect(0, 0, w, h);
    bursts = bursts.filter(p => p.life > 0);
    for (const p of bursts){
      p.x += p.vx; p.y += p.vy; p.vy += .16; p.vx *= .985; p.life -= p.decay;
      tctx.fillStyle = `rgba(${p.c},${Math.max(0, p.life)})`;
      tctx.beginPath(); tctx.arc(p.x, p.y, Math.max(.1, p.r * p.life), 0, 6.29); tctx.fill();
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', resize);
  resize(); seedMotes(); tick();
  return { burst };
})();
const GOLD_BURST = ['232,197,106','255,233,176','255,255,255'];
const RED_BURST = ['255,157,143','224,102,92','255,255,255'];
const PURPLE_BURST = ['169,143,216','217,200,255','255,255,255'];
