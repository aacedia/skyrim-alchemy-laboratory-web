// js/favorites.js
// Хранение избранных связок в localStorage.

(function () {
    "use strict";

    const STORAGE_KEY = "alchemy_favorites";

    // favorites: Set<string> — ключи связок
    // Ключ связки: отсортированные FormID через "|"
    let favorites = new Set();

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) {
                favorites = new Set(arr);
            }
        } catch (e) {
            console.warn("Не удалось загрузить избранное:", e);
            favorites = new Set();
        }
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]));
        } catch (e) {
            console.warn("Не удалось сохранить избранное:", e);
        }
    }

    /**
     * Ключ связки — отсортированные FormID через "|".
     * @param {Array} combo — массив ингредиентов
     * @returns {string}
     */
    function comboKey(combo) {
        return combo
            .map((ing) => ing.formId)
            .sort()
            .join("|");
    }

    function isFavorite(combo) {
        return favorites.has(comboKey(combo));
    }

    function toggleFavorite(combo) {
        const key = comboKey(combo);
        if (favorites.has(key)) {
            favorites.delete(key);
        } else {
            favorites.add(key);
        }
        save();
        return favorites.has(key);
    }

    /**
     * Возвращает множество FormID ингредиентов, которые входят
     * хотя бы в одну избранную связку.
     * @returns {Set<string>}
     */
    function getFavoriteIngredientFormIds() {
        const result = new Set();
        for (const key of favorites) {
            for (const formId of key.split("|")) {
                result.add(formId);
            }
        }
        return result;
    }

    load();

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.favorites = {
        comboKey,
        isFavorite,
        toggleFavorite,
        getFavoriteIngredientFormIds,
    };
})();