const T = {
  uk: {
    brand:'Коаліція Укриттів',
    nav_memo:'Меморандум',
    nav_docs:'Документи',
    data_error: 'Не вдалося завантажити дані Google-таблиці. Перевірте з’єднання та повторіть спробу.',
    data_loading: 'Завантаження даних…',
    data_empty: 'Немає даних у таблиці.',
    data_file_error: 'Не вдалося завантажити Google-таблицю. Відкрийте сайт через Live Server у VS Code, а не напряму як файл.',
    members_title:'Члени Коаліції:',
    total:'Всього:',
    news_title:'Основні події Коаліції',
    dd_memo_ua:'Меморандум (УКР)',
    dd_memo_en:'Memorandum (ENG)',
    dd_gen_ua:'Загальна інформація (УКР)',
    dd_gen_en:'General information (ENG)',
    dd_algo_ua:'Алгоритми (УКР)',
    dd_algo_en:'Algorithms (ENG)',
    dd_protocols:'протоколи',
    dd_gb:'Керівна рада',
    dd_sg:'Наглядова група',
    dd_psg:'Група з відбору проєктів',
    dd_protocol:'Протокол',
    dd_protocol_loading:'Завантаження протоколів…',
    dd_protocol_empty:'Протоколів ще немає',
    dd_protocol_error:'Не вдалося завантажити протоколи',
    dd_gen:'Загальна інформація',
    dd_algo:'Алгоритми опрацювання проєктів',
  },
  en: {
    brand:'Shelter Coalition',
    nav_memo:'Memorandum',
    nav_docs:'Documents',
    data_error: 'Unable to load Google Sheets data. Check your connection and try again.',
    data_loading: 'Loading data…',
    data_empty: 'No data in the sheet.',
    data_file_error: 'Unable to load Google Sheets. Open the site using Live Server in VS Code instead of opening the file directly.',
    members_title:'Coalition members:',
    total:'Total:',
    news_title:'Key Coalition events',
    dd_memo_ua:'Memorandum (UKR)',
    dd_memo_en:'Memorandum (ENG)',
    dd_gen_ua:'General information (UKR)',
    dd_gen_en:'General information (ENG)',
    dd_algo_ua:'Algorithms (UKR)',
    dd_algo_en:'Algorithms (ENG)',
    dd_protocols:'protocols',
    dd_gb:'Governing Board',
    dd_sg:'Steering Group',
    dd_psg:'Project Selection Group',
    dd_protocol:'Protocol',
    dd_protocol_loading:'Loading protocols…',
    dd_protocol_empty:'No protocols yet',
    dd_protocol_error:'Unable to load protocols',
    dd_gen:'General information',
    dd_algo:'Project processing algorithms',
  },
};

let currentLang = 'uk';

function applyLang(lang) {
  const t = T[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key] === undefined) return;
    if (el.classList.contains('nav-dd-btn')) {
      el.textContent = t[key] + ' ▾';
    } else {
      el.textContent = t[key];
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t[key] !== undefined) el.placeholder = t[key];
  });
  document.documentElement.lang = lang;
}

function setLanguage(lang) {
  currentLang = lang;
  applyLang(lang);
  renderMembers();
  renderTimeline();
  renderProtocolDocuments();
  renderDashboard();
  updateDeepStateTooltips(lang);
  if (lang === 'en') englishTileLayer.addTo(map);
  else englishTileLayer.remove();
}

document.getElementById('lang-toggle').addEventListener('click', () => {
  setLanguage(currentLang === 'uk' ? 'en' : 'uk');
});

const DS_TILES = {
  uk: 'https://st1.deepstatemap.live/styles/DSUkraineUk/{z}/{x}/{y}.png',
  en: 'https://st1.deepstatemap.live/styles/DSUkraineEn/{z}/{x}/{y}.png',
};

const map = L.map('map', { center: [48.5, 35.0], zoom: 5.5, zoomSnap: 0.5, maxZoom: 14 });

L.tileLayer(DS_TILES.uk, {
  attribution: '&copy; <a href="https://deepstatemap.live">DeepState</a>',
  maxZoom: 14,
  zIndex: 1,
}).addTo(map);

// Keep the base map visible while localized tiles load or fail individually.
const englishTileLayer = L.tileLayer(DS_TILES.en, { maxZoom: 14, zIndex: 2 });

setTimeout(() => map.invalidateSize(), 250);

let deepStateLayer = null;

function updateDeepStateTooltips(lang) {
  if (!deepStateLayer) return;
  deepStateLayer.eachLayer(layer => {
    const raw = layer.feature?.properties?.name;
    if (!raw) return;
    const parts = raw.split(' /// ');
    const name = (lang === 'en' ? (parts[1] || parts[0]) : parts[0]).trim();
    layer.bindTooltip(name, { sticky: true, className: 'occ-tooltip' });
  });
}

