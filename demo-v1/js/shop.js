/* 货架每次进店生成一次。价格由当前折扣计算，售出后保留原位。 */
function openShop(){
  const cards = shuffle(CARD_POOL).slice(0, 4);
  const relic = pick(availableRelics());
  S._shop = {
    quizDiscount:false, taylorDiscount:false, taylorUsed:false,
    items:[
      ...cards.map(key => ({ type:'card', key, base:CARDS[key].rarity === 'rare' ? BAL.shopCardRare : BAL.shopCardCommon })),
      ...Array.from({length:potionKeys.length ? 2 : 0}, () => {
        const key = pick(potionKeys);
        return { type:'potion', key, base:POTIONS[key].price };
      }),
      { type:'relic', key:relic, base:BAL.shopRelic, sold:!relic },
      { type:'remove', base:BAL.shopRemoveBase + S.shopRemovedCount * BAL.shopRemoveStep },
    ],
  };
  S.screen = 'shop';
  render();
}
function shopPrice(item){
  const shop = S._shop;
  const discount = (shop.quizDiscount ? BAL.shopQuizDiscount : 0) + (shop.taylorDiscount ? BAL.shopTaylorDiscount : 0);
  return Math.round(item.base * (1 - discount));
}
function talkToMerchant(){
  const shop = S._shop;
  if(S.screen !== 'shop' || shop.taylorUsed || document.querySelector('.overlay, .dark-veil')) return;
  if(shop.quizDiscount) return openTaylor('shop');
  startWordQuiz('shop', ok => {
    if(!ok) return;
    shop.quizDiscount = true;
    shop.taylorSentence = S._lastQuiz;
    SFX.coin();
    renderShop();
  });
}
function shopItemHtml(item, i){
  const {type, key, base, sold} = item, price = shopPrice(item);
  let content;
  if(type === 'card'){
    const d = CARDS[key];
    content = `<button class="shop-read" onclick="speak('${d.en}')" title="听发音">🔊 ${d.en}</button>
      <b>${d.zh} · ${d.rarity === 'rare' ? '稀有' : '普通'}</b>
      <span>⚡ ${d.cost}　${TYPE_ZH[d.type]}</span><small>${d.desc.replace(/\{v\}/g, d.v)}</small>`;
  } else if(type === 'remove'){
    content = '<b>✂️ 删卡服务</b><small>本店限一次<br>牌组至少保留 5 张</small>';
  } else {
    const d = type === 'potion' ? POTIONS[key] : RELICS[key];
    content = d ? `<b>${d.emoji} ${d.zh}</b><span>${type === 'potion' ? '药水' : '遗物'}</span><small>${d.desc}</small>` : '<b>🏺 遗物</b><small>已集齐所有遗物</small>';
  }
  return `<article class="shop-item ${sold ? 'sold' : ''}" data-kind="${type}">
    ${content}
    <button class="buy" onclick="buyShopItem(${i})" ${sold ? 'disabled' : ''}>
      ${sold ? '售罄' : `${price < base ? `<s>${base}</s> ` : ''}🪙 ${price} · ${type === 'remove' ? '选牌' : '购买'}`}
    </button></article>`;
}
function renderShop(){
  const shop = S._shop;
  const deal = shop.taylorDiscount ? '全场 7 折' : shop.quizDiscount ? '全场 8 折' : '原价';
  $app.innerHTML = `${hud()}
    <section class="panel shop">
      <h2>🏪 塔中商店 <span class="tag">${deal}</span></h2>
      <div class="merchant"><span>🧙</span>
        ${!SENT_POOLS.shop ? '欢迎光临！' : shop.taylorUsed ? `<b>${shop.taylorDiscount ? '塔听见了你的声音，折扣已生效！' : '识句优惠依然有效。'}</b>` :
          `<button id="shop-talk" onclick="talkToMerchant()">${shop.quizDiscount ? '🗼 塔之语 · 再省 10%' : '💬 与商人交谈（识句打 8 折）'}</button>`}
      </div>
      <div class="shelf">${shop.items.map(shopItemHtml).join('')}</div>
      <button class="primary" id="shop-leave" onclick="backToMap()">离开商店，返回地图 →</button>
    </section>`;
}
function buyShopItem(i, cardId){
  if(S.screen !== 'shop') return;
  const item = S._shop.items[i];
  if(!item || item.sold) return;
  const { type, key } = item, price = shopPrice(item);
  if(S.gold < price) return toast('金币不足');
  let message;
  if(type === 'remove'){
    if(S.deck.length <= 5) return toast('至少保留 5 张卡牌');
    if(cardId == null) return showRemovalPicker(i, price);
    const index = S.deck.findIndex(c => c.id === cardId);
    if(index < 0) return;
    message = `已移除 ${cardName(S.deck[index])}`;
    S.deck.splice(index, 1);
    S.shopRemovedCount++;
    document.getElementById('remove-picker')?.remove();
  } else if(type === 'card'){
    S.deck.push(newCard(key));
    learn(key.toLowerCase());
    message = `${CARDS[key].en} 已收入牌组`;
  } else if(type === 'potion'){
    if(S.potions.length >= BAL.maxPotions) return toast('药水栏已满');
    message = grantPotion(key);
  } else {
    if(S.relics.includes(key)) return;
    S.relics.push(key);
    message = `获得 ${RELICS[key].zh}`;
  }
  S.gold -= price;
  item.sold = true;
  SFX.coin();
  renderShop();
  toast(message);
}
function showRemovalPicker(i, price){
  if(document.getElementById('remove-picker')) return;
  const ov = document.createElement('div');
  ov.id = 'remove-picker'; ov.className = 'overlay';
  ov.innerHTML = `<div class="modal"><h2>选择要移除的卡</h2>
    <p>点击卡牌即花费 🪙 ${price}，移除后本局无法撤销。</p>
    <div class="deck-list">${S.deck.map(c => cardHtml(c, {attrs:`onclick="buyShopItem(${i}, ${c.id})"`})).join('')}</div>
    <button>取消</button></div>`;
  ov.querySelector('button').onclick = () => ov.remove();
  document.body.appendChild(ov);
}

