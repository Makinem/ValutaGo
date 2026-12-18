const API = 'https://api.frankfurter.dev/v2/rates';

const $ = (id) => document.getElementById(id);
const names = new Intl.DisplayNames(['ru'], { type: 'currency' });
const money = (value, code) => `${value.toLocaleString('ru-RU', { maximumFractionDigits: 4 })} ${code}`;
function isCurrency(code) {
  try {
    return /^[A-W]/.test(code) && names.of(code) !== code;
  } catch (error) {
    return false;
  }
}

const label = (code) => `${code} — ${names.of(code)}`;

let data = load('rates2', null);
let favorites = load('favCurrencies', ['USD', 'EUR', 'KGS']);
let compare = load('compare', ['EUR', 'RUB', 'KZT']);
let history = load('history', []);
let days = 7;
let chartRequest = 0;

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(error);
  }
}

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const convert = (amount, from, to) => (amount / data.rates[from]) * data.rates[to];
const getAmount = () => ($('amount').value === '' ? NaN : Number($('amount').value));

function fillSelects() {
  const codes = Object.keys(data.rates).filter(isCurrency).sort();
  const starred = favorites.filter((code) => codes.includes(code));
  [['from', 'USD'], ['to', 'KGS'], ['add', 'CNY']].forEach(([id, fallback]) => {
    const select = $(id);
    const value = select.value || (data.rates[fallback] ? fallback : codes[0]);
    const group = document.createElement('optgroup');
    group.label = 'Избранные';
    group.append(...starred.map((code) => new Option(label(code), code)));
    const all = document.createElement('optgroup');
    all.label = 'Все валюты';
    all.append(...codes.filter((code) => !starred.includes(code)).map((code) => new Option(label(code), code)));
    select.replaceChildren(group, all);
    select.value = value;
  });
}

function button(text, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = text;
  el.addEventListener('click', onClick);
  return el;
}

function item(text, ...extra) {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = text;
  li.append(span, ...extra);
  return li;
}

function update() {
  if (!data) return;
  const amount = getAmount();
  const from = $('from').value;
  const to = $('to').value;

  $('result').textContent = amount >= 0 ? money(convert(amount, from, to), to) : 'Введите сумму';
  $('rate').textContent = `1 ${from} = ${money(convert(1, from, to), to)}`;
  $('amount-code').textContent = from;
  $('result-badge').textContent = to;
  $('save').classList.toggle('active', favorites.includes(to));

  $('compare').replaceChildren(...compare.filter((code) => data.rates[code]).map((code) =>
    item(
      amount >= 0 ? money(convert(amount, from, code), code) : code,
      button('Убрать', () => {
        compare = compare.filter((c) => c !== code);
        store('compare', compare);
        update();
      })
    )));
}

function renderFavorites() {
  $('favorites').replaceChildren(...favorites.map((code) => {
    const actions = document.createElement('div');
    actions.className = 'actions-inline';
    actions.append(
      button('Выбрать', () => {
        if (!data) return;
        $('to').value = code;
        update();
        loadChart();
      }),
      button('Удалить', () => {
        favorites = favorites.filter((c) => c !== code);
        saveFavorites();
      })
    );
    return item(label(code), actions);
  }));
  if (!favorites.length) $('favorites').textContent = 'Пока нет избранных валют.';
}

function saveFavorites() {
  store('favCurrencies', favorites);
  if (data) {
    fillSelects();
    update();
  }
  renderFavorites();
}

function renderHistory() {
  $('history').replaceChildren(...history.map((row, index) =>
    item(`${row.date}: ${row.text}`, button('Удалить', () => {
      history.splice(index, 1);
      store('history', history);
      renderHistory();
    }))));
  if (!history.length) $('history').textContent = 'История пуста.';
}