fetch('https://deepstatemap.live/api/history/last')
  .then(r => r.json())
  .then(data => {
    if (!data.map) return;
    deepStateLayer = L.geoJSON(data.map, {
      filter: feature => feature.geometry.type !== 'Point' && feature.geometry.type !== 'MultiPoint',
      pointToLayer: () => null,
      style: feature => ({
        color:       feature.properties.stroke              || '#a52714',
        weight:      feature.properties['stroke-width']     ?? 1,
        opacity:     feature.properties['stroke-opacity']   ?? 1,
        fillColor:   feature.properties.fill                || '#a52714',
        fillOpacity: feature.properties['fill-opacity']     ?? 0.35,
      }),
      onEachFeature: (feature, layer) => {
        const raw = feature.properties.name;
        if (raw) {
          const parts = raw.split(' /// ');
          const name = (currentLang === 'en' ? (parts[1] || parts[0]) : parts[0]).trim();
          layer.bindTooltip(name, { sticky: true, className: 'occ-tooltip' });
        }
      }
    }).addTo(map);
  })
  .catch(e => console.warn('DeepState fetch failed', e));

function initDropdown(btnId, menuId) {
  const btn  = document.getElementById(btnId);
  const menu = document.getElementById(menuId);
  btn.addEventListener('click', e => {
    e.stopPropagation();
    document.querySelectorAll('.nav-dropdown').forEach(m => m !== menu && m.classList.remove('open'));
    menu.classList.toggle('open');
  });
}
initDropdown('memo-btn', 'memo-menu');
initDropdown('docs-btn', 'docs-menu');
['docs', 'memo'].forEach(menu => document.getElementById(`${menu}-btn`).addEventListener('click', () => {
  if (document.getElementById(`${menu}-menu`).classList.contains('open')) loadProtocolDocuments();
}));
document.getElementById('docs-menu').addEventListener('click', e => {
  if (e.target.closest('button.dd-has-sub')) e.stopPropagation();
});
document.addEventListener('click', () => document.querySelectorAll('.nav-dropdown').forEach(m => m.classList.remove('open')));

const SHEET_ID = '1m_63cNCPGooBCYKtfwWZI7RCaF9vcQT2UBLP4EjIVqc';

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (inQ) {
      if (c === '"' && n === '"') { field += '"'; i++; }
      else if (c === '"') inQ = false;
      else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && n === '\n') i++;
        row.push(field); field = '';
        rows.push([...row]); row = [];
      } else field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const hdrs = rows[0] || [];
  const records = rows.slice(1)
    .filter(r => r.some(v => v.trim()))
    .map(r => Object.fromEntries(hdrs.map((h, i) => [h.trim(), (r[i] || '').trim()])));
  records.headers = hdrs.map(header => header.trim());
  return records;
}

async function fetchSheet(source, options) {
  const selector = /^\d+$/.test(source) ? `gid=${source}` : `sheet=${encodeURIComponent(source)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&${selector}`, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`Sheet ${source}: HTTP ${res.status}`);
    const text = await res.text();
    if (/^\s*</.test(text)) throw new Error(`Sheet ${source}: received HTML instead of CSV`);
    return parseCSV(text);
  } finally {
    clearTimeout(timeout);
  }
}

const PROTOCOL_SOURCES = [
  { containerId: 'gb-docs-menu', column: 'gbLinkToFolder' },
  { containerId: 'sg-docs-menu', column: 'sgLinkToFolder' },
  { containerId: 'psg-docs-menu', column: 'psgLinkToFolder' },
];
// The algorithm column stores the Ukrainian link first, then the English link.
const HEADER_LINKS = [
  ['dd_memo_ua', 'memorandumLinkUA', 0], ['dd_memo_en', 'memorandumLinkENG', 0],
  ['dd_gen_ua', 'generalInfoUA', 0], ['dd_gen_en', 'generalInfoENG', 0],
  ['dd_algo_ua', 'algorithmOpracProjects', 0], ['dd_algo_en', 'algorithmOpracProjects', 1],
];
let protocolDocuments = null;
let protocolLoadPromise = null;
let protocolLoadError = false;

function renderHeaderLinks(rows) {
  HEADER_LINKS.forEach(([key, column, index]) => {
    const link = document.querySelector(`a[data-i18n="${key}"]`);
    const url = getProtocolLinks([rows[index] || {}], column)[0];
    if (url) {
      link.href = url;
      link.removeAttribute('aria-disabled');
      link.removeAttribute('tabindex');
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('tabindex', '-1');
    }
  });
}

function getProtocolLinks(rows, column) {
  return rows.map(row => String(row[column] ?? '').trim()).filter(value => {
    if (!value) return false;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  });
}

