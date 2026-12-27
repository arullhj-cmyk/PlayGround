(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const initial = {
    cash: 1250, rep: 12, sold: 0, stock: 24, level: 1, logo: 'CH', color: '#b6ee54', brand: 'Cubehaus',
    hired: [], awards: [], day: 1, lastEvent: 0, eventWins: 0, log: [], lastSeen: Date.now(),
    upgrades: [false, false, false, false],
  };
  let state;
  try { state = { ...initial, ...JSON.parse(localStorage.getItem('cubehaus-save') || '{}') }; }
  catch { state = { ...initial }; }
  state.upgrades = Array.isArray(state.upgrades) ? state.upgrades : [...initial.upgrades];
  state.hired = Array.isArray(state.hired) ? state.hired : [];
  state.awards = Array.isArray(state.awards) ? state.awards : [];
  state.log = Array.isArray(state.log) ? state.log : [];
  state.cash = Number(state.cash) || 0;
  state.stock = Number(state.stock) || 0;

  const cubers = [
    { id: 'mika', name: 'Mika Tanaka', title: 'The quiet machine', skill: 82, specialty: '3×3 · 6.41s PB', icon: 'M', color: '#f5e9d4', ink: '#a66f36', emoji: '◉' },
    { id: 'leo', name: 'Leo Park', title: 'Fearless fingertricker', skill: 74, specialty: '3×3 · 7.08s PB', icon: 'L', color: '#e7e5fb', ink: '#7667c7', emoji: '✳' },
    { id: 'nina', name: 'Nina Costa', title: 'Rising star', skill: 68, specialty: '3×3 · 7.62s PB', icon: 'N', color: '#f7e5e3', ink: '#c76f66', emoji: '✦' },
  ];
  const upgrades = [
    { name: 'Core alignment', desc: 'A cleaner, more forgiving turning feel.', cost: 220, icon: '⟳', effect: '+1 quality · +2 reputation' },
    { name: 'Magnetic edge kit', desc: 'Snappy corner alignment for speedsolvers.', cost: 420, icon: '✣', effect: '+1 quality · +3 reputation' },
    { name: 'Frosted internals', desc: 'Refined contact points, less friction.', cost: 760, icon: '❋', effect: '+1 quality · +4 reputation' },
    { name: 'Pro competition spec', desc: 'Your flagship is ready for the big stage.', cost: 1250, icon: '♛', effect: '+1 quality · +6 reputation' },
  ];
  const money = n => '$' + Math.floor(n).toLocaleString('en-US');
  const quality = () => Math.min(5, 1 + state.upgrades.filter(Boolean).length);
  const productName = () => quality() < 3 ? 'The Starter 3×3' : quality() < 5 ? 'The Pivot Pro 3×3' : 'The Haus One 3×3';
  const price = () => 12 + (quality() - 1) * 4;
  const speed = () => (6.4 + quality() * .8).toFixed(1);
  const magnet = () => (2 + quality() * 1.1).toFixed(1);
  const saleRate = () => .48 + state.rep * .007 + (quality() - 1) * .11;
  const currentSales = () => Math.min(saleRate(), state.stock > 0 ? saleRate() : 0);
  const repTitle = () => state.rep >= 70 ? 'Cube icon' : state.rep >= 45 ? 'Cult favorite' : state.rep >= 25 ? 'Rising star' : 'New kid on the block';
  const seasonRank = () => Math.max(1, 248 - state.rep * 2 - state.awards.length * 14);
  let tickCount = 0;
  let toastTimer;

  // Add earnings while the workshop is closed, capped to 8 hours.
  if (state.lastSeen) {
    const elapsedSeconds = Math.min(28800, Math.max(0, (Date.now() - Number(state.lastSeen)) / 1000));
    if (elapsedSeconds > 10 && state.stock > 0) {
      const offlineUnits = Math.min(state.stock, saleRate() * elapsedSeconds);
      state.stock -= offlineUnits;
      state.sold += offlineUnits;
      const offlineCash = offlineUnits * price();
      state.cash += offlineCash;
      if (offlineCash >= 1) {
        logActivity(`Offline sales earned ${money(offlineCash)}`, '↗');
        setTimeout(() => notify(`Welcome back — your workshop earned ${money(offlineCash)} while away.`), 350);
      }
    }
  }
  state.lastSeen = Date.now();

  function save() {
    localStorage.setItem('cubehaus-save', JSON.stringify(state));
  }
  function logActivity(text, icon = '✦') {
    state.log.unshift({ text, icon, time: 'just now' });
    state.log = state.log.slice(0, 5);
  }
  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }
  function setView(view) {
    $$('.view').forEach(el => el.classList.toggle('active', el.id === `view-${view}`));
    $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
    const titles = { overview: 'Overview', product: 'Product lab', brand: 'Brand studio', arena: 'Cube arena' };
    $('#page-crumb').textContent = titles[view] || 'Overview';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }
  function renderLeaders() {
    const pros = [
      { name: 'Yiheng Wang', title: 'World record holder', time: '3.08', color: '#eceafa', ink: '#7668c7', icon: 'W' },
      { name: 'Mika Tanaka', title: 'Cubehaus · 3×3', time: '6.41', color: '#f5e9d4', ink: '#a66f36', icon: 'M' },
      { name: 'Leo Park', title: 'Independent · 3×3', time: '7.08', color: '#e7e5fb', ink: '#7667c7', icon: 'L' },
      { name: 'Nina Costa', title: 'Independent · 3×3', time: '7.62', color: '#f7e5e3', ink: '#c76f66', icon: 'N' },
    ];
    $('#leader-list').innerHTML = pros.map((c, i) => `<div class="leader-row"><span class="rank-num">0${i + 1}</span><span class="cuber-avatar" style="background:${c.color};color:${c.ink}">${c.icon}</span><span class="leader-meta"><strong>${c.name}</strong><span>${c.title}</span></span><strong class="leader-time">${c.time}<small> s</small></strong></div>`).join('');
  }
  function renderUpgrades() {
    $('#upgrade-list').innerHTML = upgrades.map((u, i) => {
      const unlocked = !!state.upgrades[i];
      const next = i === state.upgrades.findIndex(v => !v);
      const canBuy = state.cash >= u.cost && !unlocked && next;
      const label = unlocked ? 'DONE' : next ? (canBuy ? 'UPGRADE · ' + money(u.cost) : 'NEED · ' + money(u.cost)) : 'LOCKED';
      return `<div class="upgrade-item ${unlocked ? 'unlocked' : ''}"><div class="upgrade-icon">${u.icon}</div><div class="upgrade-info"><strong>${u.name}${unlocked ? ' ✓' : ''}</strong><span>${unlocked ? 'Researched · ' + u.effect : u.desc}</span></div><button class="upgrade-cost" data-upgrade="${i}" ${unlocked || !next || !canBuy ? 'disabled' : ''}>${label}</button></div>`;
    }).join('');
    $$('.upgrade-cost').forEach(btn => btn.addEventListener('click', () => buyUpgrade(Number(btn.dataset.upgrade))));
  }
  function renderCubers() {
    $('#cuber-list').innerHTML = cubers.map(c => {
      const hired = state.hired.includes(c.id);
      return `<div class="cuber-card"><div class="cuber-portrait" style="background:${c.color};color:${c.ink}">${c.emoji}</div><div class="cuber-details"><strong>${c.name}</strong><span>${c.title} · ${c.specialty}</span><div class="skill-meter"><div><i style="width:${c.skill}%"></i></div><small>${c.skill} SKILL</small></div></div><button class="hire-button ${hired ? 'hired' : ''}" data-hire="${c.id}" ${hired || state.cash < 180 ? 'disabled' : ''}>${hired ? 'ON TEAM' : 'Hire · $180'}</button></div>`;
    }).join('');
    $$('.hire-button').forEach(btn => btn.addEventListener('click', () => hireCuber(btn.dataset.hire)));
  }
  function renderAwards() {
    $('#trophy-count').textContent = `${state.awards.length} ${state.awards.length === 1 ? 'AWARD' : 'AWARDS'}`;
    $('#awards-value').textContent = state.awards.length;
    $('#award-foot').textContent = state.awards.length ? 'A name to remember' : 'Your shelf is empty';
    const trophies = state.awards.slice(0, 6);
    $('#trophy-grid').innerHTML = trophies.length ? trophies.map(a => `<div class="trophy-card"><span>♛</span><strong>${a.name}</strong><small>${a.date}</small></div>`).join('') : Array.from({ length: 3 }, () => '<div class="trophy-empty"><div><span>♧</span>Earn a trophy<br>in the arena</div></div>').join('');
  }
  function renderLog() {
    if (!state.log.length) state.log = [{ text: 'Your workshop opened for business', icon: '✦', time: 'just now' }];
    $('#activity-list').innerHTML = state.log.slice(0, 4).map((item, i) => `<div class="activity-item"><span class="activity-icon">${item.icon}</span><span class="activity-copy">${item.text}</span><span class="activity-time">${i ? `${i + 1}m ago` : item.time}</span></div>`).join('');
  }
  function render() {
    const product = productName();
    const earned = Math.floor(currentSales() * price());
    $('#cash-value').textContent = money(state.cash);
    $('#product-cash').textContent = money(state.cash);
    $('#cash-rate').textContent = money(earned);
    $('#rep-value').textContent = state.rep;
    $('#arena-rep').textContent = state.rep;
    $('#rep-rank-copy').textContent = repTitle();
    $('#rep-meter').style.width = `${Math.max(3, state.rep)}%`;
    $('#sold-value').textContent = state.sold.toLocaleString();
    $('#stock-value').textContent = state.stock.toLocaleString();
    $('#price-value').innerHTML = `${money(price())} <small>/ cube</small>`;
    $('#quality-value').textContent = '★'.repeat(quality()) + '☆'.repeat(5 - quality());
    $('#showcase-level').innerHTML = `0${quality()} <i> / 05</i>`;
    $('#showcase-feel').textContent = quality() >= 4 ? 'Competition' : quality() >= 3 ? 'Snappy' : 'Balanced';
    $('#showcase-name').innerHTML = product.replace(' 3×3', '<br>3×3');
    $('#overview-product-name').textContent = product;
    $('#lab-name').textContent = product;
    $('#lab-speed').innerHTML = `${speed()} <small>/ 10</small>`;
    $('#lab-magnet').innerHTML = `${magnet()} <small>/ 10</small>`;
    $('#lab-quality').innerHTML = `${quality()} <small>/ 5 stars</small>`;
    $('#product-level-nav').textContent = quality();
    $('#batch-cost').textContent = money(160);
    $('#produce-button').disabled = state.cash < 160;
    $('#produce-button-lab').disabled = state.cash < 160;
    $('#season-day').textContent = `Day ${state.day}`;
    $('#season-rank').textContent = `#${seasonRank()}`;
    $('#season-progress').style.width = `${Math.min(100, state.rep)}%`;
    $('#demand-value').textContent = `+${Math.floor(24 + state.rep * .7)}`;
    $('#casual-demand').textContent = `+${Math.floor(12 + state.rep * .4)}`;
    $('#brand-name').value = state.brand;
    $('#name-counter').textContent = `${state.brand.length} / 20`;
    $('#preview-brand-name').textContent = state.brand || 'Your brand';
    $('#logo-sticker').textContent = state.logo;
    $('.lab-logo').textContent = state.logo;
    $('#mini-logo').textContent = state.logo;
    $('#preview-stamp').textContent = state.logo;
    document.documentElement.style.setProperty('--brand-color', state.color);
    $('#preview-stamp').style.background = state.color;
    $$('.logo-option').forEach(el => el.classList.toggle('selected', el.dataset.logo === state.logo));
    $$('.color-option').forEach(el => el.classList.toggle('selected', el.dataset.color === state.color));
    const eventName = state.eventWins >= 3 ? 'Grand Masters' : state.eventWins >= 1 ? 'Speed Cubing Open' : 'Rookie Open';
    $('#event-title').textContent = eventName;
    $('#champ-name').textContent = eventName;
    $('#event-time').textContent = state.day % 3 === 0 ? 'Today' : `In ${state.day % 3} day${state.day % 3 === 1 ? '' : 's'}`;
    $('#champ-day').textContent = $('#event-time').textContent;
    $('#champ-note').textContent = state.lastEvent && Date.now() - state.lastEvent < 45000 ? 'You have competed in this event. Ready for the next round?' : 'Entry includes a chance to take home the ' + eventName + ' trophy.';
    renderAwards(); renderLeaders(); renderUpgrades(); renderCubers(); renderLog();
  }
  function produce() {
    if (state.cash < 160) return notify('Not quite enough cash for a production batch.');
    state.cash -= 160; state.stock += 20;
    logActivity('Produced 20 cubes for the warehouse', '▦');
    save(); render(); notify('Batch produced! 20 cubes added to stock.');
  }
  function buyUpgrade(index) {
    const u = upgrades[index];
    if (!u || state.upgrades[index] || index !== state.upgrades.findIndex(v => !v)) return;
    if (state.cash < u.cost) return notify('Keep selling to afford this upgrade.');
    state.cash -= u.cost; state.upgrades[index] = true;
    state.rep = Math.min(100, state.rep + [2, 3, 4, 6][index]);
    logActivity(`${u.name} unlocked · quality improved`, '⟳');
    save(); render(); notify(`${u.name} researched. Your cubers feel the difference!`);
  }
  function hireCuber(id) {
    const c = cubers.find(p => p.id === id);
    if (!c || state.hired.includes(id) || state.cash < 180) return notify('You need $180 to recruit this cuber.');
    state.cash -= 180; state.hired.push(id);
    logActivity(`${c.name} joined your team`, '♜');
    save(); render(); notify(`${c.name} is on your team!`);
  }
  function enterChampionship() {
    if (!state.hired.length) return notify('Hire a cuber before entering the championship.');
    if (state.cash < 100) return notify('You need $100 to cover the entry fee.');
    if (state.lastEvent && Date.now() - state.lastEvent < 45000) return notify('Your cuber has competed. The next open starts soon!');
    state.cash -= 100;
    const hired = state.hired.map(id => cubers.find(c => c.id === id)).filter(Boolean).sort((a, b) => b.skill - a.skill)[0];
    const chance = Math.min(90, Math.max(36, 34 + hired.skill * .48 + state.rep * .21 + quality() * 2));
    const roll = Math.random() * 100;
    state.lastEvent = Date.now();
    let message;
    if (roll < chance * .36) {
      const name = state.eventWins >= 3 ? 'Grand Masters' : state.eventWins >= 1 ? 'Speed Cubing Open' : 'Rookie Open';
      state.awards.unshift({ name, date: `Day ${state.day}` });
      state.eventWins++;
      state.cash += 500;
      state.rep = Math.min(100, state.rep + 12);
      logActivity(`${hired.name} won the ${name}!`, '♛');
      message = `CHAMPION! ${hired.name} won the ${name} — $500 prize and a trophy for your shelf!`;
    } else if (roll < chance * .72) {
      state.cash += 150;
      state.rep = Math.min(100, state.rep + 5);
      logActivity(`${hired.name} took silver in the championship`, '🥈');
      message = `Silver medal! ${hired.name} takes home $150 and 5 reputation.`;
    } else {
      state.rep = Math.min(100, state.rep + 2);
      logActivity(`${hired.name} competed in the open`, '♜');
      message = `${hired.name} made a strong showing. +2 reputation — another shot soon!`;
    }
    save(); render(); notify(message);
  }
  function updateBrand() {
    state.brand = $('#brand-name').value.trim().slice(0, 20) || 'Your brand';
    $('#name-counter').textContent = `${$('#brand-name').value.length} / 20`;
    $('#preview-brand-name').textContent = state.brand;
    logActivity(`Brand name updated to ${state.brand}`, '✳');
    save();
  }

  $$('.nav-item').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
  $$('[data-goto]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.goto)));
  $('#produce-button').addEventListener('click', produce);
  $('#produce-button-lab').addEventListener('click', produce);
  $('#enter-championship').addEventListener('click', enterChampionship);
  $('#brand-name').addEventListener('input', () => {
    state.brand = $('#brand-name').value.slice(0, 20) || 'Your brand';
    $('#name-counter').textContent = `${$('#brand-name').value.length} / 20`;
    $('#preview-brand-name').textContent = state.brand;
    save();
  });
  $$('.logo-option').forEach(btn => btn.addEventListener('click', () => {
    state.logo = btn.dataset.logo; save(); render(); notify('Logo updated on your cube!');
  }));
  $$('.color-option').forEach(btn => btn.addEventListener('click', () => {
    state.color = btn.dataset.color; save(); render(); notify('Brand color updated.');
  }));
  $('#help-button').addEventListener('click', () => $('#modal-backdrop').classList.add('open'));
  $('#modal-close').addEventListener('click', () => $('#modal-backdrop').classList.remove('open'));
  $('#modal-done').addEventListener('click', () => $('#modal-backdrop').classList.remove('open'));
  $('#modal-backdrop').addEventListener('click', e => { if (e.target === $('#modal-backdrop')) $('#modal-backdrop').classList.remove('open'); });
  $('#sound-button').addEventListener('click', e => { e.currentTarget.classList.toggle('muted'); notify(e.currentTarget.classList.contains('muted') ? 'Workshop sounds off.' : 'Workshop sounds on.'); });
  $('#reset-button').addEventListener('click', () => {
    if (!confirm('Reset your workshop and start from day one? This cannot be undone.')) return;
    localStorage.removeItem('cubehaus-save'); location.reload();
  });
  setInterval(() => {
    tickCount++;
    state.lastSeen = Date.now();
    if (state.stock > 0) {
      const sold = Math.min(state.stock, saleRate());
      state.stock = Math.max(0, state.stock - sold);
      state.sold += sold;
      state.cash += sold * price();
    }
    // One in-game day passes every 30 seconds; demand and event cycle gradually progress.
    if (tickCount % 30 === 0) {
      state.day++;
      if (state.stock === 0) logActivity('Out of stock · produce a new batch', '!');
      if (state.day % 3 === 1) { state.lastEvent = 0; logActivity('A new championship is open for entry', '♜'); }
    }
    if (tickCount % 5 === 0) { save(); render(); }
  }, 1000);
  render();
  if (!localStorage.getItem('cubehaus-welcomed')) {
    $('#modal-backdrop').classList.add('open');
    localStorage.setItem('cubehaus-welcomed', 'yes');
  }
})();
