// js/favorites.js
// Хранение избранных связок в localStorage + иконки, названия и порядок зелий.

(function () {
    "use strict";

    const STORAGE_KEY = "alchemy_favorites";
    const NAMES_KEY = "alchemy_potion_names";
    const ORDER_KEY = "alchemy_potion_order";

    // Количество доступных иконок: img/potion1.jpg ... img/potion9.jpg
    const POTION_ICON_COUNT = 9;

    // favorites: Set<string> — ключи связок
    // Ключ связки: отсортированные FormID через "|"
    let favorites = new Set();

    // names: { [comboKey]: string } — пользовательские названия зелий
    let names = {};

    // order: string[] — массив ключей в нужном порядке
    let order = [];

    // ---------- localStorage ----------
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

    function loadMeta() {
        try {
            const rawNames = localStorage.getItem(NAMES_KEY);
            if (rawNames) {
                const obj = JSON.parse(rawNames);
                if (obj && typeof obj === "object") names = obj;
            }
        } catch (e) {
            console.warn("Не удалось загрузить названия зелий:", e);
            names = {};
        }
        try {
            const rawOrder = localStorage.getItem(ORDER_KEY);
            if (rawOrder) {
                const arr = JSON.parse(rawOrder);
                if (Array.isArray(arr)) order = arr;
            }
        } catch (e) {
            console.warn("Не удалось загрузить порядок зелий:", e);
            order = [];
        }
    }

    function saveNames() {
        try {
            localStorage.setItem(NAMES_KEY, JSON.stringify(names));
        } catch (e) {
            console.warn("Не удалось сохранить названия зелий:", e);
        }
    }

    function saveOrder() {
        try {
            localStorage.setItem(ORDER_KEY, JSON.stringify(order));
        } catch (e) {
            console.warn("Не удалось сохранить порядок зелий:", e);
        }
    }

    // ---------- Ключ связки ----------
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

    // ---------- Избранное ----------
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
        syncOrder();
        return favorites.has(key);
    }

    /**
     * Синхронизирует order с текущим favorites:
     *   - убирает ключи, которых больше нет;
     *   - новые ключи добавляет в конец.
     */
    function syncOrder() {
        const existing = new Set([...favorites]);
        order = order.filter((key) => existing.has(key));
        const inOrder = new Set(order);
        for (const key of favorites) {
            if (!inOrder.has(key)) order.push(key);
        }
        saveOrder();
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

    /**
     * Возвращает массив избранных связок (без учёта порядка).
     * Каждая связка — массив ингредиентов (объекты из INGREDIENTS).
     * @returns {Array<Array>}
     */
    function getFavoriteCombos() {
        const result = [];
        for (const key of favorites) {
            const formIds = key.split("|");
            const combo = [];
            for (const formId of formIds) {
                const ing = window.INGREDIENTS.find((i) => i.formId === formId);
                if (ing) combo.push(ing);
            }
            if (combo.length === formIds.length) {
                result.push(combo);
            }
        }
        return result;
    }

    /**
     * Возвращает избранные связки в сохранённом порядке.
     * Ключи, которых нет в order, добавляются в конец (в порядке Set).
     * @returns {Array<Array>}
     */
    function getFavoriteCombosOrdered() {
        const all = getFavoriteCombos();
        const byKey = new Map();
        for (const combo of all) {
            byKey.set(comboKey(combo), combo);
        }

        const result = [];
        const used = new Set();

        // Сначала — в порядке order
        for (const key of order) {
            const combo = byKey.get(key);
            if (combo) {
                result.push(combo);
                used.add(key);
            }
        }
        // Затем — остальные (новые)
        for (const [key, combo] of byKey) {
            if (!used.has(key)) {
                result.push(combo);
            }
        }
        return result;
    }

    // ---------- Названия зелий ----------
    /**
     * Название зелья. Если пользователь не задал — "Potion N",
     * где N — позиция в текущем порядке (1-based).
     * @param {Array} combo
     * @param {number} index — позиция в списке (0-based)
     * @returns {string}
     */
    function getPotionName(combo, index) {
        const key = comboKey(combo);
        if (names[key]) return names[key];
        return `Potion ${index + 1}`;
    }

    function setPotionName(combo, value) {
        const key = comboKey(combo);
        const v = (value || "").trim();
        if (v) {
            names[key] = v;
        } else {
            delete names[key];
        }
        saveNames();
    }

    // ---------- Порядок зелий ----------
    /**
     * Перемещает зелье вверх/вниз в порядке.
     * @param {Array} combo
     * @param {number} delta — -1 (вверх) или +1 (вниз)
     */
    function movePotion(combo, delta) {
        const current = getFavoriteCombosOrdered();
        const keys = current.map((c) => comboKey(c));
        const key = comboKey(combo);
        const idx = keys.indexOf(key);
        if (idx === -1) return;
        const newIdx = idx + delta;
        if (newIdx < 0 || newIdx >= keys.length) return;

        const tmp = keys[idx];
        keys[idx] = keys[newIdx];
        keys[newIdx] = tmp;

        order = keys;
        saveOrder();
    }

    // ---------- Иконка зелья (по хешу комбинации) ----------
    /**
     * Простой детерминированный хеш строки (djb2).
     * @param {string} str
     * @returns {number}
     */
    function hashString(str) {
        let hash = 5381;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) + hash) + str.charCodeAt(i);
            hash = hash | 0;
        }
        return Math.abs(hash);
    }

    /**
     * Индекс иконки для комбинации (0..POTION_ICON_COUNT-1).
     * Одинаковый набор ингредиентов → одинаковый индекс.
     * @param {Array} combo
     * @returns {number}
     */
    function getPotionIconIndex(combo) {
        const key = comboKey(combo);
        return hashString(key) % POTION_ICON_COUNT;
    }

    /**
     * Путь к иконке для комбинации.
     * @param {Array} combo
     * @returns {string}
     */
    function getPotionIcon(combo) {
        return `img/potion${getPotionIconIndex(combo) + 1}.jpg`;
    }

    // ---------- Инициализация ----------
    load();
    loadMeta();

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.favorites = {
        comboKey,
        isFavorite,
        toggleFavorite,
        getFavoriteIngredientFormIds,
        getFavoriteCombos,
        getFavoriteCombosOrdered,
        getPotionIconIndex,
        getPotionIcon,
        getPotionName,
        setPotionName,
        movePotion,
        POTION_ICON_COUNT,
    };
})();