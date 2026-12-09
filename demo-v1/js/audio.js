/* =========================================================
   巴别塔 Babel Tower · 音效（WebAudio 合成）与 TTS / 语音识别
   ========================================================= */
/* ---------- 音效（WebAudio 合成，无外部资源） ---------- */
const SFX = (() => {
  let ctx = null;
  const ac = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
    return ctx;
  };
  function tone(f, t, dur, type='sine', vol=.2, slide=0){
    const c = ac(); if (!c || S.mute) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, c.currentTime + t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), c.currentTime + t + dur);
    g.gain.setValueAtTime(vol, c.currentTime + t);
    g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + t); o.stop(c.currentTime + t + dur + .02);
  }
  function noise(dur=.15, vol=.25, freq=900){
    const c = ac(); if (!c || S.mute) return;
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * (1 - i/d.length);
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start();
  }
  return {
    init: ac,
    click:()=>tone(700,0,.05,'sine',.1),
    card:()=>{ tone(520,0,.09,'triangle',.16,-220); noise(.07,.08,1400); },
    hit:()=>{ tone(150,0,.16,'square',.2,-60); noise(.11,.28); },
    block:()=>{ tone(1080,0,.07,'square',.09); tone(860,.05,.09,'square',.07); },
    heal:()=>{ tone(660,0,.12,'sine',.14); tone(880,.1,.16,'sine',.14); },
    good:()=>{ tone(523,0,.11,'sine',.17); tone(659,.09,.11,'sine',.17); tone(784,.18,.2,'sine',.17); },
    bad:()=>tone(190,0,.22,'sawtooth',.13,-70),
    coin:()=>{ tone(1319,0,.06,'square',.1); tone(1568,.07,.11,'square',.1); },
    win:()=>{ [523,659,784,1047].forEach((f,i)=>tone(f,i*.13,.24,'triangle',.18)); },
    lose:()=>{ [392,330,262].forEach((f,i)=>tone(f,i*.17,.3,'sine',.16)); },
    boss:()=>{ tone(75,0,.7,'sawtooth',.22,35); noise(.45,.12,500); },
    buff:()=>{ tone(440,0,.1,'triangle',.14); tone(660,.08,.14,'triangle',.14); },
  };
})();
document.addEventListener('pointerdown', () => SFX.init(), { once:true });
document.addEventListener('click', e => { if (e.target.closest('button')) SFX.click(); }, true);
/* ---------- TTS / 语音识别 ---------- */
let voice = null;
function initVoice(){
  try{
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v=>/en[-_]US/i.test(v.lang)) || vs.find(v=>/^en/i.test(v.lang)) || null;
  }catch(e){}
}
if('speechSynthesis' in window){ initVoice(); speechSynthesis.onvoiceschanged = initVoice; }
function speak(text){
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang='en-US'; if(voice) u.voice=voice; u.rate=.85;
    speechSynthesis.speak(u);
  }catch(e){}
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