function renderProtocolDocuments() {
  const t = T[currentLang];
  PROTOCOL_SOURCES.forEach(({ containerId, column }) => {
    const container = document.getElementById(containerId);
    const links = protocolDocuments?.[column] || [];
    container.replaceChildren();
    if (!links.length) {
      const message = document.createElement('span');
      message.className = 'dd-item dd-muted';
      message.setAttribute('role', 'status');
      message.textContent = protocolDocuments === null
        ? (protocolLoadError ? t.dd_protocol_error : t.dd_protocol_loading)
        : t.dd_protocol_empty;
      container.append(message);
      return;
    }
    links.forEach((url, index) => {
      const link = document.createElement('a');
      link.className = 'dd-item';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = `${t.dd_protocol} ${index + 1}`;
      container.append(link);
    });
  });
}

async function loadProtocolDocuments() {
  if (protocolLoadPromise) return protocolLoadPromise;
  protocolLoadError = false;
  if (protocolDocuments === null) renderProtocolDocuments();
  protocolLoadPromise = (async () => {
    try {
      // gid=0 is the header sheet. Refresh on menu opening to pick up new rows.
      const rows = await readSource('0', [...PROTOCOL_SOURCES.map(({ column }) => column), ...HEADER_LINKS.map(([, column]) => column)]);
      renderHeaderLinks(rows);
      const documents = Object.fromEntries(PROTOCOL_SOURCES.map(({ column }) => [column, getProtocolLinks(rows, column)]));
      if (JSON.stringify(documents) !== JSON.stringify(protocolDocuments)) {
        protocolDocuments = documents;
        renderProtocolDocuments();
      }
    } catch (error) {
      protocolLoadError = true;
      protocolDocuments = null;
      renderHeaderLinks([]);
      renderProtocolDocuments();
      console.warn('Protocol documents fetch failed:', error);
    } finally {
      protocolLoadPromise = null;
    }
  })();
  return protocolLoadPromise;
}


function parseSheetNumber(value) {
  const normalized = String(value ?? '').replace(/\s/g, '').replace(',', '.');
  if (!normalized) return null;
  const number = Number(normalized);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

const TIMELINE_DATA = { uk: [], en: [] };
let membersData = [];
let organizationsData = [];
const dataStates = {
  timeline: { uk: 'loading', en: 'loading' }, members: 'loading', organizations: 'loading',
  pooled: { uk: 'loading', en: 'loading' }, partners: { uk: 'loading', en: 'loading' },
  contributions: 'loading',
};

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function dataMessage(state) {
  const t = T[currentLang];
  return state === 'error' ? (location.protocol === 'file:' ? t.data_file_error : t.data_error)
    : state === 'loading' ? t.data_loading : t.data_empty;
}

const dashboardSnapshot = globalThis.shelterDashboardSnapshot?.sheets || {};
let preferSnapshot = true;

async function readSource(id, columns) {
  const cached = dashboardSnapshot[id];
  const cachedRows = cached && columns.every(column => cached.headers.includes(column)) ? cached.rows : null;
  if (preferSnapshot && cachedRows) return cachedRows;
  try {
    const rows = await fetchSheet(id, { cache: 'no-store' });
    if (!columns.every(column => rows.headers.includes(column))) throw new Error(`Unexpected columns in sheet ${id}`);
    return rows;
  } catch (error) {
    if (cachedRows) {
      console.warn(`Using dashboard snapshot for sheet ${id}:`, error);
      return cachedRows;
    }
    throw error;
  }
}

async function loadLanguageRows(block, target, loadRows, render) {
  await Promise.allSettled(['uk', 'en'].map(async lang => {
    try {
      target[lang] = await loadRows(lang);
      dataStates[block][lang] = 'ready';
    } catch (error) {
      target[lang] = [];
      dataStates[block][lang] = 'error';
      console.error(`${block} (${lang}):`, error);
    }
    if (lang === currentLang) render();
  }));
}

async function loadMembers() {
  await Promise.allSettled([
    (async () => {
      try {
        membersData = (await readSource('208691322', ['codAlpha2', 'countryNameOffcialUA', 'countryNameOffcialENG']))
          .filter(row => row.countryNameOffcialUA || row.countryNameOffcialENG || row.countryNameShortUA || row.countryNameShortENG)
          .map(row => ({country:row.countryNameOffcialUA || row.countryNameShortUA || '', countryEn:row.countryNameOffcialENG || row.countryNameShortENG || '', code:row.codAlpha2.toLowerCase()}));
        dataStates.members = 'ready';
      } catch (error) { membersData = []; dataStates.members = 'error'; console.error('Members fetch error:', error); }
    })(),
    (async () => {
      try {
        organizationsData = (await readSource('1785694154', ['logoLink', 'organizationsUA', 'organizationsENG']))
          .filter(row => row.organizationsUA || row.organizationsENG)
          .map(row => ({nameUA:row.organizationsUA, nameEN:row.organizationsENG, logo:row.logoLink}));
        dataStates.organizations = 'ready';
      } catch (error) { organizationsData = []; dataStates.organizations = 'error'; console.error('Organizations fetch error:', error); }
    })(),
  ]);
  renderMembers();
}

function renderMembers() {
  const ready = dataStates.members === 'ready' && dataStates.organizations === 'ready';
  document.getElementById('mem-cnt').textContent = ready ? membersData.length + organizationsData.length : '—';
  const container = document.getElementById('flags-row');
  if (!ready) {
    container.innerHTML = `<p class="ph">${escapeHTML(dataMessage([dataStates.members, dataStates.organizations].includes('error') ? 'error' : 'loading'))}</p>`;
    return;
  }
  const nameOf = member => currentLang === 'en' ? member.countryEn.replace(/^the\s+/i, '') : member.country;
  const countryCells = member => member
    ? `<td class="mem-flag">${/^[a-z]{2}$/.test(member.code) ? `<img src="assets/flags/${member.code}.png" alt="${escapeHTML(nameOf(member))}">` : ''}</td><td class="mem-name">${escapeHTML(nameOf(member))}</td>`
    : '<td colspan="2"></td>';
  const organizationRow = organization => {
    const name = currentLang === 'en' ? organization.nameEN : organization.nameUA;
    const isFlag = organization.nameUA === 'Представництво ЄС';
    const logo = getProtocolLinks([{logo:organization.logo}], 'logo')[0]
      || (organization.nameEN === 'United Nations Office for Project Services' ? 'assets/unops-logo.png' : '');
    return `<tr><td class="${isFlag ? 'mem-flag' : 'repr-logo-cell'}">${logo ? `<img src="${escapeHTML(logo)}" alt="${escapeHTML(name)}" class="${isFlag ? 'mem-country-flag' : 'repr-logo'}">` : ''}</td><td class="mem-name" colspan="3">${escapeHTML(name)}</td></tr>`;
  };
  const rows = [];
  for (let i = 0; i < membersData.length; i += 2) {
    rows.push(`<tr>${countryCells(membersData[i])}${countryCells(membersData[i + 1])}</tr>`);
    if (i === 0 && organizationsData.length) rows.push(organizationRow(organizationsData[0]));
  }
  organizationsData.slice(membersData.length ? 1 : 0).forEach(organization => rows.push(organizationRow(organization)));
  container.innerHTML = rows.length ? `<table class="mem-tbl">${rows.join('')}</table>` : `<p class="ph">${escapeHTML(dataMessage('empty'))}</p>`;
  container.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.hidden = true; }));
}

