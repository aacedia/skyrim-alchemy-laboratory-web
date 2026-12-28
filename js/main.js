// js/main.js
// Состояние, переключение эффектов, старт приложения.

(function () {
  "use strict";

  const { computeClassification } = window.Alchemy.analysis;
  const ui = window.Alchemy.ui;

  const state = {
    selectedEffects: new Set(),
    ingredientsExpanded: false,
    pureOnly: true, // "Чистые зелья" — включено по умолчанию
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

  function toggleIngredients() {
    state.ingredientsExpanded = !state.ingredientsExpanded;
    ui.applyIngredientsVisibility(state.ingredientsExpanded);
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

  // Старт
  bindPureToggle();
  ui.bindIngredientsToggle(toggleIngredients);
  ui.applyIngredientsVisibility(state.ingredientsExpanded);
  renderAll();
})();