// 行程生成与推荐逻辑（核心）
const Generator = (function () {
  // 直播/景点类型 → 偏好极值（0=风光，100=玩乐/体验）
  function bucketOfType(type) {
    return (type === '风光' || type === '文化') ? 0 : 100;
  }

  function closeness(thingBucket, preference) {
    return 100 - Math.abs(preference - thingBucket);
  }

  const BUDGET = {
    '经济': { daily: 300, hotelLevels: ['经济'], ticketRatio: 0.5, mealRatio: 0.4 },
    '舒适': { daily: 600, hotelLevels: ['舒适', '经济'], ticketRatio: 0.5, mealRatio: 0.4 },
    '豪华': { daily: 1500, hotelLevels: ['豪华', '舒适'], ticketRatio: 0.6, mealRatio: 0.4 }
  };

  function attractionBucket(a) {
    return a.category === '玩乐' ? 100 : 0;
  }

  function pickRestaurant(district, budget, data, excludeId) {
    const candidates = data.restaurants.filter(r =>
      r.avgPrice <= budget.daily * budget.mealRatio &&
      (!excludeId || r.id !== excludeId)
    );
    const pool = candidates.length ? candidates : [...data.restaurants];
    pool.sort((a, b) => {
      const da = a.district === district ? 0 : 1;
      const db = b.district === district ? 0 : 1;
      if (da !== db) return da - db;
      return a.avgPrice - b.avgPrice;
    });
    return pool[0];
  }

  function pickHotel(district, budget, data) {
    const candidates = data.hotels.filter(h => budget.hotelLevels.includes(h.level));
    const pool = candidates.length ? candidates : [...data.hotels];
    pool.sort((a, b) => {
      const da = a.district === district ? 0 : 1;
      const db = b.district === district ? 0 : 1;
      if (da !== db) return da - db;
      return a.pricePerNight - b.pricePerNight;
    });
    return pool[0];
  }

  function transportFor(district) {
    if (district === '近郊') return { mode: '打车 / 包车', cost: 80 };
    return { mode: '公交 / 打车', cost: 30 };
  }

  const THEME_TAGS = {
    '亲子': ['亲子', '乐园', '水上乐园', '水世界', '温泉', '休闲', '自然', '公园', '竹海', '夏日'],
    '美食': ['美食', '品鉴', '酒文化', '古镇', '古城', '小吃'],
    '人文古迹': ['历史', '文化', '古镇', '古城', '古道', '博物馆', '抗战文化', '遗址', '酒文化']
  };

  function themeScore(a, theme) {
    const tags = THEME_TAGS[theme] || [];
    if (!tags.length) return 0;
    return a.tags.filter(t => tags.includes(t)).length;
  }

  function generate(req, data) {
    const days = Math.max(1, Math.min(7, req.days));
    const preference = Math.max(0, Math.min(100, req.preference));
    const budget = BUDGET[req.budget] || BUDGET['舒适'];
    const theme = req.theme || '人文古迹';

    // 1. 按主题 + 偏好给景点打分并排序
    const ranked = [...data.attractions].sort((a, b) => {
      const ta = themeScore(a, theme), tb = themeScore(b, theme);
      if (ta !== tb) return tb - ta;
      return closeness(attractionBucket(b), preference) - closeness(attractionBucket(a), preference);
    });

    // 2. 预算过滤门票
    const affordable = ranked.filter(a => a.ticketPrice <= budget.daily * budget.ticketRatio);

    // 3. 取每天 2 个景点；同区域相邻，让每天行程更合理
    const picked = affordable.slice(0, days * 2).sort((a, b) => a.district.localeCompare(b.district));

    const result = buildDays(picked, req, data);
    return { req: { days, preference, budgetLevel: req.budget, theme }, days: result.days, totalBudget: result.totalBudget };
  }

  function buildDays(picked, req, data) {
    const days = req.days;
    const budget = BUDGET[req.budget] || BUDGET['舒适'];
    const dayPlans = [];
    let total = 0;
    for (let d = 0; d < days; d++) {
      const morning = picked[d * 2];
      if (!morning) break;
      const afternoon = picked[d * 2 + 1] || morning;
      const district = morning.district;
      const lunch = pickRestaurant(district, budget, data, null);
      const dinner = pickRestaurant(district, budget, data, lunch.id);
      const hotel = pickHotel(district, budget, data);
      const transport = transportFor(district);
      const heritage = (data.heritage || []).filter(h =>
        h.relatedAttractionId === morning.id || h.relatedAttractionId === afternoon.id
      );
      const dayBudget =
        (morning.ticketPrice + afternoon.ticketPrice) +
        lunch.avgPrice + dinner.avgPrice +
        hotel.pricePerNight + transport.cost;
      dayPlans.push({ dayIndex: d + 1, morning, afternoon, lunch, dinner, hotel, transport, heritage, dayBudget });
      total += dayBudget;
    }
    return { days: dayPlans, totalBudget: total };
  }

  function reorder(orderedAttractions, req, data) {
    const result = buildDays(orderedAttractions, req, data);
    return { req, days: result.days, totalBudget: result.totalBudget };
  }

  function getLiveStreams(attraction, preference, data, limit) {
    limit = limit || 4;
    return data.liveStreams
      .filter(s => s.attractionId === attraction.id)
      .map(s => ({ s, score: closeness(bucketOfType(s.type), preference) }))
      .sort((a, b) => (b.score - a.score) || (b.s.hot - a.s.hot))
      .slice(0, limit)
      .map(x => x.s);
  }

  return { generate, getLiveStreams, BUDGET, reorder };
})();