const timelineList = document.getElementById('news');
const timelineResizeObserver = new ResizeObserver(() => {
  const [first, second] = timelineList.children;
  if (second) {
    const height = second.getBoundingClientRect().bottom - first.getBoundingClientRect().top;
    timelineList.style.maxHeight = height + 'px';
  }
});

async function loadTimeline() {
  const sources = { uk: '558290384', en: '1135787459' };
  await loadLanguageRows('timeline', TIMELINE_DATA, async lang => {
    const rows = await readSource(sources[lang], ['dataPodii', 'korotkaNazvaPodii', 'dvaRyadkiOpisu']);
    return rows.filter(row => row.dataPodii || row.korotkaNazvaPodii || row.dvaRyadkiOpisu)
      .map(row => ({ date: row.dataPodii, title: row.korotkaNazvaPodii, desc: row.dvaRyadkiOpisu }));
  }, renderTimeline);
}

function renderTimeline() {
  const data = TIMELINE_DATA[currentLang];
  timelineResizeObserver.disconnect();
  timelineList.innerHTML = data.map(item =>
    `<div class="ni"><span class="nd">${escapeHTML(item.date)}</span><div class="nb"><b class="nt">${escapeHTML(item.title)}</b>${item.desc ? `<p class="ndesc">${escapeHTML(item.desc)}</p>` : ''}</div></div>`
  ).join('') || `<p class="ph">${escapeHTML(dataMessage(dataStates.timeline[currentLang]))}</p>`;
  if (data.length > 2) {
    Array.from(timelineList.children).slice(0, 2).forEach(item => timelineResizeObserver.observe(item, { box: 'border-box' }));
  } else {
    timelineList.style.maxHeight = '';
  }
}

