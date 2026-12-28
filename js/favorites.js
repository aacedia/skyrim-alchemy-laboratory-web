// js/favorites.js
// Хранение избранных связок в localStorage + иконки зелий.

(function () {
  "use strict";

  const STORAGE_KEY = "alchemy_favorites";

  // Количество доступных иконок: img/potion1.jpg ... img/potion9.jpg
  const POTION_ICON_COUNT = 9;

  // favorites: Set<string> — ключи связок
  // Ключ связки: отсортированные FormID через "|"
  let favorites = new Set();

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

  /**
   * Возвращает массив избранных связок.
   * Каждая связка — массив ингредиентов (объекты из INGREDIENTS).
   * Если какой-то ингредиент из ключа не найден в INGREDIENTS,
   * связка пропускается (защита от «битых» записей).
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
      hash = hash | 0; // 32-битное целое
    }
    return Math.abs(hash);
  }

  /**
   * Индекс иконки для комбинации (0..POTION_ICON_COUNT-1).
   * Одинаковый набор ингредиентов → одинаковый индекс.
   * @param {Array} combo — массив ингредиентов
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

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.favorites = {
    comboKey,
    isFavorite,
    toggleFavorite,
    getFavoriteIngredientFormIds,
    getFavoriteCombos,
    getPotionIconIndex,
    getPotionIcon,
    POTION_ICON_COUNT,
  };
})();