'use strict';

/* Smoke Tracker — lógica.
   Todos los registros viven únicamente en localStorage de este dispositivo.
   Sin cuentas, sin red, sin gamificación. */

const STORAGE_KEY = 'smokeTracker.records.v1';

const REASONS = [
  'Placer',
  'Aburrimiento',
  'Estrés',
  'Recompensa por terminar una tarea',
  'Ansiedad',
  'Necesidad de nicotina',
  'Costumbre',
  'Estoy en el baño',
  'Otro'
];

const MOODS = [
  'Feliz',
  'Tranquilo',
  'Cansado',
  'Estresado',
  'Ansioso',
  'Aburrido',
  'Triste',
  'Motivado'
];

/* ---------- Estado ---------- */

let records = loadRecords();
let editingId = null;
const selectedReasons = new Set();
const selectedMoods = new Set();

/* ---------- Elementos ---------- */

const $ = (id) => document.getElementById(id);
const elDate = $('today-date');
const elCount = $('today-count');
const elSince = $('time-since');
const elForm = $('form-section');
const elFormTitle = $('form-title');
const elFormMeta = $('form-meta');
const elNote = $('note');

/* ---------- Persistencia ---------- */

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        typeof r.timestamp === 'number' &&
        Array.isArray(r.reasons) &&
        Array.isArray(r.moods)
    );
  } catch (e) {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/* ---------- Fechas (hora local) ---------- */

function pad(n) {
  return String(n).padStart(2, '0');
}

function dayKey(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function formatDateLong(date) {
  const text = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDayShort(date) {
  const text = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatTime(date) {
  return pad(date.getHours()) + ':' + pad(date.getMinutes());
}

function formatDateTime(date) {
  return formatDayShort(date) + ', ' + formatTime(date);
}

/* Tiempo transcurrido desde una marca de tiempo, en texto neutro. */
function timeSinceText(timestamp) {
  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) return 'Ahora mismo';
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Hace un momento';
  if (minutes < 60) return 'Hace ' + minutes + ' min';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return 'Hace ' + hours + ' h';
  return 'Hace ' + hours + ' h ' + rest + ' min';
}

/* ---------- Render: pantalla principal ---------- */

function renderToday() {
  const now = new Date();
  elDate.textContent = formatDateLong(now);

  const today = records.filter((r) => dayKey(new Date(r.timestamp)) === dayKey(now));
  elCount.textContent = String(today.length);

  if (today.length === 0) {
    elSince.textContent = 'Sin registros hoy';
    return;
  }
  const last = today.reduce((a, b) => (a.timestamp > b.timestamp ? a : b));
  elSince.textContent = 'Último cigarro: ' + timeSinceText(last.timestamp);
}

/* ---------- Render: estadísticas ---------- */

function countBy(recordsList, keyFn) {
  const map = new Map();
  for (const r of recordsList) {
    for (const key of keyFn(r)) {
      map.set(key, (map.get(key) || 0) + 1);
    }
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

function listItem(label, count, unit) {
  const li = document.createElement('li');
  const spanLabel = document.createElement('span');
  spanLabel.textContent = label;
  const spanCount = document.createElement('span');
  spanCount.className = 'top-count';
  spanCount.textContent = count + ' ' + unit;
  li.append(spanLabel, spanCount);
  return li;
}

function emptyItem(text) {
  const li = document.createElement('li');
  li.className = 'empty';
  li.textContent = text;
  return li;
}

function renderStats() {
  const now = new Date();

  /* Últimos 7 días y promedio diario */
  const last7 = [];
  let total7 = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const count = records.filter((r) => dayKey(new Date(r.timestamp)) === dayKey(d)).length;
    last7.push({ date: d, count });
    total7 += count;
  }
  $('avg-daily').textContent = (total7 / 7).toFixed(1).replace('.', ',');

  /* Promedio semanal (últimas 4 semanas = 28 días) */
  const since28 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27);
  const total28 = records.filter((r) => new Date(r.timestamp) >= since28).length;
  $('avg-weekly').textContent = (total28 / 4).toFixed(1).replace('.', ',');

  /* Lista de últimos 7 días */
  const ulDays = $('last-7-days');
  ulDays.textContent = '';
  for (const { date, count } of last7) {
    const label = dayKey(date) === dayKey(now) ? 'Hoy' : formatDayShort(date);
    const li = document.createElement('li');
    const spanLabel = document.createElement('span');
    spanLabel.textContent = label;
    const spanCount = document.createElement('span');
    spanCount.className = 'day-count';
    spanCount.textContent = String(count);
    li.append(spanLabel, spanCount);
    ulDays.appendChild(li);
  }

  /* Motivos y estados de ánimo más frecuentes */
  const ulReasons = $('top-reasons');
  ulReasons.textContent = '';
  const topReasons = countBy(records, (r) => r.reasons).slice(0, 5);
  if (topReasons.length === 0) {
    ulReasons.appendChild(emptyItem('Sin registros todavía.'));
  } else {
    for (const [reason, count] of topReasons) {
      ulReasons.appendChild(listItem(reason, count, count === 1 ? 'vez' : 'veces'));
    }
  }

  const ulMoods = $('top-moods');
  ulMoods.textContent = '';
  const topMoods = countBy(records, (r) => r.moods).slice(0, 5);
  if (topMoods.length === 0) {
    ulMoods.appendChild(emptyItem('Sin registros todavía.'));
  } else {
    for (const [mood, count] of topMoods) {
      ulMoods.appendChild(listItem(mood, count, count === 1 ? 'vez' : 'veces'));
    }
  }

  /* Horarios con más registros (por hora del día, 0-23) */
  const ulHours = $('top-hours');
  ulHours.textContent = '';
  const topHours = countBy(records, (r) => [new Date(r.timestamp).getHours()]).slice(0, 5);
  if (topHours.length === 0) {
    ulHours.appendChild(emptyItem('Sin registros todavía.'));
  } else {
    for (const [hour, count] of topHours) {
      const label = pad(hour) + ':00 – ' + pad(hour) + ':59';
      ulHours.appendChild(listItem(label, count, count === 1 ? 'cigarro' : 'cigarros'));
    }
  }
}

/* ---------- Render: historial ---------- */

function renderHistory() {
  const container = $('history');
  container.textContent = '';

  if (records.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'Sin registros todavía. Cuando registres tu primer cigarro aparecerá aquí.';
    container.appendChild(p);
    return;
  }

  const sorted = [...records].sort((a, b) => b.timestamp - a.timestamp);
  let currentDay = null;

  for (const record of sorted) {
    const date = new Date(record.timestamp);
    const key = dayKey(date);
    if (key !== currentDay) {
      currentDay = key;
      const h = document.createElement('p');
      h.className = 'history-day';
      h.textContent = key === dayKey(new Date()) ? 'Hoy' : formatDayShort(date);
      container.appendChild(h);
    }

    const div = document.createElement('div');
    div.className = 'record';

    const top = document.createElement('div');
    top.className = 'record-top';
    const time = document.createElement('span');
    time.className = 'record-time';
    time.textContent = formatTime(date);
    const actions = document.createElement('div');
    actions.className = 'record-actions';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'icon-btn';
    btnEdit.textContent = 'Editar';
    btnEdit.setAttribute('aria-label', 'Editar registro de las ' + formatTime(date));
    btnEdit.addEventListener('click', () => openForm(record));

    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'icon-btn delete';
    btnDelete.textContent = 'Eliminar';
    btnDelete.setAttribute('aria-label', 'Eliminar registro de las ' + formatTime(date));
    btnDelete.addEventListener('click', () => deleteRecord(record));

    actions.append(btnEdit, btnDelete);
    top.append(time, actions);
    div.appendChild(top);

    const details = [];
    if (record.reasons.length > 0) details.push('Motivo: ' + record.reasons.join(', '));
    if (record.moods.length > 0) details.push('Ánimo: ' + record.moods.join(', '));
    if (details.length > 0) {
      const p = document.createElement('p');
      p.className = 'record-detail';
      p.textContent = details.join(' · ');
      div.appendChild(p);
    }

    if (record.note && record.note.trim() !== '') {
      const p = document.createElement('p');
      p.className = 'record-note';
      p.textContent = record.note;
      div.appendChild(p);
    }

    container.appendChild(div);
  }
}

function renderAll() {
  renderToday();
  renderStats();
  renderHistory();
}

/* ---------- Formulario ---------- */

function buildChips(containerId, options, selectedSet) {
  const container = $(containerId);
  container.textContent = '';
  for (const option of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.textContent = option;
    btn.setAttribute('aria-pressed', selectedSet.has(option) ? 'true' : 'false');
    btn.addEventListener('click', () => {
      if (selectedSet.has(option)) {
        selectedSet.delete(option);
      } else {
        selectedSet.add(option);
      }
      btn.setAttribute('aria-pressed', selectedSet.has(option) ? 'true' : 'false');
    });
    container.appendChild(btn);
  }
}

function openForm(recordToEdit) {
  editingId = recordToEdit ? recordToEdit.id : null;
  selectedReasons.clear();
  selectedMoods.clear();
  if (recordToEdit) {
    for (const r of recordToEdit.reasons) selectedReasons.add(r);
    for (const m of recordToEdit.moods) selectedMoods.add(m);
    elNote.value = recordToEdit.note || '';
    elFormTitle.textContent = 'Editar registro';
    elFormMeta.textContent = 'Registrado el ' + formatDateTime(new Date(recordToEdit.timestamp)) + '. La fecha y hora no cambian al editar.';
  } else {
    elNote.value = '';
    elFormTitle.textContent = 'Registrar cigarro';
    elFormMeta.textContent = 'Se guardará con la fecha y hora actuales.';
  }
  buildChips('reasons-chips', REASONS, selectedReasons);
  buildChips('moods-chips', MOODS, selectedMoods);
  elForm.hidden = false;
  elForm.scrollIntoView({ block: 'start' });
}

function closeForm() {
  editingId = null;
  selectedReasons.clear();
  selectedMoods.clear();
  elNote.value = '';
  elForm.hidden = true;
}

function saveForm() {
  const note = elNote.value.trim();
  if (editingId) {
    const record = records.find((r) => r.id === editingId);
    if (record) {
      record.reasons = [...selectedReasons];
      record.moods = [...selectedMoods];
      record.note = note;
    }
  } else {
    records.push({
      id: newId(),
      timestamp: Date.now(),
      reasons: [...selectedReasons],
      moods: [...selectedMoods],
      note
    });
  }
  saveRecords();
  closeForm();
  renderAll();
}

function deleteRecord(record) {
  const date = new Date(record.timestamp);
  if (!window.confirm('¿Eliminar el registro de las ' + formatTime(date) + ' del ' + formatDayShort(date) + '?')) {
    return;
  }
  records = records.filter((r) => r.id !== record.id);
  saveRecords();
  renderAll();
}

/* ---------- Exportar CSV ---------- */

function csvEscape(value) {
  const text = String(value == null ? '' : value);
  if (/[",\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

function exportCSV() {
  if (records.length === 0) {
    window.alert('No hay registros para exportar todavía.');
    return;
  }
  const lines = ['fecha,hora,motivos,estados de ánimo,nota'];
  const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);
  for (const r of sorted) {
    const date = new Date(r.timestamp);
    lines.push(
      [
        csvEscape(dayKey(date)),
        csvEscape(formatTime(date)),
        csvEscape(r.reasons.join(' | ')),
        csvEscape(r.moods.join(' | ')),
        csvEscape(r.note || '')
      ].join(',')
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const now = new Date();
  a.href = url;
  a.download = 'smoke-tracker-' + dayKey(now) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------- Arranque ---------- */

$('btn-add').addEventListener('click', () => openForm(null));
$('btn-save').addEventListener('click', saveForm);
$('btn-cancel').addEventListener('click', closeForm);
$('btn-export').addEventListener('click', exportCSV);

renderAll();

/* Actualizar el tiempo transcurrido cada minuto. */
setInterval(renderToday, 60000);

/* Service worker para uso sin conexión (PWA). */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* Sin service worker la app sigue funcionando; solo pierde el modo offline. */
    });
  });
}
