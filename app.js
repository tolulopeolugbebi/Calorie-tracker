// ===== CalorieFlow — Smart Calorie Tracker =====
// Vanilla JS with localStorage persistence

(function () {
  'use strict';

  // ===== CONSTANTS =====
  const STORAGE_KEYS = {
    ENTRIES: 'calorieflow_entries',
    SETTINGS: 'calorieflow_settings',
  };

  const MEAL_ICONS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  // ===== STATE =====
  let entries = [];
  let settings = { ...DEFAULT_SETTINGS };
  let activeFilter = 'all';

  // ===== DOM REFS =====
  const $ = (id) => document.getElementById(id);
  const dom = {
    headerDate: $('header-date'),
    ringProgress: $('ring-progress'),
    ringCalories: $('ring-calories'),
    statRemaining: $('stat-remaining'),
    statGoal: $('stat-goal'),
    proteinRing: $('protein-ring'),
    carbsRing: $('carbs-ring'),
    fatRing: $('fat-ring'),
    proteinValue: $('protein-value'),
    carbsValue: $('carbs-value'),
    fatValue: $('fat-value'),
    proteinGoalDisplay: $('protein-goal-display'),
    carbsGoalDisplay: $('carbs-goal-display'),
    fatGoalDisplay: $('fat-goal-display'),
    entryForm: $('entry-form'),
    entryName: $('entry-name'),
    entryCalories: $('entry-calories'),
    entryMeal: $('entry-meal'),
    entryProtein: $('entry-protein'),
    entryCarbs: $('entry-carbs'),
    entryFat: $('entry-fat'),
    logList: $('log-list'),
    logEmpty: $('log-empty'),
    mealTabs: $('meal-tabs'),
    weeklyChart: $('weekly-chart'),
    btnSettings: $('btn-settings'),
    modalOverlay: $('modal-overlay'),
    btnCloseModal: $('btn-close-modal'),
    settingsForm: $('settings-form'),
    settingCalorieGoal: $('setting-calorie-goal'),
    settingProteinGoal: $('setting-protein-goal'),
    settingCarbsGoal: $('setting-carbs-goal'),
    settingFatGoal: $('setting-fat-goal'),
    btnClearData: $('btn-clear-data'),
    toastContainer: $('toast-container'),
  };

  // ===== UTILITIES =====
  function getTodayKey() {
    return new Date().toISOString().split('T')[0];
  }

  function getDateKey(date) {
    return date.toISOString().split('T')[0];
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getDayLabel(date) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[date.getDay()];
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ===== STORAGE =====
  function loadData() {
    try {
      const savedEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      if (savedEntries) {
        entries = JSON.parse(savedEntries);
      }
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        settings = { ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) };
      }
    } catch (e) {
      console.error('Error loading data:', e);
      entries = [];
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    } catch (e) {
      console.error('Error saving entries:', e);
      showToast('Failed to save data', 'error');
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Error saving settings:', e);
    }
  }

  // ===== TODAY'S ENTRIES =====
  function getTodayEntries() {
    const today = getTodayKey();
    return entries.filter((e) => e.date === today);
  }

  function getTodayTotals() {
    const todayEntries = getTodayEntries();
    return todayEntries.reduce(
      (acc, entry) => ({
        calories: acc.calories + (entry.calories || 0),
        protein: acc.protein + (entry.protein || 0),
        carbs: acc.carbs + (entry.carbs || 0),
        fat: acc.fat + (entry.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  // ===== RING ANIMATIONS =====
  function animateRing() {
    const totals = getTodayTotals();
    const circumference = 2 * Math.PI * 78; // ~490
    const progress = Math.min(totals.calories / settings.calorieGoal, 1);
    const offset = circumference - progress * circumference;

    dom.ringProgress.style.strokeDasharray = circumference;
    dom.ringProgress.style.strokeDashoffset = offset;

    // Animate calorie number
    animateNumber(dom.ringCalories, totals.calories);
    const remaining = Math.max(settings.calorieGoal - totals.calories, 0);
    animateNumber(dom.statRemaining, remaining);
    dom.statGoal.textContent = settings.calorieGoal.toLocaleString();
  }

  function animateMacroRings() {
    const totals = getTodayTotals();
    const circumference = 2 * Math.PI * 30; // ~188.5

    // Protein
    const proteinProgress = Math.min(totals.protein / settings.proteinGoal, 1);
    dom.proteinRing.style.strokeDasharray = circumference;
    dom.proteinRing.style.strokeDashoffset = circumference - proteinProgress * circumference;
    dom.proteinValue.textContent = totals.protein + 'g';
    dom.proteinGoalDisplay.textContent = '/ ' + settings.proteinGoal + 'g';

    // Carbs
    const carbsProgress = Math.min(totals.carbs / settings.carbsGoal, 1);
    dom.carbsRing.style.strokeDasharray = circumference;
    dom.carbsRing.style.strokeDashoffset = circumference - carbsProgress * circumference;
    dom.carbsValue.textContent = totals.carbs + 'g';
    dom.carbsGoalDisplay.textContent = '/ ' + settings.carbsGoal + 'g';

    // Fat
    const fatProgress = Math.min(totals.fat / settings.fatGoal, 1);
    dom.fatRing.style.strokeDasharray = circumference;
    dom.fatRing.style.strokeDashoffset = circumference - fatProgress * circumference;
    dom.fatValue.textContent = totals.fat + 'g';
    dom.fatGoalDisplay.textContent = '/ ' + settings.fatGoal + 'g';
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
    if (current === target) return;

    const duration = 600;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }
    requestAnimationFrame(update);
  }

  // ===== RENDER LOG =====
  function renderLog() {
    const todayEntries = getTodayEntries();
    const filtered =
      activeFilter === 'all'
        ? todayEntries
        : todayEntries.filter((e) => e.meal === activeFilter);

    // Clear existing entries (keep empty state)
    const existingEntries = dom.logList.querySelectorAll('.log-entry');
    existingEntries.forEach((el) => el.remove());

    if (filtered.length === 0) {
      dom.logEmpty.style.display = 'flex';
    } else {
      dom.logEmpty.style.display = 'none';
      // Render in reverse (newest first)
      [...filtered].reverse().forEach((entry, index) => {
        const el = createLogEntry(entry, index);
        dom.logList.appendChild(el);
      });
    }
  }

  function createLogEntry(entry, index) {
    const div = document.createElement('div');
    div.className = 'log-entry';
    div.style.animationDelay = index * 0.05 + 's';

    const icon = MEAL_ICONS[entry.meal] || '🍽️';

    div.innerHTML = `
      <div class="log-entry-icon ${entry.meal}">${icon}</div>
      <div class="log-entry-info">
        <div class="log-entry-name">${escapeHtml(entry.name)}</div>
        <div class="log-entry-macros">
          ${entry.protein ? `<span class="log-entry-macro protein">P: <span>${entry.protein}g</span></span>` : ''}
          ${entry.carbs ? `<span class="log-entry-macro carbs">C: <span>${entry.carbs}g</span></span>` : ''}
          ${entry.fat ? `<span class="log-entry-macro fat">F: <span>${entry.fat}g</span></span>` : ''}
        </div>
      </div>
      <span class="log-entry-calories">${entry.calories} cal</span>
      <button class="log-entry-delete" data-id="${entry.id}" aria-label="Delete entry">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
      </button>
    `;

    // Delete handler
    const deleteBtn = div.querySelector('.log-entry-delete');
    deleteBtn.addEventListener('click', () => deleteEntry(entry.id));

    return div;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ===== WEEKLY CHART =====
  function renderWeeklyChart() {
    dom.weeklyChart.innerHTML = '';
    const today = new Date();
    const todayKey = getTodayKey();

    // Get last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      days.push(date);
    }

    // Find max calories for scaling
    const dailyTotals = days.map((date) => {
      const key = getDateKey(date);
      return entries
        .filter((e) => e.date === key)
        .reduce((sum, e) => sum + (e.calories || 0), 0);
    });

    const maxCals = Math.max(...dailyTotals, settings.calorieGoal);

    days.forEach((date, i) => {
      const key = getDateKey(date);
      const cals = dailyTotals[i];
      const isToday = key === todayKey;
      const heightPercent = maxCals > 0 ? (cals / maxCals) * 100 : 0;

      const wrapper = document.createElement('div');
      wrapper.className = 'chart-bar-wrapper';

      wrapper.innerHTML = `
        <span class="chart-bar-value">${cals > 0 ? cals : ''}</span>
        <div class="chart-bar-track">
          <div class="chart-bar ${isToday ? 'today' : ''}" style="height: 0%"></div>
        </div>
        <span class="chart-bar-label ${isToday ? 'today' : ''}">${getDayLabel(date)}</span>
      `;

      dom.weeklyChart.appendChild(wrapper);

      // Animate bar height
      requestAnimationFrame(() => {
        setTimeout(() => {
          const bar = wrapper.querySelector('.chart-bar');
          bar.style.height = Math.max(heightPercent, 2) + '%';
        }, i * 80);
      });
    });
  }

  // ===== ENTRY MANAGEMENT =====
  function addEntry(name, calories, meal, protein, carbs, fat) {
    const entry = {
      id: generateId(),
      date: getTodayKey(),
      timestamp: Date.now(),
      name: name.trim(),
      calories: parseInt(calories) || 0,
      meal: meal,
      protein: parseInt(protein) || 0,
      carbs: parseInt(carbs) || 0,
      fat: parseInt(fat) || 0,
    };

    entries.push(entry);
    saveEntries();
    updateUI();
    showToast(`Added ${entry.name} — ${entry.calories} cal`, 'success');
  }

  function deleteEntry(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    entries = entries.filter((e) => e.id !== id);
    saveEntries();
    updateUI();
    showToast(`Removed ${entry.name}`, 'info');
  }

  // ===== TOAST =====
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        ${type === 'success' ? '<path d="M20 6L9 17l-5-5"/>' : type === 'error' ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>' : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'}
      </svg>
      ${message}
    `;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===== UI UPDATE =====
  function updateUI() {
    animateRing();
    animateMacroRings();
    renderLog();
    renderWeeklyChart();
  }

  // ===== SETTINGS =====
  function openSettings() {
    dom.settingCalorieGoal.value = settings.calorieGoal;
    dom.settingProteinGoal.value = settings.proteinGoal;
    dom.settingCarbsGoal.value = settings.carbsGoal;
    dom.settingFatGoal.value = settings.fatGoal;
    dom.modalOverlay.classList.add('active');
  }

  function closeSettings() {
    dom.modalOverlay.classList.remove('active');
  }

  function saveSettingsFromForm() {
    settings.calorieGoal = parseInt(dom.settingCalorieGoal.value) || DEFAULT_SETTINGS.calorieGoal;
    settings.proteinGoal = parseInt(dom.settingProteinGoal.value) || DEFAULT_SETTINGS.proteinGoal;
    settings.carbsGoal = parseInt(dom.settingCarbsGoal.value) || DEFAULT_SETTINGS.carbsGoal;
    settings.fatGoal = parseInt(dom.settingFatGoal.value) || DEFAULT_SETTINGS.fatGoal;
    saveSettings();
    closeSettings();
    updateUI();
    showToast('Settings saved!', 'success');
  }

  function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
      entries = [];
      saveEntries();
      closeSettings();
      updateUI();
      showToast('All data cleared', 'info');
    }
  }

  // ===== EVENT LISTENERS =====
  function setupEventListeners() {
    // Form submission
    dom.entryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = dom.entryName.value;
      const calories = dom.entryCalories.value;
      const meal = dom.entryMeal.value;
      const protein = dom.entryProtein.value;
      const carbs = dom.entryCarbs.value;
      const fat = dom.entryFat.value;

      if (!name || !calories) return;

      addEntry(name, calories, meal, protein, carbs, fat);
      dom.entryForm.reset();
      dom.entryName.focus();
    });

    // Meal filter tabs
    dom.mealTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if (!tab) return;

      dom.mealTabs.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.meal;
      renderLog();
    });

    // Settings
    dom.btnSettings.addEventListener('click', openSettings);
    dom.btnCloseModal.addEventListener('click', closeSettings);
    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) closeSettings();
    });

    dom.settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveSettingsFromForm();
    });

    dom.btnClearData.addEventListener('click', clearAllData);

    // Keyboard: Escape closes modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.modalOverlay.classList.contains('active')) {
        closeSettings();
      }
    });
  }

  // ===== INIT =====
  function init() {
    // Set date
    dom.headerDate.textContent = formatDate(new Date());

    // Load data
    loadData();

    // Setup events
    setupEventListeners();

    // Initial render
    updateUI();
  }

  // Go!
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