function drawChart(points) {
  const values = points.map((p) => p.rate);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const line = values.map((v, i) =>
    `${(i / (values.length - 1)) * 600},${180 - ((v - min) / range) * 160}`).join(' ');
  $('line').setAttribute('points', line);
  $('area').setAttribute('points', `0,200 ${line} 600,200`);

  const first = values[0];
  const last = values.at(-1);
  const delta = first ? ((last - first) / first) * 100 : 0;
  $('stat-change').textContent = `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}%`;
  $('stat-min').textContent = min.toLocaleString('ru-RU', { maximumFractionDigits: 4 });
  $('stat-max').textContent = max.toLocaleString('ru-RU', { maximumFractionDigits: 4 });

  $('chart-info').textContent =
    `${points[0].date} — ${points.at(-1).date}. Минимум: ${min}, максимум: ${max}`;
}

async function loadChart() {
  if (!data) return;
  const from = $('from').value;
  const to = $('to').value;
  const request = ++chartRequest;
  $('line').setAttribute('points', '');
  $('area').setAttribute('points', '');
  $('stat-change').textContent = '—';
  $('stat-min').textContent = '—';
  $('stat-max').textContent = '—';
  $('chart-title').textContent = `График ${from} → ${to}`;
  if (from === to) {
    $('chart-info').textContent = 'Выберите две разные валюты.';
    return;
  }
  $('chart-info').textContent = 'Загружаем график…';
  const start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  try {
    const points = await getJSON(`${API}?from=${start}&base=${from}&quotes=${to}`);
    if (request !== chartRequest) return;
    if (points.length < 2) {
      $('chart-info').textContent = 'Недостаточно данных для графика.';
      return;
    }
    points.sort((a, b) => a.date.localeCompare(b.date));
    drawChart(points);
  } catch (error) {
    console.error(error);
    if (request === chartRequest) $('chart-info').textContent = 'Не удалось загрузить график.';
  }
}

function showStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

async function loadRates() {
  $('refresh').disabled = true;
  showStatus('Загружаем курс…');
  try {
    const rows = await getJSON(`${API}?base=USD`);
    if (!Array.isArray(rows) || !rows.length) throw new Error('Пустой ответ API');
    const rates = { USD: 1 };
    rows.filter((row) => isCurrency(row.quote)).forEach((row) => { rates[row.quote] = row.rate; });
    data = { rates, date: rows.map((row) => row.date).sort().at(-1) };
    store('rates2', data);
    showStatus(`Курс от ${data.date}`);
  } catch (error) {
    console.error(error);
    showStatus(data
      ? `Нет связи. Показан сохранённый курс от ${data.date}`
      : 'Не удалось загрузить курс. Проверьте интернет и нажмите «Обновить курс».', true);
  } finally {
    if (data) {
      fillSelects();
      update();
      loadChart();
    } else {
      $('result').textContent = 'Курс недоступен';
    }
    $('refresh').disabled = false;
  }
}

$('amount').addEventListener('input', update);

['from', 'to'].forEach((id) => $(id).addEventListener('change', () => {
  update();
  loadChart();
}));

$('swap').addEventListener('click', () => {
  [$('from').value, $('to').value] = [$('to').value, $('from').value];
  update();
  loadChart();
});

$('save').addEventListener('click', () => {
  const code = $('to').value;
  if (!data || favorites.includes(code)) return;
  favorites.push(code);
  saveFavorites();
});

$('add-btn').addEventListener('click', () => {
  const code = $('add').value;
  if (!data || compare.includes(code)) return;
  compare.push(code);
  store('compare', compare);
  update();
});

$('remember').addEventListener('click', () => {
  const amount = getAmount();
  if (!data || !(amount >= 0)) return;
  history.unshift({
    text: `${money(amount, $('from').value)} = ${$('result').textContent}`,
    date: new Date().toLocaleDateString('ru-RU')
  });
  history = history.slice(0, 10);
  store('history', history);
  renderHistory();
});

$('clear').addEventListener('click', () => {
  history = [];
  store('history', history);
  renderHistory();
});

document.querySelectorAll('[data-days]').forEach((el) => el.addEventListener('click', () => {
  days = Number(el.dataset.days);
  document.querySelectorAll('[data-days]').forEach((b) => b.setAttribute('aria-pressed', b === el));
  loadChart();
}));

$('refresh').addEventListener('click', loadRates);

renderFavorites();
renderHistory();
loadRates();