/* 未知节点的绘本事件 */
function openEvent(){
  const event = pick(EVENTS);
  const choices = event.choices.map(c => c.quiz ? { ...c, fail:eventConsolation(c.fail) } : c);
  S._event = { ...event, choices, result:null };
  S.screen = 'event';
  render();
}
function renderEvent(){
  const e = S._event;
  $app.innerHTML = `${hud()}
    <article class="panel story-event">
      <div class="event-art">${e.emoji}</div><h2>${e.title}</h2>
      <p>${e.text}</p><hr class="divider">
      ${e.result ? `<p class="event-result">${e.result.text}</p>
        <div class="word-chips">${e.result.changes.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <button class="primary" onclick="backToMap()">继续前进 →</button>` :
        `<div class="event-choices">${e.choices.map((c,i) => `<button onclick="chooseEvent(${i})">${c.label}${c.quiz && !c.label.includes('识句') ? ' · 识句' : ''}${c.effect?.gold < 0 ? ' · 🪙 ' + (-c.effect.gold) : ''}</button>`).join('')}</div>`}
    </article>`;
}
function chooseEvent(i){
  if(S.screen !== 'event' || S._event.result || document.querySelector('.overlay')) return;
  const c = S._event.choices[i];
  if(c.quiz) return startWordQuiz('unknown', ok => applyEventEffect(ok ? c.ok : c.fail), () => applyEventEffect(c.fail));
  if(S.gold + (c.effect.gold || 0) < 0) return toast('金币不足，请选择其他选项');
  applyEventEffect(c.effect);
}
function applyEventEffect(effect){
  if(S.screen !== 'event' || S._event.result) return;
  const changes = [];
  const signed = n => (n > 0 ? '+' : '') + n;
  if(effect.gold){
    const old = S.gold;
    S.gold = Math.max(0, old + effect.gold);
    changes.push(`🪙 ${signed(S.gold - old)}`);
  }
  if(effect.heal){
    const old = S.hp;
    S.hp = Math.max(1, Math.min(S.maxHp, old + effect.heal));
    changes.push(`❤️ ${signed(S.hp - old)}`);
  }
  if(effect.potion) changes.push(grantPotion(POTIONS[effect.potion] ? effect.potion : pick(POTION_POOL)));
  if(effect.relic){
    const key = RELICS[effect.relic] ? effect.relic : pick(availableRelics());
    if(key && !S.relics.includes(key)){
      S.relics.push(key);
      changes.push(`${RELICS[key].emoji} ${RELICS[key].zh}`);
    } else changes.push('没有可领取的新遗物');
  }
  if(effect.upgrade){
    const cards = shuffle(S.deck.filter(c => !c.up));
    if(!cards.length) changes.push('卡牌已全部升级');
    for(const c of cards.slice(0, Number(effect.upgrade) || 1)){
      c.up = true;
      changes.push(`⬆️ ${cardName(c)}`);
    }
  }
  S._event.result = { text:effect.text, changes };
  renderEvent();
}