const FILTERS = {
  work: {
    labels: ['Вид робіт', 'Type of works'], field: 'vydRobit', options: {
      new: ['Нове будівництво', 'New construction'],
      repairs: ['Капітальний ремонт', 'Major repairs'],
      reconstruction: ['Реконструкція', 'Reconstruction'],
      other: ['Інше', 'Other', 'Реставрація', 'Restoration', 'Others (e.g. arrangement)'],
    },
  },
  sphere: {
    labels: ['Сфери суспільного життя', 'Spheres of public life'], field: 'sferaSuspJittya', options: {
      education: ['Освіта', 'Education'],
      healthcare: ['Охорона здоров’я', 'Healthcare'],
      public: ['Публічного доступу', 'Public access'],
    },
  },
  object: {
    labels: ['Вид об’єктів', 'Type of object'], field: 'vidObjecta', options: {
      shelter: ['Сховища', 'Shelters', 'Сховище', 'Shelter'],
      radiation: ['Протирадіаційні укриття', 'Antiradiation shelters', 'Протирадіаційне укриття', 'Antiradiation shelter'],
      dualShelter: ['СПП-сховище', 'Dual-use (shelter)',
        'Споруда подвійного призначення із захисними властивостями сховища',
        'Dual-use structures with protective properties of shelter',
        'Dual-use structures with protective properties of shelters'],
      dualRadiation: ['СПП-ПРУ', 'Dual-use (antiradiation shelter)',
        'Споруда подвійного призначення із захисними властивостями протирадіаційного укриття',
        'Dual-use structures with protective properties of antiradiation shelter',
        'Dual-use structures with protective properties of antiradiation shelters'],
      mobile: ['Первинні (мобільні) укриття', 'Primary (mobile) shelters'],
      simple: ['Найпростіші укриття', 'Simple design structures'],
    },
  },
  status: {
    labels: ['Стан проєкту', 'Project status'], field: 'stanProjectu', options: {
      progress: ['В процесі', 'In progress', ''],
      completed: ['Завершено', 'Completed'],
    },
  },
};

const LAYERS = {
  pooled: ['Спільний фонд Коаліції', 'Coalition Pooled Fund'],
  partners: ['Проєкти учасників Коаліції', 'Coalition members’ projects'],
  pillar: ['Проєкти Pillar I Ukraine Facility', 'Pillar I Ukraine Facility projects'],
};

const COUNTRIES = {
  urcs: ['ТЧХУ', 'URCS'], ch: ['Швейцарія', 'Switzerland'], sk: ['Словаччина', 'Slovakia'],
  be: ['Бельгія', 'Belgium'], lt: ['Литва', 'Lithuania'], lv: ['Латвія', 'Latvia'],
  at: ['Австрія', 'Austria'], cz: ['Чехія', 'Czechia'],
};

Object.assign(T.uk, {
  contributions: 'Внески', contribution_title: 'Внески до спільного фонду', close_contributions: 'Закрити внески',
  map_settings: 'Налаштування карти', countries: 'Країни та організації', soon: 'Незабаром',
  approximate: 'Розташування укриттів на карті є орієнтовним. Це зроблено з міркувань безпеки.', map_count: count => `На карті: ${count} об.`,
  summary: 'Підсумки проєктів', funded: 'профінансовано проєктів', raised: 'млн євро залучено Коаліцією',
  places: 'місць в укриттях, які буде створено', projects: 'проєктів',
  cost: 'млн євро вартість проєктів, які фінансують партнери',
  done: 'Вже реалізовано', completed: 'проєкти реалізовано (партнерські)',
  operational: 'місць в укриттях, введених в експлуатацію', capacity: 'Місткість', partner: 'Партнер',
});
Object.assign(T.en, {
  contributions: 'Contributions', contribution_title: 'Contributions to the pooled fund', close_contributions: 'Close contributions',
  map_settings: 'Map settings', countries: 'Countries and organizations', soon: 'Coming soon',
  approximate: 'Shelter locations on the map are approximate, for security reasons.', map_count: count => `On the map: ${count} objects`,
  summary: 'Project summary', funded: 'projects funded', raised: 'EUR million raised',
  places: 'shelter places to be created', projects: 'projects',
  cost: 'EUR million cost of projects funded by partners',
  done: 'Already completed', completed: 'projects completed (partner)',
  operational: 'shelter places put into operation', capacity: 'Capacity', partner: 'Partner',
});

const POOLED_DATA = { uk: [], en: [] };
const PARTNER_DATA = { uk: [], en: [] };
const enabledLayers = { pooled: true, partners: true };
const selected = { work: new Set(), sphere: new Set(), object: new Set(), status: new Set(), country: new Set() };
let contributionRows = [];
let contributionCountries = new Map();
let contributionsOpen = false;

function createClusteredLayer(className) {
  return (L.markerClusterGroup?.({
    maxClusterRadius: 35,
    showCoverageOnHover: false,
    iconCreateFunction: cluster => L.divIcon({
      className: 'cluster-icon ' + className, iconSize: [30, 30],
      html: `<span>${cluster.getChildCount()}</span>`,
    }),
  }) || L.layerGroup()).addTo(map);
}

const pooledMarkers = createClusteredLayer('pooled-cluster');
const partnerMarkers = createClusteredLayer('partner-cluster');
const pooledIcon = L.divIcon({ className: 'pooled-icon', iconSize: [12, 12] });
const partnerIcon = L.divIcon({ className: 'partner-icon', iconSize: [14, 14] });

function localized(labels) {
  return labels[currentLang === 'en' ? 1 : 0];
}

