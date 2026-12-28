// js/main.js
// Состояние, переключение эффектов, старт приложения.

(function () {
  "use strict";

  const { computeClassification } = window.Alchemy.analysis;
  const ui = window.Alchemy.ui;

  const state = {
    selectedEffects: new Set(),
    pureOnly: true,                 // "Чистые зелья" — включено по умолчанию
    onlySelectedIngredients: false, // "Только с выбранными эффектами" — выключено
    ingredientsSearch: "",          // строка поиска по ингредиентам
    addableByPair: new Set(),
    addableByTripleOnly: new Set(),
    incompatibleEffects: new Set(),
    onToggleEffect: null,
  };

  function toggleEffect(effId) {
    if (state.selectedEffects.has(effId)) {
      state.selectedEffects.delete(effId);
    } else {
      state.selectedEffects.add(effId);
    }
    renderAll();
  }

  state.onToggleEffect = toggleEffect;

  function applyClassification() {
    const cls = computeClassification(state.selectedEffects, state.pureOnly);
    state.addableByPair = cls.addableByPair;
    state.addableByTripleOnly = cls.addableByTripleOnly;
    state.incompatibleEffects = cls.incompatible;
  }

  function renderAll() {
    applyClassification();
    ui.renderAll(state);
  }

  function bindPureToggle() {
    const checkbox = document.getElementById("pure-toggle");
    if (!checkbox) return;
    checkbox.checked = state.pureOnly;
    checkbox.addEventListener("change", () => {
      state.pureOnly = checkbox.checked;
      renderAll();
    });
  }

  function bindOnlySelectedToggle() {
    const checkbox = document.getElementById("only-selected-toggle");
    if (!checkbox) return;
    checkbox.checked = state.onlySelectedIngredients;
    checkbox.addEventListener("change", () => {
      state.onlySelectedIngredients = checkbox.checked;
      renderAll();
    });
  }

  function bindIngredientsSearch() {
    const input = document.getElementById("ingredients-search-input");
    if (!input) return;
    input.value = state.ingredientsSearch;
    input.addEventListener("input", () => {
      state.ingredientsSearch = input.value;
      // Перерисовываем только ингредиенты — остальное не зависит от поиска
      ui.renderIngredients(state);
    });
  }

  function bindResetEffects() {
    const btn = document.getElementById("reset-effects-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      state.selectedEffects.clear();
      renderAll();
    });
  }

  // Старт
  bindPureToggle();
  bindOnlySelectedToggle();
  bindIngredientsSearch();
  bindResetEffects();
  renderAll();
})();