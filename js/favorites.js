// js/favorites.js
// Хранение избранных связок в localStorage + иконки, названия и порядок зелий.

(function () {
    "use strict";

    const STORAGE_KEY = "alchemy_favorites";
    const NAMES_KEY = "alchemy_potion_names";
    const ORDER_KEY = "alchemy_potion_order";
    const ICONS_KEY = "alchemy_potion_icons";

    // Количество «обычных» иконок: img/potion1.jpg ... img/potion10.jpg
    const POTION_ICON_COUNT = 20;

    // favorites: Set<string> — ключи связок
    // Ключ связки: отсортированные FormID через "|"
    let favorites = new Set();

    // names: { [comboKey]: string } — пользовательские названия зелий
    let names = {};

    // order: string[] — массив ключей в нужном порядке
    let order = [];

    // icons: { [comboKey]: number } — пользовательский индекс обычной иконки (0..POTION_ICON_COUNT-1)
    let customIcons = {};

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
        try {
            const rawIcons = localStorage.getItem(ICONS_KEY);
            if (rawIcons) {
                const obj = JSON.parse(rawIcons);
                if (obj && typeof obj === "object") customIcons = obj;
            }
        } catch (e) {
            console.warn("Не удалось загрузить иконки зелий:", e);
            customIcons = {};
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

    function saveIcons() {
        try {
            localStorage.setItem(ICONS_KEY, JSON.stringify(customIcons));
        } catch (e) {
            console.warn("Не удалось сохранить иконки зелий:", e);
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

    // ---------- Иконка зелья ----------
    // Приоритет (сверху вниз):
    //   1. Cure Disease                           -> potionCure.jpg
    //   2. Fortify Barter                         -> potionBarter.jpg
    //   3. Fortify Speed                          -> potionSpeed.jpg
    //   4. Become Ethereal                        -> potionEthereal.jpg
    //   5. Fortify Armor Rating                   -> potionArmor.jpg
    //   6. Restore Health                         -> potionH.jpg
    //   7. Restore Magicka                        -> potionM.jpg
    //   8. Restore Stamina                        -> potionS.jpg
    //   9. Fortify Health / Health Regeneration   -> potionHF.jpg
    //  10. Fortify Stamina / Stamina Regeneration -> potionSF.jpg
    //  11. Fortify Magicka / Magicka Regeneration -> potionMF.jpg
    //  12. иначе — potion1..potion20 по хешу комбинации
    const CURE_DISEASE = new Set(["MAG_AlchCureDisease"]);
    const FORTIFY_BARTER = new Set(["MAG_AlchFortifyBarter"]);
    const FORTIFY_SPEED = new Set(["MAG_AlchFortifyMovementSpeed"]);
    const BECOME_ETHEREAL = new Set(["MAG_AlchBecomeEthereal"]);
    const FORTIFY_ARMOR = new Set(["MAG_AlchFortifyArmorRating"]);

    const RESTORE_HEALTH = new Set(["MAG_AlchRestoreHealth"]);
    const RESTORE_MAGICKA = new Set(["MAG_AlchRestoreMagicka"]);
    const RESTORE_STAMINA = new Set(["MAG_AlchRestoreStamina"]);

    const FORTIFY_HEALTH = new Set([
        "MAG_AlchFortifyHealth",
        "MAG_AlchFortifyHealRate",
    ]);
    const FORTIFY_STAMINA = new Set([
        "MAG_AlchFortifyStamina",
        "MAG_AlchFortifyStaminaRate",
    ]);
    const FORTIFY_MAGICKA = new Set([
        "MAG_AlchFortifyMagicka",
        "MAG_AlchFortifyMagickaRate",
    ]);

    /**
     * Эффекты связки (у >=2 ингредиентов).
     * @param {Array} combo
     * @returns {Set<string>}
     */
    function comboEffects(combo) {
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
     * Привязана ли иконка к эффекту (нельзя менять вручную).
     * @param {Array} combo
     * @returns {boolean}
     */
    function isIconEffectBound(combo) {
        const effs = comboEffects(combo);
        for (const e of CURE_DISEASE) if (effs.has(e)) return true;
        for (const e of FORTIFY_BARTER) if (effs.has(e)) return true;
        for (const e of FORTIFY_SPEED) if (effs.has(e)) return true;
        for (const e of BECOME_ETHEREAL) if (effs.has(e)) return true;
        for (const e of FORTIFY_ARMOR) if (effs.has(e)) return true;
        for (const e of RESTORE_HEALTH) if (effs.has(e)) return true;
        for (const e of RESTORE_MAGICKA) if (effs.has(e)) return true;
        for (const e of RESTORE_STAMINA) if (effs.has(e)) return true;
        for (const e of FORTIFY_HEALTH) if (effs.has(e)) return true;
        for (const e of FORTIFY_STAMINA) if (effs.has(e)) return true;
        for (const e of FORTIFY_MAGICKA) if (effs.has(e)) return true;
        return false;
    }

    /**
     * Индекс «обычной» иконки (0..POTION_ICON_COUNT-1).
     * Если пользователь выбрал вручную — берём его, иначе — хеш.
     * @param {Array} combo
     * @returns {number}
     */
    function getPotionIconIndex(combo) {
        const key = comboKey(combo);
        if (customIcons[key] !== undefined) {
            return customIcons[key] % POTION_ICON_COUNT;
        }
        return hashString(key) % POTION_ICON_COUNT;
    }

    /**
     * Путь к иконке для комбинации.
     * @param {Array} combo
     * @returns {string}
     */
    function getPotionIcon(combo) {
        const effs = comboEffects(combo);

        // 1. Cure Disease
        for (const e of CURE_DISEASE) {
            if (effs.has(e)) return "img/potionCure.jpg";
        }
        // 2. Fortify Barter
        for (const e of FORTIFY_BARTER) {
            if (effs.has(e)) return "img/potionBarter.jpg";
        }
        // 3. Fortify Speed
        for (const e of FORTIFY_SPEED) {
            if (effs.has(e)) return "img/potionSpeed.jpg";
        }
        // 4. Become Ethereal
        for (const e of BECOME_ETHEREAL) {
            if (effs.has(e)) return "img/potionEthereal.jpg";
        }
        // 5. Fortify Armor Rating
        for (const e of FORTIFY_ARMOR) {
            if (effs.has(e)) return "img/potionArmor.jpg";
        }
        // 6. Restore Health
        for (const e of RESTORE_HEALTH) {
            if (effs.has(e)) return "img/potionH.jpg";
        }
        // 7. Restore Magicka
        for (const e of RESTORE_MAGICKA) {
            if (effs.has(e)) return "img/potionM.jpg";
        }
        // 8. Restore Stamina
        for (const e of RESTORE_STAMINA) {
            if (effs.has(e)) return "img/potionS.jpg";
        }
        // 9. Fortify Health / Health Regeneration
        for (const e of FORTIFY_HEALTH) {
            if (effs.has(e)) return "img/potionHF.jpg";
        }
        // 10. Fortify Stamina / Stamina Regeneration
        for (const e of FORTIFY_STAMINA) {
            if (effs.has(e)) return "img/potionSF.jpg";
        }
        // 11. Fortify Magicka / Magicka Regeneration
        for (const e of FORTIFY_MAGICKA) {
            if (effs.has(e)) return "img/potionMF.jpg";
        }
        // 12. Обычная иконка по хешу (или пользовательскому выбору)
        return `img/potion${getPotionIconIndex(combo) + 1}.jpg`;
    }

    /**
     * Меняет обычную иконку на другую случайную (не текущую).
     * Если иконка привязана к эффекту — ничего не делает, возвращает null.
     * @param {Array} combo
     * @returns {number|null}
     */
    function cyclePotionIcon(combo) {
        if (isIconEffectBound(combo)) return null;

        const key = comboKey(combo);
        const current = getPotionIconIndex(combo);

        // Случайный индекс, отличный от текущего
        let next = current;
        for (let tries = 0; tries < 20 && next === current; tries++) {
            next = Math.floor(Math.random() * POTION_ICON_COUNT);
        }
        // На случай, если POTION_ICON_COUNT === 1
        if (next === current) return current;

        customIcons[key] = next;
        saveIcons();
        return next;
    }

    // ---------- Экспорт / импорт ----------
    /**
     * Возвращает объект для сохранения в JSON:
     *   { version, favorites, names, order, icons }
     */
    function exportToJson() {
        return {
            version: 1,
            favorites: [...favorites],
            names: { ...names },
            order: [...order],
            icons: { ...customIcons },
        };
    }

    /**
     * Импортирует данные из объекта JSON.
     * Заменяет текущие избранное, названия, порядок и иконки.
     * @param {object} data
     * @returns {{ ok: boolean, error?: string }}
     */
    function importFromJson(data) {
        if (!data || typeof data !== "object") {
            return { ok: false, error: "Некорректный JSON: ожидается объект" };
        }
        const fav = data.favorites;
        if (!Array.isArray(fav)) {
            return { ok: false, error: "Некорректный JSON: нет массива favorites" };
        }

        // Проверяем, что все ключи — строки, и что ингредиенты существуют
        const validKeys = [];
        for (const key of fav) {
            if (typeof key !== "string") continue;
            const formIds = key.split("|");
            let ok = true;
            for (const formId of formIds) {
                if (!window.INGREDIENTS.some((i) => i.formId === formId)) {
                    ok = false;
                    break;
                }
            }
            if (ok) validKeys.push(key);
        }

        favorites = new Set(validKeys);

        // Названия — только для существующих ключей
        names = {};
        if (data.names && typeof data.names === "object") {
            for (const [key, value] of Object.entries(data.names)) {
                if (favorites.has(key) && typeof value === "string") {
                    names[key] = value;
                }
            }
        }

        // Порядок — только для существующих ключей
        order = [];
        if (Array.isArray(data.order)) {
            const seen = new Set();
            for (const key of data.order) {
                if (typeof key === "string" && favorites.has(key) && !seen.has(key)) {
                    order.push(key);
                    seen.add(key);
                }
            }
        }
        // Добавляем ключи, которых нет в order
        syncOrder();

        // Иконки — только для существующих ключей и валидных чисел
        customIcons = {};
        if (data.icons && typeof data.icons === "object") {
            for (const [key, value] of Object.entries(data.icons)) {
                if (
                    favorites.has(key) &&
                    typeof value === "number" &&
                    value >= 0 &&
                    value < POTION_ICON_COUNT
                ) {
                    customIcons[key] = value;
                }
            }
        }

        save();
        saveNames();
        saveOrder();
        saveIcons();

        return { ok: true };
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
        cyclePotionIcon,
        isIconEffectBound,
        POTION_ICON_COUNT,
        exportToJson,
        importFromJson,
    };
})();