function formatNumber(value, maximumFractionDigits = 0) {
  return value == null ? '—' : value.toLocaleString(localized(['uk-UA', 'en-GB']), { maximumFractionDigits });
}

function normalizedLabel(value) {
  return (value || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}

function optionKey(options, value) {
  const key = normalizedLabel(value);
  return Object.keys(options).find(id => options[id].some(alias => normalizedLabel(alias) === key));
}

function coordinate(value, limit) {
  if (!value) return null;
  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) && Math.abs(number) <= limit ? number : null;
}

function normalizeProject(row) {
  const filters = Object.fromEntries(Object.entries(FILTERS).map(([group, { field, options }]) =>
    [group, optionKey(options, row[field])]));
  return {
    filters,
    lat: coordinate(row.latitude, 90),
    lng: coordinate(row.longitude, 180),
    country: optionKey(COUNTRIES, row.partnerCountry) || row.partnerCountry,
    partner: row.partner || row.partnerCountry,
    location: [row.settlement, row.region].filter(Boolean).join(', '),
    capacity: parseSheetNumber(row.mistkistb),
    cost: parseSheetNumber(row.vartistb),
  };
}

function renderMapControls() {
  const t = T[currentLang];
  const state = name => dataStates[name][currentLang];
  const layers = { pooled: POOLED_DATA[currentLang], partners: PARTNER_DATA[currentLang] };
  document.getElementById('map-layers').innerHTML = Object.entries(LAYERS).map(([key, labels]) => {
    const active = key !== 'pillar';
    return `<label class="map-chip ${active ? '' : 'map-chip-disabled'}">
      <input type="checkbox" data-layer="${key}" ${active ? (enabledLayers[key] ? 'checked' : '') : 'disabled'}>
      <span class="map-symbol ${key}" aria-hidden="true"></span>
      <span>${localized(labels)}</span>
      ${active ? `<b>${formatNumber(state(key) === 'ready' ? layers[key].length : null)}</b>` : `<small>${t.soon}</small>`}
    </label>`;
  }).join('');

  const counts = new Map();
  for (const { country } of layers.partners) {
    if (country) counts.set(country, (counts.get(country) || 0) + 1);
  }
  const countries = [...counts].sort(([a, countA], [b, countB]) =>
    countB - countA || (COUNTRIES[a] ? localized(COUNTRIES[a]) : a).localeCompare(COUNTRIES[b] ? localized(COUNTRIES[b]) : b));
  document.getElementById('map-countries').innerHTML = countries.map(([key, count]) => {
    const known = Object.hasOwn(COUNTRIES, key);
    const name = known ? localized(COUNTRIES[key]) : key;
    const flag = key === 'urcs' ? '<span class="urcs-flag" aria-hidden="true">✚</span>'
      : known ? `<img src="assets/flags/${key}.png" alt="">` : '';
    return `<label class="map-chip"><input type="checkbox" data-group="country" value="${escapeHTML(key)}"
      ${selected.country.has(key) ? 'checked' : ''}>${flag}<span>${escapeHTML(name)}</span><small>${formatNumber(count)}</small></label>`;
  }).join('');

  document.getElementById('map-filters').innerHTML = Object.entries(FILTERS).map(([group, { labels, options }]) =>
    `<fieldset class="mfcol"><legend>${localized(labels)}</legend>${Object.entries(options).map(([id, names]) =>
      `<label class="mfl"><input type="checkbox" data-group="${group}" value="${id}" ${selected[group].has(id) ? 'checked' : ''}> <span>${localized(names)}</span></label>`
    ).join('')}</fieldset>`
  ).join('');

  document.getElementById('map-legend').innerHTML = Object.entries(LAYERS).map(([key, labels]) =>
    `<div><span class="map-symbol ${key}" aria-hidden="true"></span>${localized(labels)}${key === 'pillar' ? ` (${t.soon})` : ''}</div>`
  ).join('');
  document.getElementById('map-location-note').textContent = t.approximate;
}

function matchesFilters(project, layer) {
  return enabledLayers[layer]
    && Object.keys(FILTERS).every(group => !selected[group].size || selected[group].has(project.filters[group]))
    && (layer !== 'partners' || !selected.country.size || selected.country.has(project.country));
}

function projectPopup(project, layer) {
  const t = T[currentLang];
  const object = FILTERS.object.options[project.filters.object];
  const title = project.location || (object ? localized(object) : localized(LAYERS[layer]));
  const details = [
    [t.partner, project.partner],
    ...Object.entries(FILTERS).map(([group, { labels, options }]) => {
      const value = options[project.filters[group]];
      return [localized(labels), value ? localized(value) : ''];
    }),
    [t.capacity, formatNumber(project.capacity)],
  ];
  return `<strong>${escapeHTML(title)}</strong><dl class="project-details">${details.filter(([, value]) => value)
    .map(([label, value]) => `<dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd>`).join('')}</dl>`;
}

