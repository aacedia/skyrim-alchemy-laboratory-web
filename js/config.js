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

  // Приоритетные эффекты — идут первыми в сетке, в указанном порядке.
  const PRIORITY_EFFECT_IDS = [
    "MAG_AlchRestoreHealth",
    "MAG_AlchRestoreStamina",
    "MAG_AlchRestoreMagicka",
    "MAG_AlchCureDisease",
    "MAG_AlchBecomeEthereal",
  ];

  const PRIORITY_ORDER = {};
  PRIORITY_EFFECT_IDS.forEach((id, idx) => {
    PRIORITY_ORDER[id] = idx;
  });

  function getPriority(effId) {
    return PRIORITY_ORDER[effId] !== undefined
      ? PRIORITY_ORDER[effId]
      : Number.MAX_SAFE_INTEGER;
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

  // ---------- Классификация по ресурсу ----------
  // Возвращает "health" | "magicka" | "stamina" | null
  // Распространяется на Restore / Fortify / Regeneration / Damage / Ravage /
  // Weakness / Lingering Damage — по ключевому слову в ID.
  function getResourceType(effId) {
    if (/Health|HealRate/i.test(effId)) return "health";
    if (/Magicka/i.test(effId)) return "magicka";
    if (/Stamina/i.test(effId)) return "stamina";
    return null;
  }

  // ---------- Иконки эффектов ----------
  // Возвращает путь к иконке или null.
  // Приоритет: специфичные иконки (septim, book, shield, sword).
  function getIcon(effId) {
    // Fortify Barter -> септим
    if (/FortifyBarter/i.test(effId)) return "img/septim.png";

    // Школы магии -> книга
    if (/FortifyAlteration|FortifyConjuration|FortifyRestoration|FortifyIllusion|FortifyDestruction/i.test(effId)) {
      return "img/book.png";
    }

    // Resist * и Fortify Armor Rating -> щит
    if (/^MAG_AlchResist|FortifyArmorRating/i.test(effId)) {
      return "img/shield.png";
    }

    // Боевые навыки -> меч
    if (/FortifyBlock|FortifyPowerAttacks|FortifyTwoHanded|FortifyOneHanded|FortifyUnarmed|FortifyMarksman/i.test(effId)) {
      return "img/sword.png";
    }

    // Скрытность -> stealth
    if (/^MAG_AlchMuffle$|^MAG_AlchInvisibillity$|FortifySneak|FortifyPickpocket|FortifyLockpicking/i.test(effId)) {
      return "img/stealth.png";
    }

    // Утилитарные -> utility
    if (/^MAG_AlchCureDisease$|^MAG_AlchBecomeEthereal$|FortifyCarryWeight|FortifyShouts|FortifyMovementSpeed|^MAG_AlchWaterbreathing$|^MAG_AlchWaterWalking$/i.test(effId)) {
      return "img/utility.png";
    }

    return null;
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.config = {
    EFFECTS,
    INGREDIENTS,
    effectToIngredients,
    isNegativeEffect,
    isPositiveEffect,
    getPriority,
    getResourceType,
    getIcon,
  };
})();