// js/sort.js
// Жёстко заданная сортировка эффектов для сетки.
// Ключ — отображаемое имя эффекта (EFFECTS[id]), а не ID.
// Всё, что не указано в списке, идёт в конец по алфавиту.

(function () {
    "use strict";

    // Порядок отображаемых имён эффектов.
    // Внимание: имена должны точно совпадать с EFFECTS[id] из data/ingredients.js.
    const ORDER = [
        // --- Become Ethereal ---
        "Become Ethereal",

        // --- Восстановление и Fortify ресурсов ---
        "Restore Health",
        "Restore Stamina",
        "Restore Magicka",
        "Fortify Health",
        "Fortify Health Regeneration",
        "Fortify Magicka",
        "Fortify Magicka Regeneration",
        "Fortify Stamina",
        "Fortify Stamina Regeneration",

        // --- Утилитарные (скорость, вес, торговля) ---
        "Fortify Speed",
        "Fortify Carry Weight",
        "Fortify Barter",

        // --- Защита ---
        "Fortify Armor Rating",
        "Resist Magic",
        "Resist Fire",
        "Resist Frost",
        "Resist Shock",
        "Resist Poison",

        // --- Боевые навыки ---
        "Fortify Block",
        "Fortify Marksman",
        "Fortify One-handed",
        "Fortify Power Attacks",
        "Fortify Two-handed",
        "Fortify Unarmed",

        // --- Скрытность ---
        "Invisibility",
        "Muffle",
        "Fortify Lockpicking",
        "Fortify Pickpocket",
        "Fortify Sneak",
        "Fortify Sneak Attacks",

        // --- Школы магии ---
        "Fortify Alteration Power",
        "Fortify Conjuration Power",
        "Fortify Destruction Power",
        "Fortify Illusion Power",
        "Fortify Restoration Power",

        // --- Прочие утилитарные ---
        "Fortify Shouts",
        "Cure Disease",
        "Waterbreathing",
        "Waterwalking",

        // --- Отрицательные ---
        "Burden",
        "Calm",
        "Command",
        "Damage Armor",
        "Damage Health",
        "Damage Magicka",
        "Damage Stamina",
        "Damage Weapon",
        "Fear",
        "Frenzy",
        "Lingering Damage Health",
        "Lingering Damage Magicka",
        "Lingering Damage Stamina",
        "Paralysis",
        "Reflect Damage",
        "Silence",
        "Weakness to Fire",
        "Weakness to Frost",
        "Weakness to Poison",
        "Weakness to Shock",
    ];

    // Индекс имени -> позиция
    const ORDER_INDEX = {};
    ORDER.forEach((name, idx) => {
        ORDER_INDEX[name] = idx;
    });

    const MAX = Number.MAX_SAFE_INTEGER;

    /**
     * Компаратор для Object.keys(EFFECTS).sort(...)
     * Сначала — по позиции в ORDER, потом (для не указанных) — по алфавиту.
     */
    function compareEffects(a, b) {
        const nameA = window.EFFECTS[a] || a;
        const nameB = window.EFFECTS[b] || b;

        const idxA = ORDER_INDEX[nameA];
        const idxB = ORDER_INDEX[nameB];

        const posA = idxA !== undefined ? idxA : MAX;
        const posB = idxB !== undefined ? idxB : MAX;

        if (posA !== posB) return posA - posB;

        // Оба не в списке (или оба в списке с одинаковым индексом — невозможно)
        return nameA.localeCompare(nameB);
    }

    /**
     * Возвращает отсортированный массив ID эффектов.
     */
    function getSortedEffectIds() {
        return Object.keys(window.EFFECTS).sort(compareEffects);
    }

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.sort = {
        compareEffects,
        getSortedEffectIds,
        ORDER,
    };
})();