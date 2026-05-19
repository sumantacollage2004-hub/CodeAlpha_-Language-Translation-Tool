// ── Storage Helpers ─────────────────────────────────────────
const STORAGE_KEY = 'pulse_activities';

function loadActivities() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveActivities(arr) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

// ── Date Helpers ────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function dayLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
}
function last7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

// ── Exercise Icon Map ───────────────────────────────────────
const ICONS = {
  Running:'🏃', Cycling:'🚴', Swimming:'🏊', Gym:'🏋️',
  Yoga:'🧘', Walking:'🚶', HIIT:'⚡', Other:'💪'
};

// ── Tips ────────────────────────────────────────────────────
const TIPS = [
  "Consistency beats intensity. Show up every day!",
  "Hydrate well — drink water before, during, and after exercise.",
  "Rest days are just as important as workout days.",
  "Aim for 150 minutes of moderate activity per week.",
  "Track your progress — it's the best motivation.",
  "Every step counts. Don't wait for the perfect moment.",
  "Small wins compound into big results over time.",
];

// ── Goals ───────────────────────────────────────────────────
const GOALS = { steps: 10000, calories: 500, time: 60, workouts: 2 };

// ── Page Switching ──────────────────────────────────────────
function switchPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelector(`[data-page="${name}"]`).classList.add('active');
  if (name === 'dashboard') renderDashboard();
  if (name === 'history')   renderHistory();
  if (name === 'log')       renderQuickStats();
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => switchPage(item.dataset.page));
});

// ── Sidebar Date ────────────────────────────────────────────
(function() {
  const d = new Date();
  const opts = { weekday:'long', month:'short', day:'numeric' };
  document.getElementById('sidebarDate').textContent = d.toLocaleDateString('en-US', opts);
})();

// ── Dashboard Render ────────────────────────────────────────
function renderDashboard() {
  const activities = loadActivities();
  const today = todayStr();
  const todayActs = activities.filter(a => a.date === today);

  // Totals
  const totalSteps    = todayActs.reduce((s, a) => s + (a.steps || 0), 0);
  const totalCals     = todayActs.reduce((s, a) => s + a.calories, 0);
  const totalTime     = todayActs.reduce((s, a) => s + a.duration, 0);
  const totalWorkouts = todayActs.length;

  // Rings
  setRing('Steps',    totalSteps,    GOALS.steps,    totalSteps.toLocaleString());
  setRing('Cal',      totalCals,     GOALS.calories, totalCals);
  setRing('Time',     totalTime,     GOALS.time,     totalTime);
  setRing('Workouts', totalWorkouts, GOALS.workouts, totalWorkouts);

  // Today's list
  const list = document.getElementById('todayList');
  if (todayActs.length === 0) {
    list.innerHTML = '<li class="empty-state">No activities logged today.<br>Hit <strong>+ Log Activity</strong> to start!</li>';
  } else {
    list.innerHTML = todayActs.slice().reverse().map(a => `
      <li class="act-item">
        <span class="act-icon">${ICONS[a.exercise] || '💪'}</span>
        <div class="act-info">
          <p class="act-name">${a.exercise}</p>
          <p class="act-meta">${a.duration} min${a.steps ? ' · ' + a.steps.toLocaleString() + ' steps' : ''}</p>
        </div>
        <span class="act-cal">${a.calories} kcal</span>
      </li>
    `).join('');
  }

  // Weekly bar chart
  renderBarChart(activities);
}

function setRing(id, val, goal, displayVal) {
  const pct = Math.min(val / goal, 1);
  const fill = document.getElementById('ring' + id + 'Fill');
  if (fill) fill.style.setProperty('--pct', pct);
  const valEl = document.getElementById(id.toLowerCase() === 'cal' ? 'calVal' :
                id.toLowerCase() === 'steps' ? 'stepsVal' :
                id.toLowerCase() === 'time' ? 'timeVal' : 'workoutsVal');
  if (valEl) {
    valEl.textContent = typeof displayVal === 'number'
      ? displayVal.toLocaleString() : displayVal;
  }
}

function renderBarChart(activities) {
  const days = last7Days();
  const today = todayStr();

  // Sum calories per day
  const calsByDay = {};
  days.forEach(d => calsByDay[d] = 0);
  activities.forEach(a => { if (calsByDay[a.date] !== undefined) calsByDay[a.date] += a.calories; });

  const maxCal = Math.max(...Object.values(calsByDay), 1);
  const weeklyTotal = Object.values(calsByDay).reduce((s, v) => s + v, 0);

  document.getElementById('weeklyTotal').textContent = weeklyTotal.toLocaleString() + ' kcal this week';

  const chart = document.getElementById('barChart');
  const daysRow = document.getElementById('barDays');

  chart.innerHTML = days.map(d => {
    const h = Math.round((calsByDay[d] / maxCal) * 140);
    const isToday = d === today;
    return `<div class="bar-wrap">
      <div class="bar ${isToday ? 'today-bar' : ''}" style="height:${h}px" data-tip="${calsByDay[d]} kcal"></div>
    </div>`;
  }).join('');

  daysRow.innerHTML = days.map(d =>
    `<span class="bar-day ${d === today ? 'today' : ''}">${dayLabel(d)}</span>`
  ).join('');
}

