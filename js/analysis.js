// js/analysis.js
// Анализ: какие эффекты можно добавить (парой/тройкой/четвёртым),
// какие несовместимы. Сначала использует запечённый кэш (data/cache.js),
// при промахе — считает.
// Учитывает флаг "pureOnly" (чистые зелья).

(function () {
  "use strict";

  const { EFFECTS, INGREDIENTS, isNegativeEffect } = window.Alchemy.config;
  const { getComboEffects } = window.Alchemy.combos;
  const { addableCache, singleCache, tripleCache } = window.Alchemy.cache;

  // ---------- Вспомогательное ----------
  function selectionSign(selectedSet) {
    if (selectedSet.size === 0) return "empty";
    let hasPos = false;
    let hasNeg = false;
    for (const eff of selectedSet) {
      if (isNegativeEffect(eff)) hasNeg = true;
      else hasPos = true;
    }
    if (hasPos && hasNeg) return "mixed";
    return hasNeg ? "negative" : "positive";
  }

  function isAllowedBySign(eff, sign, pureOnly) {
    if (!pureOnly) return true;
    if (sign === "mixed" || sign === "empty") return true;
    const neg = isNegativeEffect(eff);
    if (sign === "positive") return !neg;
    if (sign === "negative") return neg;
    return true;
  }

  // ---------- Ключи кэша ----------
  function singleKey(e1, pureOnly) {
    return `${e1}|${pureOnly ? "p" : "a"}`;
  }

  function pairKey(e1, e2, pureOnly, sign) {
    const [a, b] = e1 < e2 ? [e1, e2] : [e2, e1];
    return `${a}|${b}|${pureOnly ? "p" : "a"}|${sign}`;
  }

  function tripleKey(e1, e2, e3, pureOnly, sign) {
    const arr = [e1, e2, e3].sort();
    return `${arr[0]}|${arr[1]}|${arr[2]}|${pureOnly ? "p" : "a"}|${sign}`;
  }

  // ---------- Добавляемые эффекты (выбрано 2) ----------
  function computeAddableEffects(selectedEffects, pureOnly) {
    const empty = { pair: new Set(), tripleOnly: new Set() };
    if (selectedEffects.size !== 2) return empty;

    const [e1, e2] = [...selectedEffects];
    const sign = selectionSign(selectedEffects);
    const key = pairKey(e1, e2, pureOnly, sign);

    const cached = addableCache.get(key);
    if (cached) return cached;

    const computed = computeAddableEffectsUncached(e1, e2, sign, pureOnly);
    addableCache.set(key, computed);
    return computed;
  }

  function computeAddableEffectsUncached(e1, e2, sign, pureOnly) {
    const byPair = new Set();
    const byTriple = new Set();
    const candidates = INGREDIENTS;

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const ce = getComboEffects([candidates[i], candidates[j]]);
        if (!ce.has(e1) || !ce.has(e2)) continue;
        for (const eff of ce) {
          if (eff === e1 || eff === e2) continue;
          if (!isAllowedBySign(eff, sign, pureOnly)) continue;
          byPair.add(eff);
        }
      }
    }

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        for (let k = j + 1; k < candidates.length; k++) {
          const ce = getComboEffects([
            candidates[i],
            candidates[j],
            candidates[k],
          ]);
          if (!ce.has(e1) || !ce.has(e2)) continue;
          for (const eff of ce) {
            if (eff === e1 || eff === e2) continue;
            if (!isAllowedBySign(eff, sign, pureOnly)) continue;
            byTriple.add(eff);
          }
        }
      }
    }

    const tripleOnly = new Set();
    for (const eff of byTriple) {
      if (!byPair.has(eff)) tripleOnly.add(eff);
    }
    return { pair: byPair, tripleOnly };
  }

  // ---------- Добавляемые эффекты (выбрано 3) ----------
  // Ищем эффекты E, для которых существует тройка ингредиентов,
  // дающая все 3 выбранных + E. Пары тут невозможны (нужно >=4 эффектов,
  // а пара даёт максимум 2+).
  function computeAddable4(selectedEffects, pureOnly) {
    const empty = { pair: new Set() };
    if (selectedEffects.size !== 3) return empty;

    const arr = [...selectedEffects];
    const sign = selectionSign(selectedEffects);
    const key = tripleKey(arr[0], arr[1], arr[2], pureOnly, sign);

    const cached = tripleCache.get(key);
    if (cached) return cached;

    const computed = computeAddable4Uncached(arr, sign, pureOnly);
    tripleCache.set(key, computed);
    return computed;
  }

  function computeAddable4Uncached(effects3, sign, pureOnly) {
    const [e1, e2, e3] = effects3;
    const byTriple = new Set();
    const candidates = INGREDIENTS;

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        for (let k = j + 1; k < candidates.length; k++) {
          const ce = getComboEffects([
            candidates[i],
            candidates[j],
            candidates[k],
          ]);
          if (!ce.has(e1) || !ce.has(e2) || !ce.has(e3)) continue;
          for (const eff of ce) {
            if (eff === e1 || eff === e2 || eff === e3) continue;
            if (!isAllowedBySign(eff, sign, pureOnly)) continue;
            byTriple.add(eff);
          }
        }
      }
    }

    return { pair: byTriple };
  }

  // ---------- Один выбранный эффект ----------
  function computeSingle(e1, pureOnly) {
    const key = singleKey(e1, pureOnly);
    const cached = singleCache.get(key);
    if (cached) return cached;

    const sign = isNegativeEffect(e1) ? "negative" : "positive";
    const computed = computeSingleUncached(e1, sign, pureOnly);
    singleCache.set(key, computed);
    return computed;
  }

  function computeSingleUncached(e1, sign, pureOnly) {
    const candidates = INGREDIENTS;
    const byPair = new Set();
    const byTriple = new Set();

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const ce = getComboEffects([candidates[i], candidates[j]]);
        if (!ce.has(e1)) continue;
        for (const eff of ce) {
          if (eff === e1) continue;
          if (!isAllowedBySign(eff, sign, pureOnly)) continue;
          byPair.add(eff);
        }
      }
    }

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        for (let k = j + 1; k < candidates.length; k++) {
          const ce = getComboEffects([
            candidates[i],
            candidates[j],
            candidates[k],
          ]);
          if (!ce.has(e1)) continue;
          for (const eff of ce) {
            if (eff === e1) continue;
            if (!isAllowedBySign(eff, sign, pureOnly)) continue;
            byTriple.add(eff);
          }
        }
      }
    }

    const tripleOnly = new Set();
    for (const eff of byTriple) {
      if (!byPair.has(eff)) tripleOnly.add(eff);
    }

    const incompatible = new Set();
    for (const effId of Object.keys(EFFECTS)) {
      if (effId === e1) continue;
      if (pureOnly && !isAllowedBySign(effId, sign, pureOnly)) {
        incompatible.add(effId);
        continue;
      }
      if (!byPair.has(effId) && !byTriple.has(effId)) {
        incompatible.add(effId);
      }
    }

    return { pair: byPair, tripleOnly, incompatible };
  }

  // ---------- Классификация ----------
  function computeClassification(selectedEffects, pureOnly) {
    const result = {
      addableByPair: new Set(),
      addableByTripleOnly: new Set(),
      incompatible: new Set(),
    };

    if (selectedEffects.size === 0 || selectedEffects.size >= 4) return result;

    if (selectedEffects.size === 1) {
      const [e1] = [...selectedEffects];
      const single = computeSingle(e1, pureOnly);
      result.addableByPair = single.pair;
      result.addableByTripleOnly = single.tripleOnly;
      result.incompatible = single.incompatible;
      return result;
    }

    if (selectedEffects.size === 2) {
      const addable = computeAddableEffects(selectedEffects, pureOnly);
      result.addableByPair = addable.pair;
      result.addableByTripleOnly = addable.tripleOnly;

      for (const effId of Object.keys(EFFECTS)) {
        if (selectedEffects.has(effId)) continue;
        if (!addable.pair.has(effId) && !addable.tripleOnly.has(effId)) {
          result.incompatible.add(effId);
        }
      }
      return result;
    }

    // size === 3
    const addable4 = computeAddable4(selectedEffects, pureOnly);
    // Все добавляемые четвёртые — зелёные (addableByPair)
    result.addableByPair = addable4.pair;

    // Всё остальное (кроме выбранных и добавляемых) — серые
    for (const effId of Object.keys(EFFECTS)) {
      if (selectedEffects.has(effId)) continue;
      if (!addable4.pair.has(effId)) {
        result.incompatible.add(effId);
      }
    }

    return result;
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.analysis = {
    computeAddableEffects,
    computeAddable4,
    computeSingle,
    computeClassification,
    selectionSign,
  };
})();