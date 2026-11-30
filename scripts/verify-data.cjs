const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const snapshot = JSON.parse(fs.readFileSync(process.argv[2] || path.join(root, '.audit/sheets.json'), 'utf8'));
const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sheets = snapshot.sheets;
assert.ok(sheets.partnersUA && sheets.partnersEN && sheets.pmuUA && sheets.pmuEN && sheets.contributions && sheets.countriesCoalitionMembers,
  'Refresh the spreadsheet snapshot with python3 scripts/audit-sheets.py');
const rows = name => sheets[name].rows;
const number = value => value === '' || value == null ? null : Number(value.replace(/\s/g, '').replace(',', '.'));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
class Element {
  constructor() {
    this.children = []; this.attributes = {}; this.style = {}; this.dataset = {}; this.events = {};
    this.textContent = ''; this.innerHTML = ''; this.hidden = false;
    const classes = new Set();
    this.classList = {add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c),toggle:(c,on)=>on ? classes.add(c):classes.delete(c)};
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; this.innerHTML = ''; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getAttribute(key) { return this.attributes[key]; }
  removeAttribute(key) { delete this.attributes[key]; if (key === 'href') delete this.href; }
  addEventListener(event, handler) { (this.events[event] ||= []).push(handler); }
  querySelector() { return new Element(); }
  querySelectorAll() { return []; }
  getContext() { return {}; }
}
async function boot(fixture = sheets, bundledScript, protocol = 'http:') {
  const elements = new Map();
  const el = key => { if (!elements.has(key)) elements.set(key, new Element()); return elements.get(key); };
  const document = { getElementById:el, querySelector:el, querySelectorAll:()=>[], createElement:()=>new Element(), documentElement:new Element(), addEventListener(){} };
  const layer = () => ({addTo(){this.visible=true;return this;},remove(){this.visible=false;},bindPopup(value){this.popup=value;return this;},eachLayer(){}});
  const tileLayers = [];
  const tileLayer = (url, options) => {
    const tile = {...layer(), url, options};
    tileLayers.push(tile);
    return tile;
  };
  const layerGroup = () => ({
    layers: [], addTo(){return this;}, clearLayers(){this.layers = [];}, addLayer(marker){this.layers.push(marker);},
  });
  const errors = [];
  const context = vm.createContext({document,location:{protocol},URL,AbortController,
    ResizeObserver: class { observe() {} disconnect() {} },
    console:{log(){},warn:(...e)=>errors.push(e),error:(...e)=>errors.push(e)},
    window:{addEventListener(){}},
    setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
    L:{map:()=>({on(){},invalidateSize(){}}),tileLayer,circleMarker:layer,marker:layer,geoJSON:layer,divIcon:layer,layerGroup},
    fetch:async url=>{
      if (!url.includes('/gviz/')) return {json:async()=>({features:[]})};
      const params = new URL(url).searchParams;
      const gid = params.get('gid') || params.get('sheet');
      const sheet = Object.values(fixture).find(s=>s?.gid===gid);
      if (!sheet) throw new Error('Simulated unavailable sheet '+gid);
      const csv = [sheet.headers, ...sheet.rows.map(row=>sheet.headers.map(h=>row[h]||''))]
        .map(row=>row.map(value=>'"'+value.replace(/"/g,'""')+'"').join(',')).join('\r\n');
      return {ok:true,text:async()=>csv};
    },
  });
  if (bundledScript) vm.runInContext(bundledScript, context);
  vm.runInContext(source.replace('loadAll();', 'globalThis.auditReady = loadAll();'), context);
  await context.auditReady;
  return {context,el,errors,tileLayers,run:code=>vm.runInContext(code,context)};
}
(async()=>{
  const app = await boot();
  assert.match(html, /id="map-legend"[^>]*><\/div>\s*<\/div>\s*<p id="map-location-note"/);
  assert.doesNotMatch(html, /map-approximate/);
  const {run,el} = app;
  assert.deepEqual(app.errors, [], 'No loader or rendering errors');
  const change = (dataset, checked, value) =>
    el('.mfoot').events.change[0]({target:{dataset, checked, value}});
  const actual = () => run('pooledMarkers.layers.length + partnerMarkers.layers.length');
  const approved = row => ['Схвалено', 'Approved'].includes(row.statusProjectu);
  const pooledRows = suffix => [...rows('projects'+suffix).filter(approved), ...rows('pmu'+suffix)];
  const finished = row => ['Завершено', 'Completed'].includes(row.stanProjectu);
  const sum = (projects, field) => projects.reduce((total, row) => total + (number(row[field]) || 0), 0);

  for (const [lang, suffix, locale] of [['uk','UA','uk-UA'], ['en','EN','en-GB']]) {
    run(`setLanguage('${lang}')`);
    const pooled = pooledRows(suffix);
    const partners = rows('partners'+suffix);
    const completed = partners.filter(finished);
    assert.equal(run('pooledMarkers.layers.length'), pooled.length);
    assert.equal(actual(), pooled.length + partners.length);
    assert.match(el('obj-total').textContent, new RegExp(String(actual())));
    const metrics = [pooled.length, sum(rows('contributions'), 'amountEUR') / 1e6, sum(pooled,'mistkistb'),
      partners.length, sum(partners,'vartistb') / 1e6, sum(partners,'mistkistb'), completed.length, sum(completed,'mistkistb')];
    const values = [...el('project-summary').innerHTML.matchAll(/<strong>(.*?)<\/strong>/g)].map(match=>match[1]);
    assert.deepEqual(values, metrics.map(value=>value.toLocaleString(locale,{maximumFractionDigits:1})));
    const english = lang === 'en';
    const summary = el('project-summary').innerHTML;
    assert.match(summary, english ? /Contributions to the pooled fund/ : /Внески до спільного фонду/);
    assert.match(summary, english ? /€11,000,000.*>11M</ : /€11 000 000.*>11 млн</);
    assert.match(summary, english ? /€500,000.*>500K</ : /€500 000.*>500 тис\.</);
    assert.match(summary, /width:100%/);
    assert.match(summary, /aria-hidden="true"><\/span>EU<\/span>/);
    assert.ok(summary.indexOf('width:100%') < summary.indexOf('width:90.909'));
    assert.ok(summary.indexOf('Ukraine Facility, Pillar III') < summary.indexOf(english ? 'Direct contributions to Enabel' : 'Прямі внески до Enabel'));
    assert.equal(el('map-location-note').textContent, english
      ? 'Shelter locations on the map are approximate, for security reasons.'
      : 'Розташування укриттів на карті є орієнтовним. Це зроблено з міркувань безпеки.');
    assert.match(el('map-layers').innerHTML, /data-layer="pillar" disabled/);
    assert.equal((el('map-countries').innerHTML.match(/data-group="country"/g) || []).length,
      new Set(partners.map(row=>row.partnerCountry)).size);
    assert.ok(run('partnerMarkers.layers[0].popup').includes(escape(partners[0].settlement)));
    assert.equal(el('mem-cnt').textContent, rows('members').length+rows('organizations').length);
    for (const row of rows('timeline'+suffix)) for (const value of Object.values(row))
      assert.ok(el('news').innerHTML.includes(escape(value)));
  }

  const countBeforeContributions = el('obj-total').textContent;
  const contributionClick = id => el('project-summary').events.click[0]({ target: { closest: () => ({ id }) } });
  el('contributions-toggle').focus = () => {};
  contributionClick('contributions-toggle');
  assert.equal(el('contributions-toggle').getAttribute('aria-expanded'), 'true');
  assert.equal(el('contributions-panel').hidden, false);
  contributionClick('contributions-toggle');
  assert.equal(el('contributions-panel').hidden, true);
  contributionClick('contributions-toggle');
  contributionClick('contributions-close');
  assert.equal(el('contributions-toggle').getAttribute('aria-expanded'), 'false');
  assert.equal(el('contributions-panel').hidden, true);
  assert.equal(el('obj-total').textContent, countBeforeContributions);

  const [ukTiles, enTiles] = app.tileLayers;
  assert.match(ukTiles.url, /DSUkraineUk/);
  assert.match(enTiles.url, /DSUkraineEn/);
  assert.ok(enTiles.options.zIndex > ukTiles.options.zIndex);
  assert.equal(ukTiles.visible, true);
  assert.equal(enTiles.visible, true);

  const initial = actual();
  change({group:'work'}, true, 'new');
  const one = actual();
  assert.ok(one > 0 && one < initial);
  change({group:'work'}, true, 'reconstruction');
  const sameGroup = actual();
  assert.ok(sameGroup > one && sameGroup < initial);
  change({group:'sphere'}, true, 'education');
  assert.ok(actual() > 0 && actual() < sameGroup);
  const filtered = actual();
  run("setLanguage('uk')");
  assert.equal(actual(), filtered);
  assert.equal(ukTiles.visible, true);
  assert.equal(enTiles.visible, false);
  assert.match(el('map-filters').innerHTML, /value="reconstruction" checked/);
  change({group:'work'}, false, 'new');
  change({group:'work'}, false, 'reconstruction');
  change({group:'sphere'}, false, 'education');
  change({group:'status'}, true, 'completed');
  assert.equal(actual(), rows('partnersUA').filter(finished).length + pooledRows('UA').filter(finished).length);
  change({group:'status'}, false, 'completed');
  change({layer:'partners'}, false);
  change({group:'object'}, true, 'mobile');
  assert.equal(actual(), pooledRows('UA').filter(row=>row.vidObjecta==='Первинні (мобільні) укриття').length);
  change({group:'object'}, false, 'mobile');
  change({layer:'partners'}, true);
  change({group:'country'}, true, 'urcs');
  const poolCount = pooledRows('UA').length;
  const urcsCount = rows('partnersUA').filter(row=>row.partnerCountry==='ТЧХУ').length;
  assert.equal(actual(), poolCount + urcsCount);
  change({layer:'pooled'}, false);
  assert.equal(actual(), urcsCount);
  change({layer:'partners'}, false);
  assert.equal(actual(), 0);
  assert.match(el('obj-total').textContent, /0/);
  assert.equal(run("normalizeProject({vydRobit:'Реставрація'}).filters.work"), 'other');
  assert.equal(run("normalizeProject({stanProjectu:''}).filters.status"), 'progress');

  for (const [id,column] of [['gb','gbLinkToFolder'],['sg','sgLinkToFolder'],['psg','psgLinkToFolder']])
    assert.deepEqual(el(id+'-docs-menu').children.map(link=>link.href),rows('header').map(row=>row[column]).filter(Boolean));
  for (const [key,column,index] of run('HEADER_LINKS'))
    assert.equal(el(`a[data-i18n="${key}"]`).href,rows('header').map(row=>row[column]).filter(Boolean)[index]);
  assert.doesNotMatch(html, /id="(?:pillar-total|chart|regions-grid|proj-tbl|impl-modal)"/);

  const failed = await boot({...sheets, partnersUA:undefined});
  assert.equal(failed.run('dataStates.partners.uk'), 'error');
  assert.equal(failed.run('partnerMarkers.layers.length'), 0);
  assert.equal(failed.run('pooledMarkers.layers.length'), poolCount);
  assert.equal(failed.el('map-status').hidden, false);
  assert.match(html, /<script src="assets\/data\/dashboard\.js(?:\?v=\d+)?"><\/script>\s*<script src="app\.js/);
  const bundledScript = fs.readFileSync(path.join(root, 'assets/data/dashboard.js'), 'utf8');
  const offline = await boot({}, bundledScript, 'file:');
  assert.equal(offline.el('obj-total').textContent, 'На карті: 174 об.');
  assert.equal(offline.run("PARTNER_DATA.uk.filter(project => project.country === 'cz').length"), 1);
  assert.equal(offline.el('mem-cnt').textContent, 19);
  const memberList = () => offline.el('flags-row').innerHTML;
  assert.match(memberList(), /assets\/flags\/si\.png[^>]*><\/td><td class="mem-name">Республіка Словенія</);
  assert.match(memberList(), /assets\/flags\/is\.png[^>]*><\/td><td class="mem-name">Республіка Ісландія</);
  assert.match(memberList(), /assets\/unops-logo\.png[^>]*><\/td><td class="mem-name" colspan="3">Управління ООН з обслуговування проєктів</);
  assert.match(offline.el('project-summary').innerHTML, /<strong>32,8<\/strong><span>млн євро залучено Коаліцією/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>87<\/strong><span>проєктів<\/span>/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>32,7<\/strong><span>млн євро вартість проєктів/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>45<\/strong><span>проєкти реалізовано/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>87<\/strong><span>профінансовано проєктів/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>6\s239<\/strong><span>місць в укриттях, які буде створено/);
  assert.match(offline.el('news').innerHTML, /Започаткування/);
  offline.run("setLanguage('en')");
  assert.match(memberList(), /assets\/flags\/si\.png[^>]*><\/td><td class="mem-name">Republic of Slovenia</);
  assert.match(memberList(), /assets\/flags\/is\.png[^>]*><\/td><td class="mem-name">Republic of Iceland</);
  assert.match(memberList(), /assets\/unops-logo\.png[^>]*><\/td><td class="mem-name" colspan="3">United Nations Office for Project Services</);
  assert.doesNotMatch(memberList(), /<td class="mem-name">the\s/i);
  assert.equal(offline.el('obj-total').textContent, 'On the map: 174 objects');
  assert.match(offline.el('project-summary').innerHTML, /<strong>87<\/strong><span>projects funded/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>6,239<\/strong><span>shelter places to be created/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>87<\/strong><span>projects<\/span>/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>32\.7<\/strong><span>EUR million cost of projects/);
  assert.match(offline.el('project-summary').innerHTML, /<strong>45<\/strong><span>projects completed/);
  assert.equal(offline.run("PARTNER_DATA.en.filter(project => project.country === 'cz').length"), 1);
  const sample = rows('contributions')[0];
  const refreshed = await boot({
    ...sheets,
    contributions: { ...sheets.contributions, rows: [
      { ...sample, codAlpha2: 'PL', amountEUR: '2500000', note: 'internal-only' },
      { ...sample, codAlpha2: '', amountEUR: '90000000' },
      { ...sample, codAlpha2: 'ZZ', amountEUR: 'invalid' },
      ...rows('contributions'),
    ] },
    countriesCoalitionMembers: { ...sheets.countriesCoalitionMembers, rows: [
      ...rows('countriesCoalitionMembers'),
      { codAlpha2: 'PL', countryNameShortUA: 'Польща', countryNameShortENG: 'Poland' },
    ] },
  }, bundledScript);
  assert.match(refreshed.el('project-summary').innerHTML, /35,3/);
  assert.match(refreshed.el('project-summary').innerHTML, /🇵🇱<\/span>Польща/);
  assert.doesNotMatch(refreshed.el('project-summary').innerHTML, /internal-only|ZZ/);
  console.log('PASS: bundled data with Google Sheets unavailable and refresh from live source.');
  console.log('PASS: bilingual layers and summaries, AND/OR, country and status filters, layer toggles, popups, links and missing data.');
})().catch(error=>{console.error(error);process.exitCode=1;});
