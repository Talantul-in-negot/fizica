// Teste pentru „Fizică – clasa a VI-a”: băncile de întrebări (inclusiv cele calculate), exersarea, testul,
// progresul salvat, datele stricate din stocare și fundalul care se schimbă la 15 secunde.
// Rulare: node --test tests/fizica.test.mjs   (cere depozitul `shared` alături și `npm install` făcut în el)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { deschide } from '../../shared/tests/pagina.mjs';

const HTML = path.resolve(import.meta.dirname, '../index.html');
const START = '/* ================= CONSTANTE (fundalul) ================= */';
// înregistrează cronometrele (ca să putem „trece timpul”) și, la cerere, cere mișcare redusă
const ceas = (redus = false) => `window.__ti=[];const _si=window.setInterval.bind(window);window.setInterval=(f,ms,...a)=>{window.__ti.push([f,ms]);return _si(f,ms,...a)};
  const _mm=window.matchMedia;window.matchMedia=q=>/reduced-motion/.test(q)?{matches:${redus},media:q,addEventListener(){},removeEventListener(){}}:_mm(q);`;
const EXP = 'window.__t={BANKS,EX,num,fmt,BG_LIST,BG_INTERVAL_MS,BG_FADE_MS,BG_PRIORITARE,TEST_PER,graphSVG,genGraf,TRAIN1,TRAIN2};';
// jsdom termină uneori de rulat ultimul script puțin după întoarcerea lui deschide(): așteptăm încărcarea completă
const deschidePagina = async (stocare, redus) => {
  const p = deschide(HTML, { ganci: [[START, ceas(redus)], ['/*@fundal*/', EXP]], stocare });
  after(() => p.w.close());
  if (p.d.readyState === 'loading') await new Promise(r => p.d.addEventListener('DOMContentLoaded', r));
  return p;
};
const click = (p, el) => el.dispatchEvent(new p.w.MouseEvent('click', { bubbles: true }));
const text = (p, html) => { const t = p.d.createElement('template'); t.innerHTML = html; return t.content.textContent; };
function prinde(p) {
  const prinse = [], E = p.w.Exercitii, intrebare = E.intrebare, ruleaza = E.ruleaza;
  E.intrebare = (q, ...r) => { prinse.push(q); return intrebare(q, ...r); };
  E.ruleaza = (box, qs, ...r) => { prinse.push(...qs); return ruleaza(box, qs, ...r); };
  return prinse;
}
const scrieInp = (p, inp, v) => { inp.value = v; inp.dispatchEvent(new p.w.Event('input', { bubbles: true })); };
const schimba = (p, sel, v) => { sel.value = String(v); sel.dispatchEvent(new p.w.Event('change', { bubbles: true })); };
/** Răspunde la o întrebare afișată în `root`, corect sau greșit, după felul ei. În test nu e nevoie de „Verifică” la grilă/adevărat-fals. */
function raspunde(p, root, q, corect, test) {
  if (q.type === 'mcq') {
    const bun = text(p, q.options[q.answer]), b = [...root.querySelectorAll('.opt')];
    click(p, corect ? b.find(x => x.textContent === bun) : b.find(x => x.textContent !== bun));
  } else if (q.type === 'tf') {
    const want = corect ? q.answer : !q.answer;
    click(p, [...root.querySelectorAll('.opt')].find(x => x.textContent === (want ? 'Adevărat' : 'Fals')));
  } else if (q.type === 'fill') {
    scrieInp(p, root.querySelector('input.txt'), corect ? q.show : '-123456');
    if (!test) click(p, [...root.querySelectorAll('button')].find(x => x.textContent === 'Verifică'));
  } else if (q.type === 'classify') {
    root.querySelectorAll('select').forEach((s, k) => schimba(p, s, corect ? q.items[k].c : (q.items[k].c + 1) % q.categories.length));
    if (!test) click(p, [...root.querySelectorAll('button')].find(x => x.textContent === 'Verifică'));
  }
}

