(function () {
  function loadData(name) {
    if (window.api) return window.api.loadData(name);
    return fetch('data/' + name + '.json').then(r => r.json());
  }
  function openExternal(url) {
    if (window.api) return window.api.openExternal(url);
    window.open(url, '_blank');
  }
  let DATA = { attractions: [], hotels: [], restaurants: [], liveStreams: [], heritage: [] };
  const state = { city: '宜宾', days: 3, budget: '舒适', preference: 50 };
  const BUDGET_HINT = {
    '经济': '经济档 · 每日人均约 ¥300',
    '舒适': '舒适档 · 每日人均约 ¥600',
    '豪华': '豪华档 · 每日人均约 ¥1500'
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
    document.getElementById('btn-home').classList.toggle('hidden', viewId === 'view-home');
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
    const slider = document.getElementById('pref-slider');
    const prefLabel = document.getElementById('pref-label');
    const updatePref = () => {
      state.preference = parseInt(slider.value, 10);
      prefLabel.textContent = prefText(state.preference);
    };
    slider.addEventListener('input', updatePref);
    updatePref();

    document.getElementById('btn-generate').addEventListener('click', () => {
      const it = Generator.generate({ days: state.days, budget: state.budget, preference: state.preference }, cityData(state.city));
      renderItinerary(it);
      show('view-itinerary');
    });
  }

  // ---------- 行程结果 ----------
  function renderItinerary(it) {
    document.querySelector('.itinerary-summary').textContent =
      `${state.city} · ${it.days.length} 天 · ${it.req.budgetLevel}档 · ${prefText(it.req.preference)}`;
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

  // ---------- 事件 ----------
  function bindEvents() {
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
    show('view-home');
  }

  init();
})();