// ── Quick Stats (Log Page) ──────────────────────────────────
function renderQuickStats() {
  const activities = loadActivities();
  const today = todayStr();
  const todayActs = activities.filter(a => a.date === today);

  const totalCals  = todayActs.reduce((s, a) => s + a.calories, 0);
  const totalTime  = todayActs.reduce((s, a) => s + a.duration, 0);
  const totalSteps = todayActs.reduce((s, a) => s + (a.steps || 0), 0);

  document.getElementById('qsCal').textContent   = totalCals + ' kcal';
  document.getElementById('qsTime').textContent  = totalTime + ' min';
  document.getElementById('qsSteps').textContent = totalSteps.toLocaleString();

  document.getElementById('qsCalBar').style.width   = Math.min((totalCals / GOALS.calories) * 100, 100) + '%';
  document.getElementById('qsTimeBar').style.width  = Math.min((totalTime / GOALS.time) * 100, 100) + '%';
  document.getElementById('qsStepsBar').style.width = Math.min((totalSteps / GOALS.steps) * 100, 100) + '%';

  document.getElementById('tipText').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
}

// ── Exercise Picker ─────────────────────────────────────────
let selectedExercise = 'Running';
document.querySelectorAll('.ex-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.ex-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedExercise = btn.dataset.val;
  });
});

// ── Set today's date as default ─────────────────────────────
document.getElementById('inputDate').value = todayStr();

// ── Log Activity ────────────────────────────────────────────
document.getElementById('btnLog').addEventListener('click', () => {
  const duration = parseInt(document.getElementById('inputDuration').value);
  const calories = parseInt(document.getElementById('inputCalories').value);
  const steps    = parseInt(document.getElementById('inputSteps').value) || 0;
  const date     = document.getElementById('inputDate').value || todayStr();
  const notes    = document.getElementById('inputNotes').value.trim();
  const msg      = document.getElementById('formMsg');

  if (!duration || duration < 1) { showMsg(msg, 'Please enter a valid duration.', 'error'); return; }
  if (!calories || calories < 1) { showMsg(msg, 'Please enter calories burned.', 'error'); return; }

  const activities = loadActivities();
  activities.push({ id: Date.now(), exercise: selectedExercise, duration, calories, steps, date, notes });
  saveActivities(activities);

  // Reset form
  document.getElementById('inputDuration').value = '';
  document.getElementById('inputCalories').value = '';
  document.getElementById('inputSteps').value = '';
  document.getElementById('inputNotes').value = '';
  document.getElementById('inputDate').value = todayStr();

  showMsg(msg, '✓ Activity saved successfully!', 'success');
  renderQuickStats();
});

function showMsg(el, text, type) {
  el.textContent = text;
  el.className = 'form-hint ' + type;
  setTimeout(() => { el.textContent = ''; el.className = 'form-hint'; }, 3000);
}

// ── History ─────────────────────────────────────────────────
function renderHistory() {
  const activities = loadActivities();
  const body = document.getElementById('historyBody');

  if (activities.length === 0) {
    body.innerHTML = '<tr><td colspan="7" class="empty-state">No history yet. Start logging!</td></tr>';
    return;
  }

  body.innerHTML = activities.slice().reverse().map(a => `
    <tr>
      <td>${formatDate(a.date)}</td>
      <td><span class="ex-pill">${ICONS[a.exercise] || '💪'} ${a.exercise}</span></td>
      <td>${a.duration} min</td>
      <td style="color:var(--orange);font-weight:600;">${a.calories} kcal</td>
      <td>${a.steps ? a.steps.toLocaleString() : '—'}</td>
      <td style="color:var(--muted);font-size:0.82rem;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.notes || '—'}</td>
      <td><button class="del-btn" onclick="deleteActivity(${a.id})">✕</button></td>
    </tr>
  `).join('');
}

function formatDate(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function deleteActivity(id) {
  const activities = loadActivities().filter(a => a.id !== id);
  saveActivities(activities);
  renderHistory();
  renderDashboard();
}

document.getElementById('btnClearAll').addEventListener('click', () => {
  if (confirm('Delete all activity history? This cannot be undone.')) {
    saveActivities([]);
    renderHistory();
    renderDashboard();
  }
});

// ── Init ─────────────────────────────────────────────────────
renderDashboard();
