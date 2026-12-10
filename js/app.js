(function () {
  function loadData(name) {
    if (window.api) return window.api.loadData(name);
    if (window.EMBEDDED_DATA) return Promise.resolve(window.EMBEDDED_DATA[name]);
    return fetch('data/' + name + '.json').then(r => r.json());
  }
  function openExternal(url) {
    if (window.api) return window.api.openExternal(url);
    window.open(url, '_blank');
  }
  let DATA = { attractions: [], hotels: [], restaurants: [], liveStreams: [], heritage: [] };
  const state = { city: '宜宾', days: 3, budget: '舒适', preference: 50, theme: '人文古迹', lastItinerary: null, lastReq: null, route: null, plan: null };
  const BUDGET_HINT = {
    '经济': '经济档 · 每日人均约 ¥300',
    '舒适': '舒适档 · 每日人均约 ¥600',
    '豪华': '豪华档 · 每日人均约 ¥1500'
  };
  const THEME_HINT = {
    '亲子': '亲子 · 优先安排乐园、温泉与公园等适合家庭的景点',
    '美食': '美食 · 优先安排古镇美食、酒都品鉴与特色餐饮',
    '人文古迹': '人文古迹 · 优先安排古镇、博物馆与非遗体验'
  };

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function prefText(p) {
    if (p < 33) return '风光打卡为主';
    if (p > 66) return '玩乐体验为主';
    return '均衡体验';
  }

  function formatHot(h) {
    return h >= 10000 ? (h / 10000).toFixed(1) + '万' : String(h);
  }

  function show(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');
    const isFull = viewId === 'view-cover' || viewId === 'view-plan' || viewId === 'view-guide';
    document.getElementById('btn-home').classList.toggle('hidden', viewId === 'view-home' || isFull);
    document.querySelector('.topbar').classList.toggle('hidden', isFull);
    window.scrollTo(0, 0);
  }

  function cityData(city) {
    return {
      attractions: DATA.attractions.filter(a => a.city === city),
      hotels: DATA.hotels.filter(h => h.city === city),
      restaurants: DATA.restaurants.filter(r => r.city === city),
      liveStreams: DATA.liveStreams.filter(s => s.city === city),
      heritage: DATA.heritage.filter(h => h.city === city)
    };
  }

  // ---------- 首页 ----------
  function bindHome() {
    document.querySelectorAll('.day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.days = parseInt(btn.dataset.days, 10);
        document.querySelectorAll('.day-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });
    document.querySelectorAll('.budget-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.budget = btn.dataset.budget;
        document.querySelectorAll('.budget-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('budget-hint').textContent = BUDGET_HINT[state.budget];
      });
    });
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.theme;
        document.querySelectorAll('.theme-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('theme-hint').textContent = THEME_HINT[state.theme];
      });
    });
    const slider = document.getElementById('pref-slider');
    const prefLabel = document.getElementById('pref-label');
    const updatePref = () => {
      state.preference = parseInt(slider.value, 10);
      prefLabel.textContent = prefText(state.preference);
    };
    slider.addEventListener('input', updatePref);
    updatePref();

    document.getElementById('btn-generate').addEventListener('click', () => {
      state.lastReq = { days: state.days, budget: state.budget, preference: state.preference, theme: state.theme };
      const it = Generator.generate(state.lastReq, cityData(state.city));
      renderItinerary(it);
      show('view-itinerary');
    });
  }

  // ---------- 行程结果 ----------
  function renderItinerary(it) {
    state.lastItinerary = it;
    document.querySelector('.itinerary-summary').textContent =
      `${state.city} · ${it.days.length} 天 · ${it.req.budgetLevel}档 · ${it.req.theme}主题 · ${prefText(it.req.preference)}`;
    document.querySelector('.budget-total').innerHTML =
      `人均估算 <strong>¥${it.totalBudget}</strong>`;
    const wrap = document.getElementById('itinerary-days');
    wrap.innerHTML = '';
    it.days.forEach(day => wrap.appendChild(renderDay(day)));
  }

  function spotCard(spot) {
    return `
      <div class="spot" data-id="${spot.id}">
        <div class="spot-emoji">${spot.emoji}</div>
        <div class="spot-body">
          <div class="spot-top">
            <span class="spot-name">${spot.name}</span>
            <span class="tag ${spot.category === '玩乐' ? 'tag-fun' : 'tag-view'}">${spot.category}</span>
          </div>
          <div class="spot-meta">${spot.ticketPrice > 0 ? '门票 ¥' + spot.ticketPrice : '免费'} · ${spot.duration}</div>
        </div>
        <span class="spot-arrow">›</span>
      </div>`;
  }

  function mealItem(item, sub) {
    return `
      <div class="meal">
        <div class="spot-emoji">${item.emoji}</div>
        <div class="spot-body">
          <div class="spot-name">${item.name}</div>
          <div class="spot-meta">${sub}</div>
        </div>
      </div>`;
  }

  function heritageBox(heritage) {
    if (!heritage || !heritage.length) return '';
    return `
      <details class="heritage-details">
        <summary class="btn-heritage">🎭 进入非遗文化讲解（${heritage.length} 项）</summary>
        <div class="heritage-box">
          <div class="heritage-title">非遗文化体验 · 讲解</div>
          ${heritage.map(h => `
            <div class="heritage-item">
              <div class="heritage-name">${h.emoji} ${h.name} <span class="tag tag-plain">${h.type}</span></div>
              <div class="heritage-desc">${h.explanation}</div>
              <button class="btn-video" data-url="https://www.douyin.com/search/${encodeURIComponent(h.name)}">🎬 在抖音观看相关短视频（3分钟内）</button>
            </div>`).join('')}
        </div>
      </details>`;
  }

  function renderDay(day) {
    const node = el(`
      <div class="day-card">
        <div class="day-head">
          <span class="day-title">Day ${day.dayIndex}</span>
          <span class="day-transport">🚗 ${day.transport.mode} · 约 ¥${day.transport.cost}/人</span>
        </div>
        <div class="timeline">
          <div class="tl-item"><div class="tl-time">上午</div><div class="tl-content">${spotCard(day.morning)}</div></div>
          <div class="tl-item"><div class="tl-time">午餐</div><div class="tl-content">${mealItem(day.lunch, day.lunch.type + ' · 人均 ¥' + day.lunch.avgPrice)}</div></div>
          <div class="tl-item"><div class="tl-time">下午</div><div class="tl-content">${spotCard(day.afternoon)}</div></div>
          <div class="tl-item"><div class="tl-time">晚餐</div><div class="tl-content">${mealItem(day.dinner, day.dinner.type + ' · 人均 ¥' + day.dinner.avgPrice)}</div></div>
          <div class="tl-item"><div class="tl-time">住宿</div><div class="tl-content">${mealItem(day.hotel, day.hotel.level + ' · ¥' + day.hotel.pricePerNight + '/晚')}</div></div>
        </div>
        ${heritageBox(day.heritage)}
        <div class="day-budget">当日人均约 ¥${day.dayBudget}</div>
      </div>`);
    return node;
  }

  // ---------- 景点详情 ----------
  function showDetail(id) {
    const a = DATA.attractions.find(x => x.id === id);
    if (!a) return;
    const streams = Generator.getLiveStreams(a, state.preference, DATA, 4);
    const relatedHotels = DATA.hotels.filter(h => h.city === a.city && h.district === a.district).slice(0, 2);
    const relatedFood = DATA.restaurants.filter(r => r.city === a.city && r.district === a.district).slice(0, 2);

    document.getElementById('detail-content').innerHTML = `
      <div class="detail-hero">
        <div class="detail-emoji">${a.emoji}</div>
        <div class="detail-head">
          <h2>${a.name}</h2>
          <div class="detail-tags">
            <span class="tag ${a.category === '玩乐' ? 'tag-fun' : 'tag-view'}">${a.category}</span>
            ${a.tags.map(t => `<span class="tag tag-plain">${t}</span>`).join('')}
          </div>
          <div class="detail-meta">${a.city} · ${a.ticketPrice > 0 ? '门票 ¥' + a.ticketPrice : '免费'} · ${a.duration} · ${a.district}</div>
        </div>
      </div>
      <p class="detail-desc">${a.description}</p>

      <div class="live-section">
        <div class="section-title">
          <h3>📡 本地文旅直播 · 为你精准推送</h3>
          <span class="section-sub">已对接抖音 / 视频号真实文旅直播</span>
        </div>
        <p class="live-hint">根据你的偏好（${prefText(state.preference)}）为你挑选了 ${streams.length} 场直播：</p>
        <div class="live-grid">
          ${streams.map(s => `
            <div class="live-card">
              <div class="live-cover">${s.emoji}</div>
              <div class="live-info">
                <div class="live-title">${s.title}</div>
                <div class="live-anchor">${s.platform} · ${s.anchor} · 🔥 ${formatHot(s.hot)}</div>
                <div class="live-reason">${s.reason}</div>
                <button class="btn-live" data-url="${s.url}">进入直播间 →</button>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="related">
        <div class="related-col">
          <h3>🏨 附近住宿</h3>
          ${relatedHotels.map(h => `<div class="related-item"><span>${h.emoji}</span>${h.name} · ¥${h.pricePerNight}/晚</div>`).join('')}
        </div>
        <div class="related-col">
          <h3>🍽️ 附近餐饮</h3>
          ${relatedFood.map(r => `<div class="related-item"><span>${r.emoji}</span>${r.name} · 人均 ¥${r.avgPrice}</div>`).join('')}
        </div>
      </div>`;

    show('view-detail');
  }

  // ---------- 旅途进度 ----------
  function buildRouteStops(it) {
    const stops = [];
    it.days.forEach(day => {
      const push = (spot, kind) => {
        if (!spot) return;
        stops.push({ key: day.dayIndex + '-' + spot.id + '-' + kind, day: day.dayIndex, id: spot.id, name: spot.name, emoji: spot.emoji, kind });
      };
      push(day.morning, '风景');
      push(day.lunch, '美食');
      push(day.afternoon, '风景');
      push(day.dinner, '美食');
    });
    return stops;
  }

  function showRoute() {
    const it = state.lastItinerary;
    if (!it) return;
    state.route = { stops: buildRouteStops(it), visited: new Set() };
    renderRoute();
    show('view-route');
  }

  function renderRoute() {
    const { stops, visited } = state.route;
    const visitedList = stops.filter(s => visited.has(s.key));
    const pct = stops.length ? Math.round(visited.size / stops.length * 100) : 0;

    const photosEl = document.getElementById('route-photos');
    if (visitedList.length) {
      photosEl.innerHTML = visitedList.map(s => `
        <div class="route-photo ${s.kind === '美食' ? 'is-food' : ''}">
          <div class="route-photo-img">
            <span class="route-photo-emoji">${s.emoji}</span>
            <img class="route-photo-pic" src="assets/photos/${s.id}.jpg" alt="${s.name}">
          </div>
          <div class="route-photo-name">${s.name}</div>
          <div class="route-photo-kind">${s.kind === '美食' ? '🍜 美食照' : '🏞️ 风景照'}</div>
        </div>`).join('');
      photosEl.querySelectorAll('.route-photo-pic').forEach(img => img.addEventListener('error', () => img.remove()));
    } else {
      photosEl.innerHTML = '<div class="route-empty">还没有已游玩的行程点，点击下方「标记已游玩」后，这里会展示对应的风景照 / 美食照</div>';
    }

    document.getElementById('route-progress-fill').style.width = pct + '%';
    document.getElementById('route-progress-label').textContent = `旅途进度 ${visited.size} / ${stops.length}`;

    const stopsEl = document.getElementById('route-stops');
    let html = '';
    let curDay = 0;
    stops.forEach(s => {
      if (s.day !== curDay) {
        curDay = s.day;
        html += `<div class="route-day-title">Day ${s.day}</div>`;
      }
      const done = visited.has(s.key);
      html += `
        <div class="route-stop ${done ? 'done' : ''}">
          <span class="route-stop-emoji">${s.emoji}</span>
          <span class="route-stop-name">${s.name}</span>
          <span class="tag ${s.kind === '美食' ? 'tag-fun' : 'tag-view'}">${s.kind}</span>
          <button class="route-stop-btn" data-key="${s.key}">${done ? '✓ 已游玩' : '标记已游玩'}</button>
        </div>`;
    });
    stopsEl.innerHTML = html;
  }

  // ---------- 行程弹性调节 ----------
  function legInfo(a, b) {
    return a.district !== b.district
      ? { mode: '打车 / 包车', cost: 80, min: 60 }
      : { mode: '公交 / 打车', cost: 15, min: 20 };
  }

  function hoursOf(s) {
    const m = /(\d+(?:\.\d+)?)/.exec(s || '');
    return m ? parseFloat(m[1]) : 2;
  }

  function mapSvg(attractions) {
    const n = attractions.length || 1;
    const W = 820, H = 300, m = 90;
    const pts = attractions.map((a, i) => ({
      x: m + (n === 1 ? 0 : (i / (n - 1)) * (W - 2 * m)),
      y: a.district === '近郊' ? 85 : 215,
      a
    }));
    const line = pts.map(p => p.x + ',' + p.y).join(' ');
    const nodes = pts.map(p => `
      <g transform="translate(${p.x},${p.y})">
        <circle r="24" fill="${p.a.category === '玩乐' ? '#FFE9D6' : '#E4F5EC'}" stroke="${p.a.category === '玩乐' ? '#E8650B' : '#2E9E6B'}" stroke-width="2"/>
        <text y="6" text-anchor="middle" font-size="20">${p.a.emoji}</text>
        <text y="40" text-anchor="middle" font-size="11" fill="#6B5A4C">${p.a.name}</text>
      </g>`).join('');
    return `<svg class="plan-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
      <line x1="0" y1="85" x2="${W}" y2="85" stroke="#F0D9BE" stroke-dasharray="4 4"/>
      <line x1="0" y1="215" x2="${W}" y2="215" stroke="#F0D9BE" stroke-dasharray="4 4"/>
      <text x="10" y="52" font-size="12" fill="#B08968">近郊</text>
      <text x="10" y="296" font-size="12" fill="#B08968">市区</text>
      <polyline points="${line}" fill="none" stroke="#FF7A1A" stroke-width="3" stroke-linejoin="round"/>
      ${nodes}
    </svg>`;
  }

  function planCard(spot) {
    const idx = state.plan.attractions.indexOf(spot);
    return `
      <div class="plan-card" draggable="true" data-index="${idx}">
        <span class="plan-card-emoji">${spot.emoji}</span>
        <div class="plan-card-body">
          <div class="plan-card-name">${spot.name}</div>
          <div class="plan-card-meta">${spot.district} · ${spot.duration}</div>
        </div>
        <span class="tag ${spot.category === '玩乐' ? 'tag-fun' : 'tag-view'}">${spot.category}</span>
        <span class="plan-card-drag">⠿</span>
      </div>`;
  }

  function planMeal(item, label) {
    if (!item) return '';
    return `
      <div class="plan-meal">
        <span class="plan-meal-dot">${item.emoji}</span>
        <span class="plan-meal-label">${label}</span>
        <span class="plan-meal-name">${item.name}</span>
      </div>`;
  }

  function showPlan() {
    const it = state.lastItinerary;
    if (!it) return;
    const attractions = [];
    it.days.forEach(d => { attractions.push(d.morning, d.afternoon); });
    state.plan = { attractions };
    renderPlan();
    show('view-plan');
  }

  function renderPlan() {
    const attractions = state.plan.attractions;
    const it = state.lastItinerary;

    document.getElementById('plan-map').innerHTML = mapSvg(attractions);

    let transitCost = 0, transitMin = 0, visitHours = 0;
    attractions.forEach(a => { visitHours += hoursOf(a.duration); });
    for (let i = 1; i < attractions.length; i++) {
      const leg = legInfo(attractions[i - 1], attractions[i]);
      transitCost += leg.cost; transitMin += leg.min;
    }
    const totalHours = visitHours + transitMin / 60;
    document.getElementById('plan-summary').innerHTML =
      `<div class="plan-stat">🚗 全程交通约 <strong>¥${transitCost}</strong></div>` +
      `<div class="plan-stat">⏱️ 预计总时长约 <strong>${totalHours.toFixed(1)} 小时</strong></div>` +
      `<div class="plan-stat">📍 景点 <strong>${attractions.length}</strong> 个</div>`;

    let html = '';
    it.days.forEach(day => {
      html += `<div class="plan-day">`;
      html += `<div class="plan-day-head"><span>Day ${day.dayIndex}</span><span class="day-transport">🚗 ${day.transport.mode} · ¥${day.transport.cost}</span></div>`;
      html += planCard(day.morning);
      html += planMeal(day.lunch, '午餐');
      if (day.afternoon !== day.morning) {
        html += planCard(day.afternoon);
        html += planMeal(day.dinner, '晚餐');
      }
      html += planMeal(day.hotel, '住宿');
      html += `</div>`;
    });
    document.getElementById('plan-timeline').innerHTML = html;
  }

  let planDragIndex = null;
  function bindPlanDrag() {
    const tl = document.getElementById('plan-timeline');
    tl.addEventListener('dragstart', e => {
      const card = e.target.closest('.plan-card');
      if (!card) return;
      planDragIndex = parseInt(card.dataset.index, 10);
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    tl.addEventListener('dragend', e => {
      const card = e.target.closest('.plan-card');
      if (card) card.classList.remove('dragging');
      planDragIndex = null;
    });
    tl.addEventListener('dragover', e => {
      if (planDragIndex === null) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    });
    tl.addEventListener('drop', e => {
      e.preventDefault();
      const card = e.target.closest('.plan-card');
      if (!card || planDragIndex === null) return;
      const targetIndex = parseInt(card.dataset.index, 10);
      if (planDragIndex === targetIndex) return;
      const arr = state.plan.attractions;
      const [item] = arr.splice(planDragIndex, 1);
      const insertAt = planDragIndex < targetIndex ? targetIndex - 1 : targetIndex;
      arr.splice(insertAt, 0, item);
      planDragIndex = null;
      const it = Generator.reorder(arr, state.lastReq, cityData(state.city));
      state.lastItinerary = it;
      state.plan.attractions = arr;
      renderPlan();
    });
  }

  // ---------- 纸质导游单 ----------
  function buildGuide(it) {
    const rows = it.days.map(d => `
      <tr>
        <td class="g-day">Day ${d.dayIndex}</td>
        <td>${d.morning.name}</td>
        <td>${d.lunch.name}</td>
        <td>${d.afternoon !== d.morning ? d.afternoon.name : '—'}</td>
        <td>${d.dinner.name}</td>
        <td>${d.hotel.name}</td>
      </tr>`).join('');
    const heritages = [...new Set(it.days.flatMap(d => (d.heritage || []).map(h => h.name)))].join('、');
    return `
      <div class="guide-title">橙程 · 宜宾 ${it.days.length} 日游 导游单</div>
      <div class="guide-meta">主题：${it.req.theme}　｜　人均预算：约 ¥${it.totalBudget}　｜　天数：${it.days.length} 天</div>
      <table class="guide-table">
        <thead><tr><th>天</th><th>上午</th><th>午餐</th><th>下午</th><th>晚餐</th><th>住宿</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="guide-foot">交通：${[...new Set(it.days.map(d => d.transport.mode))].join(' / ')}　·　非遗体验：${heritages || '无'}　·　祝旅途愉快！</div>`;
  }

  function showGuide() {
    const it = state.lastItinerary;
    if (!it) return;
    document.getElementById('guide-sheet').innerHTML = buildGuide(it);
    show('view-guide');
  }

  // ---------- 事件 ----------
  function bindEvents() {
    document.getElementById('btn-enter').addEventListener('click', () => show('view-home'));
    document.getElementById('btn-route').addEventListener('click', showPlan);
    document.getElementById('btn-back-route').addEventListener('click', () => show('view-plan'));
    document.getElementById('btn-back-plan').addEventListener('click', () => {
      renderItinerary(state.lastItinerary);
      show('view-itinerary');
    });
    document.getElementById('btn-to-route').addEventListener('click', showRoute);
    document.getElementById('btn-export-guide').addEventListener('click', showGuide);
    document.getElementById('btn-print-guide').addEventListener('click', () => window.print());
    document.getElementById('btn-back-guide').addEventListener('click', () => show('view-plan'));
    bindPlanDrag();
    document.getElementById('route-stops').addEventListener('click', e => {
      const btn = e.target.closest('.route-stop-btn');
      if (!btn) return;
      const visited = state.route.visited;
      const key = btn.dataset.key;
      if (visited.has(key)) visited.delete(key); else visited.add(key);
      renderRoute();
    });
    document.getElementById('itinerary-days').addEventListener('click', e => {
      const spot = e.target.closest('.spot');
      if (spot) { showDetail(spot.dataset.id); return; }
      const video = e.target.closest('.btn-video');
      if (video) openExternal(video.dataset.url);
    });
    document.getElementById('detail-content').addEventListener('click', e => {
      const btn = e.target.closest('.btn-live');
      if (btn) openExternal(btn.dataset.url);
    });
    document.getElementById('btn-back-itinerary').addEventListener('click', () => show('view-itinerary'));
    document.getElementById('btn-home').addEventListener('click', () => show('view-home'));
  }

  async function init() {
    const [attractions, hotels, restaurants, liveStreams, heritage] = await Promise.all([
      loadData('attractions'), loadData('hotels'), loadData('restaurants'), loadData('live-streams'), loadData('heritage')
    ]);
    DATA = { attractions, hotels, restaurants, liveStreams, heritage };
    bindHome();
    bindEvents();
    show('view-cover');
  }

  init();
})();
