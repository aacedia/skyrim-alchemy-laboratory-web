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

  // ---------- Отрицательные эффекты ----------
  // Показываем в конце сетки, красноватым.
  const NEGATIVE_EFFECT_PATTERNS = [
    /^MAG_AlchDamage/i,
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
  // Возвращает "health" | "magicka" | "stamina" | null.
  // Распространяется на Restore / Fortify / Regeneration / Damage / Ravage /
  // Lingering Damage — по ключевому слову в ID.
  function getResourceType(effId) {
    // У отрицательных эффектов кружок не показываем
    if (isNegativeEffect(effId)) return null;
    if (/Health|HealRate/i.test(effId)) return "health";
    if (/Magicka/i.test(effId)) return "magicka";
    if (/Stamina/i.test(effId)) return "stamina";
    return null;
  }

  // ---------- Иконки эффектов ----------
  // Возвращает путь к иконке или null.
  // Приоритет: специфичные иконки (septim, book, shield, sword, stealth, utility).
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
    if (/FortifyBlock|FortifyPowerAttacks|FortifyTwoHanded|FortifyOneHanded|FortifyUnarmed|FortifyMarksman|ReflectDamage/i.test(effId)) {
      return "img/sword.png";
    }

    // Скрытность -> stealth
    if (/^MAG_AlchMuffle$|^MAG_AlchInvisibillity$|FortifySneak|FortifyPickpocket|FortifyLockpicking/i.test(effId)) {
      return "img/stealth.png";
    }

    // Become Ethereal
    if (/^MAG_AlchBecomeEthereal$/i.test(effId)) return "img/ghost.png";

    // Fortify Speed
    if (/FortifyMovementSpeed/i.test(effId)) return "img/boot.png";

    // Fortify Carry Weight
    if (/FortifyCarryWeight/i.test(effId)) return "img/backpack.png";

    // Утилитарные -> utility
    if (/^MAG_AlchCureDisease$|FortifyShouts|^MAG_AlchWaterbreathing$|^MAG_AlchWaterWalking$/i.test(effId)) {
      return "img/utility.png";
    }

    return null;
  }

  // ---------- Порядок групп для сортировки ----------
  // 0..2 — три приоритетных ресурсных эффекта (в порядке списка)
  // 3 — septim, 4 — book, 5 — shield, 6 — sword, 7 — stealth, 8 — utility
  // 9 — остальные эффекты с кружком ресурса
  // 10 — без иконки и без кружка
  const PRIORITY_EFFECT_IDS = [
    "MAG_AlchRestoreHealth",
    "MAG_AlchRestoreStamina",
    "MAG_AlchRestoreMagicka",
  ];

  const PRIORITY_ORDER = {};
  PRIORITY_EFFECT_IDS.forEach((id, idx) => {
    PRIORITY_ORDER[id] = idx;
  });

  const ICON_ORDER = {
    "img/ghost.png": 4,
    "img/boot.png": 5,
    "img/backpack.png": 6,
    "img/septim.png": 7,
    "img/shield.png": 8,
    "img/sword.png": 9,
    "img/book.png": 10,
    "img/stealth.png": 11,
    "img/utility.png": 12,
  };

  function getSortGroup(effId) {
    // 1. Приоритетные ресурсные: Restore Health / Stamina / Magicka
    if (PRIORITY_ORDER[effId] !== undefined) {
      return PRIORITY_ORDER[effId]; // 0, 1, 2
    }
    // 2. Остальные эффекты с кружком ресурса (положительные Fortify * и т.п.)
    if (getResourceType(effId)) {
      return 3;
    }
    // 3. По иконке:
    //    ghost -> boot -> backpack -> septim -> shield -> sword -> book
    //    -> stealth -> utility
    const icon = getIcon(effId);
    if (icon && ICON_ORDER[icon] !== undefined) {
      return ICON_ORDER[icon]; // 4..12
    }
    // 4. Всё остальное
    return 13;
  }

  // Совместимость: старый getPriority (не используется в ui.js,
  // но может пригодиться). Возвращает индекс приоритета или MAX.
  function getPriority(effId) {
    return PRIORITY_ORDER[effId] !== undefined
      ? PRIORITY_ORDER[effId]
      : Number.MAX_SAFE_INTEGER;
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
    getSortGroup,
  };
})();