test('băncile: fiecare întrebare e completă, de mai multe ori (numere diferite la fiecare generare)', async () => {
  const { w } = await deschidePagina({});
  const { BANKS, EX } = w.__t;
  assert.equal(BANKS.length, 12);
  assert.ok(BANKS.some(b => b.id === 'all'));
  const tipuri = new Set();
  for (let rep = 0; rep < 12; rep++) for (const b of BANKS) {
    const qs = b.make();
    assert.ok(qs.length >= 5, b.id);
    assert.equal(new Set(qs.map(x => x.type + '|' + x.q)).size, qs.length, `${b.id}: întrebări duplicate`);
    for (const x of qs) {
      tipuri.add(x.type);
      const ctx = `${b.id}: ${x.q}`;
      assert.ok(x.q && x.why && x.why.length > 3, 'fără text sau explicație: ' + ctx);
      assert.doesNotMatch(x.q + (x.options || []).join() + x.why + (x.show || ''), /undefined|\bnull\b|NaN|Infinity|\[object|\{\{|e[+-]\d/, ctx);
      if (x.type === 'mcq') {
        assert.ok(x.options.length >= 3 && x.options[x.answer], ctx);
        assert.equal(new Set(x.options).size, x.options.length, 'variante duplicate: ' + ctx);
      } else if (x.type === 'tf') assert.equal(typeof x.answer, 'boolean', ctx);
      else if (x.type === 'fill') {
        assert.ok(x.num && Number.isFinite(x.val) && x.answers.length && x.show, ctx);
        assert.ok(EX.acelasiRaspuns(x.show, x.answers[0], x), 'răspunsul corect nu e acceptat: ' + ctx);
        assert.ok(EX.acelasiRaspuns(x.show.split(' ')[0].replace(',', '.'), x.answers[0], x) || / /.test(x.show), 'cu punct zecimal: ' + ctx);
        assert.ok(!EX.acelasiRaspuns(String(x.val * 1.01 + 1), x.answers[0], x), 'răspuns greșit acceptat: ' + ctx);
      } else if (x.type === 'classify') {
        assert.ok(x.items.length >= 3 && x.items.every(i => i.c >= 0 && i.c < x.categories.length), ctx);
      } else assert.fail('tip necunoscut ' + x.type);
    }
  }
  for (const t of ['mcq', 'tf', 'fill', 'classify']) assert.ok(tipuri.has(t), 'lipsește tipul ' + t);
});

test('întrebările calculate: răspunsurile corespund formulelor din caiet', async () => {
  const { w } = await deschidePagina({});
  const { BANKS, num, graphSVG } = w.__t;
  const bank = id => BANKS.find(b => b.id === id);
  const val = (q, re) => { const m = q.q.replace(/<\/?b>/g, '').match(re); return m && m.slice(1).map(num); };
  const close = (a, b, ctx) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${ctx}: ${a} ≠ ${b}`);
  const gasit = {};
  const vazut = k => (gasit[k] = (gasit[k] || 0) + 1);
  for (let rep = 0; rep < 40; rep++) {
    for (const q of bank('viteza').make()) {
      let m;
      if ((m = val(q, /parcurge (\S+) km în (\S+) h.*viteza/))) { close(q.val, m[0] / m[1], q.q); vazut('v'); }
      else if ((m = val(q, /viteza de (\S+) km\/h timp de (\S+) h/))) { close(q.val, m[0] * m[1], q.q); vazut('d'); }
      else if ((m = val(q, /viteza de (\S+) km\/h are de parcurs (\S+) km/))) { close(q.val, m[1] / m[0], q.q); vazut('t'); }
      else if ((m = val(q, /Școala este la (\S+) m.*merge cu (\S+) m\/s/))) { close(q.val, m[0] / m[1], q.q); vazut('s'); }
      else if ((m = val(q, /ora (\S+) și ajunge la ora (\S+), parcurgând (\S+) km/))) { close(q.val, m[2] / (m[1] - m[0]), q.q); vazut('tren'); }
      else if ((m = val(q, /trece prin localitate cu (\S+) m\/s/))) { assert.equal(q.options[q.answer], m[0] * 3.6 > 50 ? 'Da' : 'Nu'); vazut('lim'); }
    }
    for (const q of bank('transf').make()) {
      let m;
      if ((m = val(q, /Transformă: (\S+) km\/h = \? m\/s/))) { close(q.val, m[0] / 3.6, q.q); vazut('kmh'); }
      else if ((m = val(q, /Transformă: (\S+) m\/s = \? km\/h/))) { close(q.val, m[0] * 3.6, q.q); vazut('ms'); }
      else if ((m = val(q, /Transformă: (\S+) m\/h = \? m\/s/))) { close(q.val, m[0] / 3600, q.q); vazut('mh'); }
      else if ((m = val(q, /Transformă: (\S+) km\/h = \? m\/min/))) { close(q.val, m[0] * 1000 / 60, q.q); vazut('mmin'); }
      else if ((m = val(q, /Transformă: (\S+) cm\/s = \? m\/min/))) { close(q.val, m[0] * 0.6, q.q); vazut('cms'); }
      else if ((m = val(q, /Un animal aleargă cu (\S+) km\/h/))) { assert.ok(Math.abs(q.val - m[0] / 3.6) < 1e-6 && q.tol >= 0.05); vazut('anim'); }
    }
    for (const q of bank('arii').make()) {
      let m;
      if ((m = val(q, /pătrat are latura de (\S+) m/))) { close(q.val, m[0] ** 2, q.q); vazut('p'); }
      else if ((m = val(q, /dreptunghi are lungimea (\S+) m și lățimea (\S+) m/))) { close(q.val, m[0] * m[1], q.q); vazut('dr'); }
      else if ((m = val(q, /triunghi are baza (\S+) cm și înălțimea (\S+) cm/))) { close(q.val, m[0] * m[1] / 2, q.q); vazut('tr'); }
      else if ((m = val(q, /baza mare (\S+) m, baza mică (\S+) m și înălțimea (\S+) m/))) { close(q.val, (m[0] + m[1]) * m[2] / 2, q.q); vazut('tz'); }
      else if ((m = val(q, /(\S+) pătrățele întregi și (\S+) jumătăți/))) { close(q.val, 0.25 * (m[0] + m[1] / 2), q.q); vazut('nereg'); }
      else if ((m = val(q, /Un teren are (\S+) ha/))) { close(q.val, m[0] * 10000, q.q); vazut('ha'); }
      else if ((m = val(q, /Aria unui dreptunghi este (\S+) m², iar lungimea (\S+) m/))) { close(q.val, m[0] / m[1], q.q); vazut('lat'); }
      else if (q.type === 'fill' && (m = val(q, /Transformă: (\S+) m² = \? cm²/))) { close(q.val, m[0] * 10000, q.q); vazut('mc'); }
    }
    for (const q of bank('volume').make()) {
      let m;
      if ((m = val(q, /cub are muchia de (\S+) cm/))) { close(q.val, m[0] ** 3, q.q); vazut('cub'); }
      else if ((m = val(q, /dimensiunile (\S+) m, (\S+) m și (\S+) m/))) { close(q.val, m[0] * m[1] * m[2], q.q); vazut('pa'); }
      else if ((m = val(q, /sunt (\S+) cm³ de apă.*la (\S+) cm³/))) { close(q.val, m[1] - m[0], q.q); vazut('dv'); }
      else if ((m = val(q, /rezervor are (\S+) l/))) { close(q.val, m[0] / 1000, q.q); vazut('rez'); }
    }
    for (const q of bank('timp').make()) {
      let m;
      if ((m = val(q, /pleacă la (\d+):(\d+) și ajunge la (\d+):(\d+)/))) { close(q.val, (m[2] * 60 + m[3]) - (m[0] * 60 + m[1]), q.q); vazut('dt'); }
      else if ((m = val(q, /pleacă la (\d+) h (\d+) min și ajunge a doua zi la (\d+) h (\d+) min/))) { close(q.val, 1440 - (m[0] * 60 + m[1]) + m[2] * 60 + m[3], q.q); vazut('noapte'); }
    }
    for (const q of bank('lungime').make()) {
      let m;
      const mm = q.q.replace(/<\/?b>/g, '').match(/obțin: (.*)\. Care este valoarea medie/);
      if (mm) { const xs = mm[1].split(';').map(num); close(q.val, xs.reduce((a, b) => a + b, 0) / xs.length, q.q); vazut('medie'); }
      if ((m = val(q, /l̄ = (\S+) \S+, iar una dintre ele este l = (\S+) \S+\. Cât este eroarea/))) { close(q.val, m[0] - m[1], q.q); vazut('eroare'); }
    }
    // graficele: răspunsul se verifică pe punctele graficului din întrebare
    for (const q of bank('grafice').make()) {
      assert.ok(q.graf && q.gen === 'grafic' && /<svg/.test(graphSVG(q.graf)));
      const P = q.graf; let m;
      if ((m = val(q, /Care este viteza mobilului între orele (\d+) și (\d+)\?/))) { const i = P.findIndex(p => p[0] === m[0]); close(q.val, (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]), q.q); vazut('gv'); }
      else if ((m = val(q, /până la ora (\d+)\?/))) { close(q.val, P.find(p => p[0] === m[0])[1], q.q); vazut('gd'); }
      else if ((m = val(q, /între orele (\d+) și (\d+)\?/))) { close(q.val, P.find(p => p[0] === m[1])[1] - P.find(p => p[0] === m[0])[1], q.q); vazut('gdd'); }
      else if (/pe loc.*\(în repaus\)/.test(q.q)) {
        const i = P.findIndex((p, k) => k < P.length - 1 && P[k + 1][1] === p[1]), bun = q.options[q.answer];
        assert.equal(bun, `între orele ${P[i][0]} și ${P[i + 1][0]}`); vazut('grepaus');
      } else if (/cel mai repede/.test(q.q)) {
        let best = 0; for (let k = 0; k < P.length - 1; k++) if (P[k + 1][1] - P[k][1] > P[best + 1][1] - P[best][1]) best = k;
        assert.equal(q.options[q.answer], `porțiunea ${'ABCDEFGH'[best]}${'ABCDEFGH'[best + 1]}`); vazut('grapid');
      } else if (/viteza medie pe/.test(q.q)) { close(q.val, P[P.length - 1][1] / (P.length - 1), q.q); vazut('gmedie'); }
      else if ((m = q.q.match(/Pe porțiunea ([A-H])([A-H]) mobilul stă pe loc/))) { const i = 'ABCDEFGH'.indexOf(m[1]); assert.equal(q.answer, P[i + 1][1] === P[i][1]); vazut('gtf'); }
    }
  }
  // fiecare fel de întrebare calculată a fost generat și verificat de cel puțin câteva ori
  for (const k of ['v', 'd', 't', 's', 'tren', 'lim', 'kmh', 'ms', 'mh', 'mmin', 'cms', 'anim', 'p', 'dr', 'tr', 'tz', 'nereg', 'ha', 'lat', 'mc', 'cub', 'pa', 'dv', 'rez', 'dt', 'noapte', 'medie', 'eroare', 'gv', 'gd', 'gdd', 'grepaus', 'grapid', 'gmedie', 'gtf'])
    assert.ok(gasit[k] >= 3, `întrebarea „${k}” a fost verificată de ${gasit[k] || 0} ori`);
});

test('transformările de lungime/arie/volum din bănci dau rezultatul corect', async () => {
  const { w } = await deschidePagina({});
  const { BANKS, num } = w.__t, U = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'];
  for (const [id, p, s] of [['lungime', 10, ''], ['arii', 100, '²'], ['volume', 1000, '³']]) for (let rep = 0; rep < 30; rep++) for (const q of BANKS.find(b => b.id === id).make()) {
    const m = q.q.replace(/<\/?b>/g, '').match(/Transformă: (\S+) (\S+) = \? (\S+)/);
    if (!m || !m[2].endsWith(s) || !U.includes(m[2].replace(/[²³]/, ''))) continue;
    const i = U.indexOf(m[2].replace(/[²³]/, '')), j = U.indexOf(m[3].replace(/[²³]/, '')), esperat = num(m[1]) * p ** (j - i);
    const got = q.type === 'fill' ? q.val : num(q.options[q.answer]);
    assert.ok(Number.isFinite(got), q.q);
    // toleranță relativă: una absolută ascundea rotunjirea la 6 zecimale
    assert.ok(Math.abs(got - esperat) <= 1e-9 * esperat, `${q.q}: ${got} ≠ ${esperat}`);
  }
});

test('testul și „Toate amestecate”: destule întrebări în fiecare bancă', async () => {
  const { w } = await deschidePagina({});
  const { BANKS, TEST_PER } = w.__t;
  assert.equal(Object.values(TEST_PER).reduce((a, b) => a + b, 0), 28);
  for (const id in TEST_PER) assert.ok(BANKS.find(b => b.id === id).make().length >= TEST_PER[id], id);
  assert.ok(BANKS.find(b => b.id === 'all').make().length >= BANKS.filter(b => b.id !== 'all').length * 5);
});

test('exersarea: răspuns corect și greșit, scor, întrebarea următoare, pentru fiecare bancă', async () => {
  const p = await deschidePagina({});
  const prinse = prinde(p);
  const sel = p.d.querySelector('#pBank');
  for (const [k, id] of [...sel.options].map((o, k) => [k, o.value])) {
    schimba(p, sel, id);
    for (const corect of [true, false]) {
      const q = prinse[prinse.length - 1], box = p.d.querySelector('#pBox');
      raspunde(p, box, q, corect, false);
      assert.match(box.querySelector('.fb').textContent, corect ? /Corect/ : /Nu chiar/, `${id} ${q.q}`);
      click(p, [...box.querySelectorAll('button')].find(b => b.textContent.startsWith('Următoarea')));
    }
    assert.equal(p.d.querySelector('#pScore').textContent, '1 / 2', id);
  }
  assert.deepEqual(p.erori, []);
});

test('fila Grafice: graficele din caiet, tabelul de viteze și întrebări de citit grafice', async () => {
  const p = await deschidePagina({});
  assert.match(p.d.querySelector('#gDemo').innerHTML, /<svg/);
  assert.match(p.d.querySelector('#gTab').textContent, /70 km\/h/);
  assert.doesNotMatch(p.d.querySelector('#gTab').textContent, /stă pe loc/); // primul grafic: viteză constantă
  click(p, p.d.querySelector('#gEx2'));
  const tabel = p.d.querySelector('#gTab').textContent;
  assert.match(tabel, /DE\s*17 – 18 h\s*0 km\s*0 km\/h – stă pe loc/);
  assert.match(tabel, /stă pe loc\* ?|pe porțiunea DE/);
  assert.match(p.d.querySelector('#gDemo').innerHTML, />G</);
  // întrebările din fila Grafice au graficul desenat deasupra variantelor
  assert.ok(p.d.querySelector('#gBox svg.gr'));
  const prinse = prinde(p);
  click(p, p.d.querySelector('#gNew'));
  const q = prinse.at(-1);
  assert.equal(q.gen, 'grafic');
  raspunde(p, p.d.querySelector('#gBox'), q, true, false);
  assert.match(p.d.querySelector('#gBox .fb').textContent, /Corect/);
  assert.equal(p.d.querySelector('#gScore').textContent, '1 / 1');
  assert.deepEqual(p.erori, []);
});

async function faTestul(p, corect) {
  const prinse = prinde(p);
  click(p, p.d.querySelector('[data-tab="test"]'));
  click(p, p.d.querySelector('#tGo'));
  const box = p.d.querySelector('#tBox'), qs = [...prinse];
  assert.equal(qs.length, 28);
  for (let i = 0; i < qs.length; i++) {
    raspunde(p, box, qs[i], corect, true);
    click(p, [...box.querySelectorAll('button')].find(b => /Înainte|Termină/.test(b.textContent)));
  }
  return box;
}

test('testul: toate corecte → nota 10, progresul se salvează în fizica-xp', async () => {
  const p = await deschidePagina({});
  p.w.confirm = () => true;
  const box = await faTestul(p, true);
  assert.match(box.textContent, /28 \/ 28 · nota 10\.00/);
  const salvat = JSON.parse(p.w.localStorage.getItem('fizica-xp'));
  assert.ok(salvat.xp > 0, JSON.stringify(salvat));
  assert.deepEqual(p.erori, []);
  // progresul rămâne la redeschiderea paginii
  const q = await deschidePagina({ 'fizica-xp': p.w.localStorage.getItem('fizica-xp') });
  assert.equal(JSON.parse(q.w.localStorage.getItem('fizica-xp')).xp, salvat.xp);
  assert.deepEqual(q.erori, []);
});

test('testul: toate greșite → nota 1', async () => {
  const p = await deschidePagina({});
  p.w.confirm = () => true;
  const box = await faTestul(p, false);
  assert.match(box.textContent, /0 \/ 28 · nota 1\.00/);
  assert.match(box.textContent, /Corect: /);
  assert.deepEqual(p.erori, []);
});

test('date stricate în stocare: pagina pornește fără erori', async () => {
  for (const rau of ['{rupt', 'null', '123', '[]', '{"xp":"abc","c":5}']) {
    const p = await deschidePagina({ 'fizica-xp': rau });
    assert.ok(p.d.querySelector('#pBox .q'), rau);
    assert.deepEqual(p.erori, [], rau);
  }
});

test('teoria: 14 lecții, imaginile paginilor există și au text alternativ', async () => {
  const p = await deschidePagina({});
  assert.equal(p.d.querySelectorAll('#teorie .card').length, 14);
  const fs = await import('node:fs'), imgs = [...p.d.querySelectorAll('#teorie img')];
  assert.ok(imgs.length >= 18);
  // pozele nu se văd implicit: fiecare e într-un „Vezi pagina din caiet” închis
  for (const i of imgs) { const d = i.closest('details.poze'); assert.ok(d && !d.open, 'poză vizibilă implicit: ' + i.getAttribute('src')); assert.match(d.querySelector('summary').textContent, /Vezi pagin/); }
  for (const i of imgs) {
    assert.ok(i.alt.length > 10, i.src);
    const f = path.resolve(import.meta.dirname, '..', i.getAttribute('src'));
    assert.ok(fs.existsSync(f), f);
    assert.ok(fs.statSync(f).size <= 150 * 1024, f + ' > 150 KB');
  }
  // nicio dublură de poză (fiecare pagină apare o dată)
  assert.equal(new Set(imgs.map(i => i.getAttribute('src'))).size, imgs.length);
});

test('navigarea între file și robotelul', async () => {
  const p = await deschidePagina({});
  for (const t of ['grafice', 'exersez', 'test', 'teorie']) {
    click(p, p.d.querySelector(`#nav [data-tab="${t}"]`));
    assert.equal(p.d.querySelector('main section.active').id, t);
    assert.equal(p.d.querySelectorAll('#nav .active').length, 1);
  }
  assert.ok(p.w.Robotel, 'robotelul lipsește');
  assert.deepEqual(p.erori, []);
});

/* ===== fundalul ===== */
test('fundal: 11 descoperiri, intervalul de 15 s e în constantă, imaginea se schimbă la fiecare 15 s fără repetare imediată', async () => {
  const p = await deschidePagina({});
  const { BG_LIST, BG_INTERVAL_MS, BG_FADE_MS, BG_PRIORITARE } = p.w.__t;
  assert.equal(BG_INTERVAL_MS, 15000);
  assert.ok(BG_FADE_MS >= 1500 && BG_FADE_MS <= 2500);
  assert.deepEqual(JSON.parse(JSON.stringify(BG_LIST.map(s => s.id).sort())), ['arhimede', 'curie', 'edison', 'einstein', 'faraday', 'galileo', 'newton', 'rontgen', 'tesla', 'torricelli', 'volta']);
  for (const s of BG_LIST) assert.match(s.cap, /\d{3,4}/, 'lipsește anul la ' + s.id);
  const svgs = [...p.d.querySelectorAll('#bgScene svg')];
  assert.equal(svgs.length, 11);
  for (const s of svgs) assert.ok(s.innerHTML.length > 500, s.dataset.id + ' pare gol');
  // cronometrul de fundal există, cu intervalul din constantă
  const cr = p.w.__ti.filter(([, ms]) => ms === 15000);
  assert.equal(cr.length, 1);
  const [tic] = cr[0];
  const activ = () => p.d.querySelectorAll('#bgScene svg.on');
  assert.equal(activ().length, 1);
  const id = () => activ()[0].dataset.id, cap = () => p.d.querySelector('#bgCap');
  const vazute = [id()], secv = [id()];
  for (let i = 0; i < 44; i++) {
    const inainte = id(); tic();
    assert.equal(activ().length, 1);
    assert.notEqual(id(), inainte, 'aceeași imagine de două ori la rând');
    secv.push(id());
  }
  assert.equal(JSON.stringify([...new Set(secv)].sort()), JSON.stringify(BG_LIST.map(s => s.id).sort()), 'unele imagini nu apar niciodată');
  assert.equal(JSON.stringify(secv.slice(0, 4).sort()), JSON.stringify([...BG_PRIORITARE].sort()), 'întâi cele legate de mișcare și fenomene');
  assert.equal(secv.slice(0, 11).length, new Set(secv.slice(0, 11)).size, 'prima serie are repetări');
  // legenda urmează imaginea (după topire)
  return new Promise(r => setTimeout(() => { assert.equal(cap().textContent, BG_LIST.find(s => s.id === id()).cap); r(); }, 900));
});

test('fundal: se oprește cât timp fila e ascunsă și reia când revine', async () => {
  const p = await deschidePagina({});
  const [tic] = p.w.__ti.find(([, ms]) => ms === 15000);
  const id = () => p.d.querySelector('#bgScene svg.on').dataset.id;
  let ascuns = true; Object.defineProperty(p.d, 'hidden', { get: () => ascuns, configurable: true });
  const a = id(); for (let i = 0; i < 5; i++) tic();
  assert.equal(id(), a, 'se schimbă cu fila ascunsă');
  ascuns = false; tic();
  assert.notEqual(id(), a);
});

test('fundal: mișcare redusă → clasa „rm”, legenda apare imediat; altfel nu', async () => {
  assert.ok((await deschidePagina({}, true)).d.documentElement.classList.contains('rm'));
  assert.ok(!(await deschidePagina({}, false)).d.documentElement.classList.contains('rm'));
  const p = await deschidePagina({}, true);
  const [tic] = p.w.__ti.find(([, ms]) => ms === 15000);
  tic(); await new Promise(r => setTimeout(r, 30));
  assert.ok(p.d.querySelector('#bgCap').textContent.length > 20, JSON.stringify([p.d.querySelector('#bgCap').outerHTML, p.d.hidden]));
  assert.equal(p.d.querySelector('#bgCap').style.opacity, '1');
});

test('fundal: regulile din CSS (tipar, mișcare redusă, contrast)', async () => {
  const fs = await import('node:fs'), h = fs.readFileSync(HTML, 'utf8');
  assert.match(h, /@media print\{[^}]*#bgScene[^}]*#bgCap[^}]*display:none!important/);
  assert.match(h, /\.rm #bgScene svg \*\{animation:none!important\}/);
  assert.match(h, /prefers-reduced-motion/);
  assert.match(h, /--veil:/); // văl peste desen, pentru citire ușoară
  assert.doesNotMatch(h, /setInterval\([^)]*\b15000\b/); // intervalul vine din constantă, nu din cifră lăsată în cod
  assert.doesNotMatch(h, /\bAI\b|inteligen[țt]ă artificial/); // fără „AI” vizibil
  assert.doesNotMatch(h, /mail4sergiu|@yahoo/); // adresa de e-mail nu apare în pagină
});

/* ===== regresii găsite la audit ===== */
test('răspunsuri numerice: valorile foarte mici nu se rotunjesc, „0” nu trece, „10.000” e acceptat', async () => {
  const { w } = await deschidePagina({});
  const { EX, fmt } = w.__t, q = val => ({ num: true, val, answers: [fmt(val)] });
  assert.equal(fmt(0.00000425), '0,00000425');
  const mic = q(0.00000425);
  assert.ok(EX.acelasiRaspuns('0,00000425 m²', '', mic));
  for (const rau of ['0', '0,000004', '0,000005']) assert.ok(!EX.acelasiRaspuns(rau, '', mic), rau);
  for (const bun of ['10.000', '10 000', '10000', '10.000 m²']) assert.ok(EX.acelasiRaspuns(bun, '', q(10000)), bun);
  assert.ok(EX.acelasiRaspuns('1.500', '', q(1.5)) && EX.acelasiRaspuns('1.500', '', q(1500)));
  assert.ok(!EX.acelasiRaspuns('1,500', '', q(1500)));
});

test('greșelile păstrate se înțeleg fără grafic și nu se amestecă între grafice; nimic nu e trunchiat', async () => {
  const p = await deschidePagina({});
  const { w, d } = p, B = w.__t.BANKS, S = w.Statistici;
  const gresit = q => d.dispatchEvent(new w.CustomEvent('exercitii:raspuns', { detail: { q: { sec: 's', ...q }, ok: false, mod: 'exersare', sol: q.type === 'mcq' ? q.options[q.answer] : q.show || 'Adevărat', dat: 'x' } }));
  const salvate = () => JSON.parse(w.localStorage.getItem('stat:fizica')).g;
  for (let rep = 0; rep < 25; rep++) for (const b of B) if (b.id !== 'all') for (const q of b.make()) {
    w.localStorage.removeItem('stat:fizica');
    gresit(q);
    const g = salvate()[0];
    assert.ok(g.q.length < 158 || !g.q.endsWith('…'), 'întrebare trunchiată de statistici: ' + g.q);
    if (q.graf) {
      assert.ok(g.q.includes(`km: ${q.graf.map(x => x[1]).join(', ')}.`), 'fără datele graficului: ' + g.q);
      for (const t of [g.q, g.c]) assert.doesNotMatch(t, /porțiunea [A-H]{2}(?! \()/, 'porțiune fără ore: ' + t);
    }
  }
  w.localStorage.removeItem('stat:fizica');
  const graf = km => ({ type: 'tf', q: 'Pe porțiunea AB mobilul stă pe loc.', answer: true, graf: [[8, 0], [9, km]] });
  gresit(graf(0)); gresit(graf(50));
  assert.equal(salvate().length, 2);
  assert.ok(S.rezumat('fizica').n >= 2);
  assert.deepEqual(p.erori, []);
});

test('numere realiste: biciclistul și mersul pe jos', async () => {
  const { w } = await deschidePagina({});
  const { BANKS, num } = w.__t;
  for (let i = 0; i < 80; i++) for (const q of BANKS.find(b => b.id === 'viteza').make()) {
    const t = q.q.replace(/<\/?b>/g, ''); let m;
    if ((m = t.match(/biciclist.*viteza de (\S+) km/))) assert.ok(num(m[1]) <= 20, t);
    if ((m = t.match(/Un elev merge cu (\S+) m\/s/))) assert.ok(num(m[1]) <= 2, t);
  }
});

test('teoria și modul întunecat: luna septembrie, regula multiplilor, contrastul titlurilor', async () => {
  const fs = await import('node:fs'), h = fs.readFileSync(HTML, 'utf8');
  assert.doesNotMatch(h, /martie|\.03\.2026/);
  assert.match(h, /unități mai mici<\/b> \(dm, cm, mm\) numărul crește: se înmulțește cu 10/);
  assert.doesNotMatch(h, /de la metru spre submultipli se împarte/);
  assert.match(h, /măsurare indirectă:<\/b> cu un etalon/);
  assert.match(h, /\.cap\{background:#0d1022!important/);
  assert.match(h, /\.btn\.green\{color:#0d1022\}/);
});
