/* BAN Weather — current conditions + forecast from Open-Meteo (no API key needed). */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const DEFAULT_CITY = { name: 'Bishkek', country: 'Kyrgyzstan', latitude: 42.8746, longitude: 74.5698 };

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  const NEW_YORK = { name: 'New York', admin1: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 };
  const qs = new URLSearchParams(location.search);
  // ?embed=1 — compact widget for other pages: always starts with New York,
  // search bar at the bottom, nothing is remembered between visits.
  const EMBED = qs.has('embed');
  const RU = qs.get('lang') === 'ru';
  const LOCALE = RU ? 'ru-RU' : 'en-US';
  const T = RU ? {
    loading: 'Загрузка…', failed: 'Не удалось загрузить погоду', failedLong: 'Не удалось загрузить погоду. Проверьте подключение и попробуйте ещё раз.',
    feels: 'Ощущается', hum: 'Влажность', wind: 'Ветер', pres: 'Давление', uv: 'УФ-индекс', sun: 'Восход / закат',
    next24: 'Ближайшие 24 часа', week: 'Прогноз на 7 дней', now: 'Сейчас', today: 'Сегодня', tomorrow: 'Завтра',
    hi: 'Макс', lo: 'Мин', kmh: 'км/ч', mph: 'миль/ч', hpa: 'гПа', uvl: ['Низкий', 'Умеренный', 'Высокий', 'Очень высокий'],
    notFound: 'Город не найден', searchDown: 'Поиск городов сейчас недоступен.', search: 'Найти город…', embedPh: 'Введите любой город, например Москва',
    show: 'Показать', locating: 'Определяем местоположение…', noGeo: 'Браузер не поддерживает геолокацию.',
    denied: 'Доступ к местоположению запрещён. Найдите город через поиск.', myLoc: 'Моё местоположение', switchTo: 'Переключить на',
    rain: 'осадки',
  } : {
    loading: 'Loading…', failed: 'Could not load weather', failedLong: 'Could not load weather data. Check your connection and try again.',
    feels: 'Feels like', hum: 'Humidity', wind: 'Wind', pres: 'Pressure', uv: 'UV index', sun: 'Sunrise / Sunset',
    next24: 'Next 24 hours', week: '7-day forecast', now: 'Now', today: 'Today', tomorrow: 'Tomorrow',
    hi: 'H', lo: 'L', kmh: 'km/h', mph: 'mph', hpa: 'hPa', uvl: ['Low', 'Moderate', 'High', 'Very high'],
    notFound: 'No cities found', searchDown: 'City search is unavailable right now.', search: 'Search city…', embedPh: 'Type any city, e.g. London',
    show: 'Show', locating: 'Finding your location…', noGeo: 'Geolocation is not supported by this browser.',
    denied: 'Location access was denied. Search for a city instead.', myLoc: 'My location', switchTo: 'Switch to',
    rain: 'rain',
  };
  if (RU) {
    document.documentElement.lang = 'ru';
    const labels = { feels: 'feels', hum: 'hum', wind: 'wind', pres: 'pres', uv: 'uv', sun: 'sun' };
    for (const [id, key] of Object.entries(labels)) $(id).previousElementSibling.textContent = T[key];
    const h2 = document.querySelectorAll('.card h2');
    h2[0].textContent = T.next24; h2[1].textContent = T.week;
    $('q').placeholder = T.search;
  }
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  let units = EMBED ? 'C' : store.get('ban-weather-units', 'C');
  if (RU) Object.assign(NEW_YORK, { name: 'Нью-Йорк', admin1: 'Нью-Йорк', country: 'США' });
  let place = EMBED ? NEW_YORK : store.get('ban-weather-place', DEFAULT_CITY);
  if (EMBED) {
    document.body.classList.add('embed');
    const bar = document.createElement('form');
    bar.className = 'embed-bar';
    bar.setAttribute('role', 'search');
    const search = document.querySelector('.search');
    const go = document.createElement('button');
    go.type = 'submit';
    go.className = 'go-btn';
    go.textContent = T.show;
    bar.append(search, go, $('units'));
    document.querySelector('.app').appendChild(bar);
    $('q').placeholder = T.embedPh;
  }

  /* ---------------- icons ---------------- */
  const S = {
    sun: '<g><circle cx="32" cy="32" r="11" fill="#FFD54F"/><g stroke="#FFD54F" stroke-width="3.5" stroke-linecap="round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="32" y1="9" x2="32" y2="15" transform="rotate(${a} 32 32)"/>`).join('') + '</g></g>',
    moon: '<path d="M40 12a20 20 0 1 0 12 30A17 17 0 0 1 40 12z" fill="#E3E9F7"/>',
    cloud: (c = '#ECEFF4', y = 0) => `<path transform="translate(0 ${y})" d="M20 50h26a11 11 0 0 0 1-22 15 15 0 0 0-28.6 4.5A9 9 0 0 0 20 50z" fill="${c}"/>`,
    rain: '<g stroke="#4FC3F7" stroke-width="3" stroke-linecap="round"><line x1="24" y1="52" x2="21" y2="60"/><line x1="33" y1="52" x2="30" y2="60"/><line x1="42" y1="52" x2="39" y2="60"/></g>',
    drizzle: '<g stroke="#81D4FA" stroke-width="3" stroke-linecap="round"><line x1="26" y1="53" x2="25" y2="57"/><line x1="38" y1="53" x2="37" y2="57"/></g>',
    snow: '<g fill="#FFFFFF"><circle cx="23" cy="56" r="2.6"/><circle cx="33" cy="59" r="2.6"/><circle cx="43" cy="56" r="2.6"/></g>',
    bolt: '<path d="M34 46l-8 12h7l-3 8 10-13h-7l3-7z" fill="#FFD54F"/>',
    fog: '<g stroke="#ECEFF4" stroke-width="3.5" stroke-linecap="round"><line x1="14" y1="40" x2="50" y2="40"/><line x1="18" y1="48" x2="46" y2="48"/><line x1="14" y1="56" x2="50" y2="56"/></g>',
  };
  const svg = (inner) => `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;

  function icon(kind, day = true) {
    const body = day ? S.sun : S.moon;
    const small = (s) => `<g transform="translate(-8 -8) scale(.8)">${s}</g>`;
    switch (kind) {
      case 'clear': return svg(body);
      case 'partly': return svg(small(body) + S.cloud('#F5F7FA', 4));
      case 'cloudy': return svg(S.cloud('#B0BEC5', -6) + S.cloud('#ECEFF4', 2));
      case 'fog': return svg(S.cloud('#CFD8DC', -10) + S.fog);
      case 'drizzle': return svg(S.cloud('#CFD8DC', -4) + S.drizzle);
      case 'rain': return svg(S.cloud('#B0BEC5', -4) + S.rain);
      case 'snow': return svg(S.cloud('#ECEFF4', -4) + S.snow);
      case 'storm': return svg(S.cloud('#78909C', -6) + S.bolt);
      default: return svg(S.cloud());
    }
  }

  /* WMO weather codes → description, icon kind, sky theme */
  const WMO = {
    0: ['Clear sky', 'clear'], 1: ['Mainly clear', 'partly'], 2: ['Partly cloudy', 'partly'], 3: ['Overcast', 'cloudy'],
    45: ['Fog', 'fog'], 48: ['Freezing fog', 'fog'],
    51: ['Light drizzle', 'drizzle'], 53: ['Drizzle', 'drizzle'], 55: ['Heavy drizzle', 'drizzle'],
    56: ['Freezing drizzle', 'drizzle'], 57: ['Freezing drizzle', 'drizzle'],
    61: ['Light rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
    66: ['Freezing rain', 'rain'], 67: ['Freezing rain', 'rain'],
    71: ['Light snow', 'snow'], 73: ['Snow', 'snow'], 75: ['Heavy snow', 'snow'], 77: ['Snow grains', 'snow'],
    80: ['Rain showers', 'rain'], 81: ['Rain showers', 'rain'], 82: ['Violent showers', 'rain'],
    85: ['Snow showers', 'snow'], 86: ['Heavy snow showers', 'snow'],
    95: ['Thunderstorm', 'storm'], 96: ['Thunderstorm with hail', 'storm'], 99: ['Thunderstorm with hail', 'storm'],
  };
  const WMO_RU = {
    0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно', 45: 'Туман', 48: 'Изморозь и туман',
    51: 'Слабая морось', 53: 'Морось', 55: 'Сильная морось', 56: 'Ледяная морось', 57: 'Ледяная морось',
    61: 'Небольшой дождь', 63: 'Дождь', 65: 'Сильный дождь', 66: 'Ледяной дождь', 67: 'Ледяной дождь',
    71: 'Небольшой снег', 73: 'Снег', 75: 'Сильный снег', 77: 'Снежная крупа', 80: 'Ливень', 81: 'Ливень', 82: 'Сильный ливень',
    85: 'Снегопад', 86: 'Сильный снегопад', 95: 'Гроза', 96: 'Гроза с градом', 99: 'Гроза с градом',
  };
  const wmo = (code) => {
    const [desc, kind] = WMO[code] || ['Unknown', 'cloudy'];
    return [RU ? (WMO_RU[code] || 'Нет данных') : desc, kind];
  };

  function skyFor(kind, isDay) {
    if (kind === 'clear' || kind === 'partly') return isDay ? 'clear-day' : 'clear-night';
    if (kind === 'cloudy') return isDay ? 'cloudy-day' : 'cloudy-night';
    if (kind === 'drizzle' || kind === 'rain') return 'rain';
    return kind; // snow, storm, fog
  }

  /* ---------------- helpers ---------------- */
  const hhmm = (iso) => iso.slice(11, 16);
  const dayName = (dateStr, i) => {
    if (i === 0) return T.today;
    if (i === 1) return T.tomorrow;
    const name = new Date(dateStr + 'T12:00:00').toLocaleDateString(LOCALE, { weekday: 'long' });
    return name.charAt(0).toUpperCase() + name.slice(1);
  };
  const shortDate = (dateStr) => new Date(dateStr + 'T12:00:00').toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' });
  const compass = (deg) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
  const r = Math.round;

  let errTimer;
  function showError(msg) {
    const el = $('error');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(errTimer);
    errTimer = setTimeout(() => (el.hidden = true), 5000);
  }

  async function getJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  /* ---------------- weather ---------------- */
  let reqId = 0;
  async function loadWeather(p) {
    const id = ++reqId; // only the newest request may draw (fast city or unit switches)
    place = p;
    if (!EMBED) store.set('ban-weather-place', p);
    $('city').textContent = p.name;
    $('meta').textContent = T.loading;
    document.querySelector('.app').classList.add('skeleton');

    const params = new URLSearchParams({
      latitude: p.latitude,
      longitude: p.longitude,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure',
      hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
      timezone: 'auto',
      forecast_days: '7',
    });
    if (units === 'F') { params.set('temperature_unit', 'fahrenheit'); params.set('wind_speed_unit', 'mph'); }

    try {
      const data = await getJSON(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (id === reqId) render(data, p);
    } catch (e) {
      if (id !== reqId) return;
      console.error(e);
      $('meta').textContent = T.failed;
      showError(T.failedLong);
    } finally {
      if (id === reqId) document.querySelector('.app').classList.remove('skeleton');
    }
  }

  function render(d, p) {
    const c = d.current;
    const [desc, kind] = wmo(c.weather_code);
    const isDay = c.is_day === 1;
    const deg = '°';
    const windUnit = units === 'F' ? T.mph : T.kmh;

    document.body.dataset.sky = skyFor(kind, isDay);
    document.title = `${r(c.temperature_2m)}${deg} ${p.name} · BAN Weather`;

    $('city').textContent = p.name;
    const localTime = new Date(c.time + ':00').toLocaleString(LOCALE, { weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    $('meta').textContent = [p.admin1, p.country].filter(Boolean).join(', ') + (p.country || p.admin1 ? ' · ' : '') + localTime;
    $('now-icon').innerHTML = icon(kind, isDay);
    $('temp').textContent = r(c.temperature_2m);
    $('unit').textContent = deg + units;
    $('desc').textContent = desc;
    $('hilo').textContent = `${T.hi}: ${r(d.daily.temperature_2m_max[0])}${deg}  ·  ${T.lo}: ${r(d.daily.temperature_2m_min[0])}${deg}`;
    $('feels').textContent = `${r(c.apparent_temperature)}${deg}`;
    $('hum').textContent = `${r(c.relative_humidity_2m)}%`;
    $('wind').textContent = `${r(c.wind_speed_10m)} ${windUnit} ${compass(c.wind_direction_10m)}`;
    $('pres').textContent = `${r(c.surface_pressure)} ${T.hpa}`;
    const uv = d.daily.uv_index_max[0];
    $('uv').textContent = uv == null ? '—' : `${uv.toFixed(1)} ${T.uvl[uv < 3 ? 0 : uv < 6 ? 1 : uv < 8 ? 2 : 3]}`;
    $('sun').textContent = `${hhmm(d.daily.sunrise[0])} / ${hhmm(d.daily.sunset[0])}`;

    // next 24 hours, starting from the current hour
    const nowHour = c.time.slice(0, 13);
    let start = d.hourly.time.findIndex((t) => t.slice(0, 13) >= nowHour);
    if (start < 0) start = 0;
    const hours = [];
    for (let i = start; i < Math.min(start + 24, d.hourly.time.length); i++) {
      const [, k] = wmo(d.hourly.weather_code[i]);
      const pp = d.hourly.precipitation_probability[i];
      hours.push(`<div class="hour${i === start ? ' now-h' : ''}">
        <div class="t">${i === start ? T.now : hhmm(d.hourly.time[i])}</div>
        ${icon(k, d.hourly.is_day[i] === 1)}
        <div class="v">${r(d.hourly.temperature_2m[i])}${deg}</div>
        <div class="p">${pp >= 20 ? pp + '%' : ''}</div>
      </div>`);
    }
    $('hours').innerHTML = hours.join('');
    $('hours').scrollLeft = 0;

    // 7 days with a temperature range bar
    const mins = d.daily.temperature_2m_min, maxs = d.daily.temperature_2m_max;
    const lo = Math.min(...mins), hi = Math.max(...maxs), span = Math.max(hi - lo, 1);
    $('days').innerHTML = d.daily.time.map((t, i) => {
      const [dd, k] = wmo(d.daily.weather_code[i]);
      const pp = d.daily.precipitation_probability_max[i];
      const left = ((mins[i] - lo) / span) * 100, width = ((maxs[i] - mins[i]) / span) * 100;
      return `<div class="day" title="${esc(dd)}">
        <div class="name">${dayName(t, i)}<small>${shortDate(t)}</small></div>
        ${icon(k, true)}
        <div class="lo">${r(mins[i])}${deg}</div>
        <div><div class="bar"><i style="left:${left}%;width:${Math.max(width, 4)}%"></i></div>
          <div class="p">${pp >= 20 ? `${T.rain} ${pp}%` : ''}</div></div>
        <div>${r(maxs[i])}${deg}</div>
      </div>`;
    }).join('');
  }

  /* ---------------- search ---------------- */
  const q = $('q'), list = $('suggest');
  let results = [], active = -1, debounce, lastQuery = '';

  function closeSuggest() { list.classList.remove('show'); active = -1; }

  async function search(term) {
    lastQuery = term;
    try {
      const data = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=6&language=${RU ? 'ru' : 'en'}&format=json`);
      if (term !== lastQuery) return; // a newer query is on the way
      results = data.results || [];
      active = -1;
      list.innerHTML = results.length
        ? results.map((p, i) => `<li role="option" data-i="${i}">${esc(p.name)}<small>${esc([p.admin1, p.country].filter(Boolean).join(', '))}</small></li>`).join('')
        : `<li class="muted">${T.notFound}</li>`;
      list.classList.add('show');
    } catch (e) {
      if (term === lastQuery) results = [];
      showError(T.searchDown);
    }
  }

  function choose(i) {
    const p = results[i];
    if (!p) return;
    q.value = '';
    q.blur();
    closeSuggest();
    loadWeather({ name: p.name, admin1: p.admin1, country: p.country, latitude: p.latitude, longitude: p.longitude });
  }

  q.addEventListener('input', () => {
    clearTimeout(debounce);
    // old suggestions belong to the old text: drop them so Enter cannot pick them
    results = []; list.innerHTML = ''; lastQuery = '';
    const term = q.value.trim();
    if (term.length < 2) { closeSuggest(); return; }
    debounce = setTimeout(() => search(term), 250);
  });
  q.addEventListener('keydown', (e) => {
    const items = [...list.querySelectorAll('li[data-i]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.classList.toggle('active', i === active));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items.length) choose(active >= 0 ? active : 0);
      else if (q.value.trim().length >= 2) search(q.value.trim()).then(() => { if (results.length) choose(0); });
    } else if (e.key === 'Escape') {
      closeSuggest();
    }
  });
  list.addEventListener('mousedown', (e) => {
    const li = e.target.closest('li[data-i]');
    if (li) { e.preventDefault(); choose(+li.dataset.i); }
  });
  q.addEventListener('blur', () => setTimeout(closeSuggest, 150));

  // embed bar "Show" button: pick the highlighted / first suggestion, or search right away
  document.querySelector('.embed-bar')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const term = q.value.trim();
    if (term.length < 2) { q.focus(); return; }
    const items = list.querySelectorAll('li[data-i]');
    if (items.length && list.classList.contains('show')) { choose(active >= 0 ? active : 0); return; }
    await search(term);
    if (results.length) choose(0);
  });

  /* ---------------- location & units ---------------- */
  $('locate').addEventListener('click', () => {
    if (!navigator.geolocation) { showError(T.noGeo); return; }
    $('meta').textContent = T.locating;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      let name = T.myLoc, country = '', admin1 = '';
      try {
        const g = await getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=${RU ? 'ru' : 'en'}`);
        name = g.city || g.locality || name;
        country = g.countryName || '';
        admin1 = g.principalSubdivision || '';
      } catch (e) { /* keep generic name */ }
      loadWeather({ name, admin1, country, latitude, longitude });
    }, () => {
      $('meta').textContent = '';
      showError(T.denied);
      loadWeather(place);
    }, { timeout: 10000 });
  });

  function syncUnitsButton() { $('units').textContent = units === 'C' ? '°F' : '°C'; $('units').title = `${T.switchTo} °${units === 'C' ? 'F' : 'C'}`; }
  $('units').addEventListener('click', () => {
    units = units === 'C' ? 'F' : 'C';
    if (!EMBED) store.set('ban-weather-units', units);
    syncUnitsButton();
    loadWeather(place);
  });

  /* ---------------- start ---------------- */
  syncUnitsButton();
  if (qs.get('city')) {
    q.value = qs.get('city');
    search(qs.get('city')).then(() => { if (results.length) choose(0); else loadWeather(place); });
  } else {
    loadWeather(place);
  }
})();