function renderMapMarkers() {
  let visible = 0;
  for (const [layer, projects, markers, icon] of [
    ['pooled', POOLED_DATA[currentLang], pooledMarkers, pooledIcon],
    ['partners', PARTNER_DATA[currentLang], partnerMarkers, partnerIcon],
  ]) {
    markers.clearLayers();
    for (const project of projects) {
      if (project.lat == null || project.lng == null || !matchesFilters(project, layer)) continue;
      const marker = L.marker([project.lat, project.lng], {
        icon, title: project.location || localized(LAYERS[layer]),
      });
      markers.addLayer(marker.bindPopup(projectPopup(project, layer)));
      visible++;
    }
  }

  const states = ['pooled', 'partners'].map(layer => dataStates[layer][currentLang]);
  const count = states.includes('ready') ? visible : null;
  document.getElementById('obj-total').textContent = T[currentLang].map_count(formatNumber(count));
  const status = document.getElementById('map-status');
  const pending = states.includes('error') ? 'error' : states.includes('loading') ? 'loading' : null;
  status.hidden = !pending;
  status.textContent = pending ? dataMessage(pending) : '';
}

function formatContribution(amount) {
  return amount >= 1e6
    ? formatNumber(amount / 1e6, 2) + localized([' млн', 'M'])
    : formatNumber(amount / 1e3, 3) + localized([' тис.', 'K']);
}

function renderContributions() {
  const t = T[currentLang];
  const groups = new Map();
  let largest = 0;
  for (const row of contributionRows) {
    if (!groups.has(row.channelEN)) {
      groups.set(row.channelEN, { label: [row.channelUA || row.channelEN, row.channelEN], order: row.order, rows: [] });
    }
    const group = groups.get(row.channelEN);
    group.order = Math.min(group.order, row.order);
    group.rows.push(row);
    largest = Math.max(largest, row.amount);
  }
  const chart = [...groups.values()].sort((a, b) => a.order - b.order).map(group => `
    <div class="contribution-channel">
      <h4>${escapeHTML(localized(group.label))}</h4>
      ${group.rows.sort((a, b) => b.amount - a.amount).map(({ code, amount }) => {
        const country = contributionCountries.get(code);
        const name = (country && localized(country)) || code;
        const flag = country && /^[A-Z]{2}$/.test(code)
          ? String.fromCodePoint(...Array.from(code, letter => 0x1f1e6 + letter.charCodeAt(0) - 65))
          : '';
        const exact = '€' + formatNumber(amount, 20).replace(/\u00a0/g, ' ');
        return `<div class="contribution-row">
          <span class="contribution-country"><span aria-hidden="true">${flag}</span>${escapeHTML(name)}</span>
          <span class="contribution-track" title="${exact}"><span class="contribution-bar" style="width:${largest ? amount / largest * 100 : 0}%"></span></span>
          <b title="${exact}" aria-label="${exact}">${formatContribution(amount)}</b>
        </div>`;
      }).join('')}
    </div>`).join('');
  return `<section class="contributions-panel" id="contributions-panel" aria-labelledby="contributions-title" ${contributionsOpen ? '' : 'hidden'}>
    <div class="contributions-heading">
      <h3 id="contributions-title">${t.contribution_title}</h3>
      <button type="button" id="contributions-close" aria-label="${t.close_contributions}">×</button>
    </div>
    ${chart || `<p class="data-status" role="status">${escapeHTML(dataMessage(dataStates.contributions))}</p>`}
  </section>`;
}

function renderSummary() {
  const t = T[currentLang];
  const pool = POOLED_DATA[currentLang];
  const partners = PARTNER_DATA[currentLang];
  const completed = partners.filter(project => project.filters.status === 'completed');
  const sum = (projects, field) => projects.reduce((total, project) => total + (project[field] ?? 0), 0);
  const value = (layer, number) => dataStates[layer][currentLang] === 'ready' ? number : null;
  const raised = dataStates.contributions === 'ready'
    ? contributionRows.reduce((total, row) => total + row.amount, 0) / 1e6 : null;
  const groups = [
    [localized(LAYERS.pooled), [[t.funded, value('pooled', pool.length)], [t.raised, raised], [t.places, value('pooled', sum(pool, 'capacity'))]]],
    [localized(LAYERS.partners), [[t.projects, value('partners', partners.length)], [t.cost, value('partners', sum(partners, 'cost') / 1e6)], [t.places, value('partners', sum(partners, 'capacity'))]]],
    [t.done, [[t.completed, value('partners', completed.length)], null, [t.operational, value('partners', sum(completed, 'capacity'))]]],
  ];
  const summary = document.getElementById('project-summary');
  summary.setAttribute('aria-label', t.summary);
  const focusedControl = document.activeElement?.id;
  summary.innerHTML = groups.map(([label, metrics], index) => `<div class="summary-group">
    ${index === 0 ? `<div class="summary-heading"><h2>${label}</h2>
      <button type="button" id="contributions-toggle" aria-expanded="${contributionsOpen}" aria-controls="contributions-panel">
        <span class="contributions-icon" aria-hidden="true"><i></i><i></i><i></i></span>${t.contributions}
      </button>
    </div>` : `<h2>${label}</h2>`}
    <div class="summary-metrics">${metrics.map(metric => metric ?
      `<div><strong>${formatNumber(metric[1], 1)}</strong><span>${metric[0]}</span></div>` : '<div aria-hidden="true"></div>').join('')}</div>
    ${index === 0 ? renderContributions() : ''}
  </div>`).join('');
  if (focusedControl === 'contributions-toggle' || focusedControl === 'contributions-close') {
    document.getElementById(focusedControl).focus();
  }
}

