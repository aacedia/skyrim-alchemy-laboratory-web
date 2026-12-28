// js/combos.js
// Расчёт эффектов связки и поиск связок (пары / тройки).

(function () {
  "use strict";

  const { INGREDIENTS } = window.Alchemy.config;

  /**
   * Эффекты связки: эффект появляется, если он есть у >=2 ингредиентов.
   * @param {Array} combo — массив ингредиентов
   * @returns {Set<string>}
   */
  function getComboEffects(combo) {
    const counter = {};
    for (const ing of combo) {
      for (const eff of ing.effects) {
        counter[eff] = (counter[eff] || 0) + 1;
      }
    }
    const result = new Set();
    for (const [eff, cnt] of Object.entries(counter)) {
      if (cnt >= 2) result.add(eff);
    }
    return result;
  }

  /**
   * Поиск связок для выбранных эффектов.
   * Сначала пары (2 ингредиента). Если пар нет — тройки (3 ингредиента).
   * @param {Set<string>} selectedSet
   * @returns {{ size: 2|3, combos: Array }}
   */
  function findCombos(selectedSet) {
    const selected = [...selectedSet];

    const candidates = INGREDIENTS.filter((ing) =>
      ing.effects.some((e) => selectedSet.has(e))
    );

    // --- Пары ---
    const pairs = [];
    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const combo = [candidates[i], candidates[j]];
        const comboEffects = getComboEffects(combo);
        const allPresent = selected.every((e) => comboEffects.has(e));
        if (!allPresent) continue;
        const price = combo.reduce((s, ing) => s + ing.value, 0);
        pairs.push({ combo, comboEffects, price });
      }
    }

    if (pairs.length > 0) {
      pairs.sort((a, b) => a.price - b.price);
      return { size: 2, combos: pairs };
    }

    // --- Тройки ---
    const triples = [];
    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        for (let k = j + 1; k < candidates.length; k++) {
          const combo = [candidates[i], candidates[j], candidates[k]];
          const comboEffects = getComboEffects(combo);
          const allPresent = selected.every((e) => comboEffects.has(e));
          if (!allPresent) continue;
          const price = combo.reduce((s, ing) => s + ing.value, 0);
          triples.push({ combo, comboEffects, price });
        }
      }
    }

    triples.sort((a, b) => a.price - b.price);
    return { size: 3, combos: triples };
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.combos = {
    getComboEffects,
    findCombos,
  };
})();