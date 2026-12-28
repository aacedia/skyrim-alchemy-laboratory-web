// js/config.js
// Глобальные данные и классификация эффектов.

(function () {
  "use strict";

  const EFFECTS = window.EFFECTS;
  const INGREDIENTS = window.INGREDIENTS;

  // Для каждого эффекта — список ингредиентов с ним
  const effectToIngredients = {};
  for (const id of Object.keys(EFFECTS)) effectToIngredients[id] = [];
  for (const ing of INGREDIENTS) {
    for (const eff of ing.effects) {
      if (!effectToIngredients[eff]) effectToIngredients[eff] = [];
      effectToIngredients[eff].push(ing);
    }
  }

  // Отрицательные эффекты — показываем в конце сетки, красноватым
  const NEGATIVE_EFFECT_PATTERNS = [
    /Damage/i,
    /Ravage/i,
    /Weakness/i,
    /LingeringDamage/i,
    /^MAG_AlchFear$/,
    /^MAG_AlchFrenzy$/,
    /^MAG_AlchParalysis$/,
    /^MAG_AlchSilence$/,
    /^MAG_AlchBurden$/,
    /^MAG_AlchSlow$/,
    /^MAG_AlchCalm$/,
    /^MAG_AlchCommand$/,
  ];

  function isNegativeEffect(effId) {
    return NEGATIVE_EFFECT_PATTERNS.some((re) => re.test(effId));
  }
  
  function isPositiveEffect(effId) {
    return !isNegativeEffect(effId);
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.config = {
    EFFECTS,
    INGREDIENTS,
    effectToIngredients,
    isNegativeEffect,
    isPositiveEffect,
  };
})();