function renderDashboard() {
  renderMapControls();
  renderMapMarkers();
  renderSummary();
}

async function loadContributions() {
  try {
    const rows = await readSource('contributions', ['codAlpha2', 'channelUA', 'channelEN', 'sortOrder', 'amountEUR']);
    contributionRows = rows.flatMap(row => {
      const amount = parseSheetNumber(row.amountEUR);
      return row.codAlpha2 && amount !== null
        ? [{ ...row, amount, code: row.codAlpha2.toUpperCase(), order: parseSheetNumber(row.sortOrder) ?? Infinity }]
        : [];
    });
    dataStates.contributions = 'ready';
  } catch (error) {
    dataStates.contributions = 'error';
    console.error('Contributions fetch error:', error);
  }
  renderSummary();
}

async function loadContributionCountries() {
  try {
    const rows = await readSource('countriesCoalitionMembers', ['codAlpha2', 'countryNameShortUA', 'countryNameShortENG']);
    contributionCountries = new Map(rows.filter(row => row.codAlpha2).map(row => [
      row.codAlpha2.toUpperCase(),
      [row.countryNameShortUA, row.countryNameShortENG],
    ]));
    renderSummary();
  } catch (error) {
    console.error('Contribution countries fetch error:', error);
  }
}

async function loadAll() {
  applyLang(currentLang);
  renderDashboard();
  document.getElementById('project-summary').addEventListener('click', ({ target }) => {
    const button = target.closest('#contributions-toggle, #contributions-close');
    if (!button) return;
    contributionsOpen = button.id === 'contributions-toggle' && !contributionsOpen;
    const toggle = document.getElementById('contributions-toggle');
    toggle.setAttribute('aria-expanded', String(contributionsOpen));
    document.getElementById('contributions-panel').hidden = !contributionsOpen;
    if (button.id === 'contributions-close') toggle.focus();
  });
  document.querySelector('.mfoot').addEventListener('change', ({ target }) => {
    const { layer, group } = target.dataset;
    if (layer && Object.hasOwn(enabledLayers, layer)) enabledLayers[layer] = target.checked;
    if (group) {
      if (target.checked) selected[group].add(target.value);
      else selected[group].delete(target.value);
    }
    renderMapMarkers();
  });

  if (Object.keys(dashboardSnapshot).length) await loadDashboardData();
  preferSnapshot = false;
  await loadDashboardData();
}

async function loadDashboardData() {
  const mapColumns = ['latitude', 'longitude', 'mistkistb', 'vydRobit', 'vidObjecta', 'sferaSuspJittya'];
  const pooledSources = { uk: ['75945093', 'pmuMarkersUA'], en: ['785826882', 'pmuMarkersENG'] };
  const partnerSources = { uk: 'partnerMarkersUA', en: 'partnerMarkersENG' };
  await Promise.allSettled([
    loadLanguageRows('pooled', POOLED_DATA, async lang => {
      const [projectSource, pmuSource] = pooledSources[lang];
      const [projects, pmu] = await Promise.all([
        readSource(projectSource, [...mapColumns, 'statusProjectu']),
        readSource(pmuSource, [...mapColumns, 'settlement', 'region', 'stanProjectu']),
      ]);
      const approved = projects.filter(row => ['схвалено', 'approved'].includes(normalizedLabel(row.statusProjectu)));
      const mobile = pmu.filter(row => row.settlement || row.latitude || row.longitude || row.mistkistb);
      return [...approved, ...mobile].map(normalizeProject);
    }, renderDashboard),
    loadLanguageRows('partners', PARTNER_DATA, async lang => {
      const rows = await readSource(partnerSources[lang],
        [...mapColumns, 'partnerCountry', 'settlement', 'region', 'stanProjectu', 'vartistb']);
      return rows.filter(row => row.partnerCountry || row.settlement || row.latitude || row.longitude).map(normalizeProject);
    }, renderDashboard),
    loadContributions(), loadContributionCountries(), loadMembers(), loadTimeline(), loadProtocolDocuments(),
  ]);
}

loadAll();
