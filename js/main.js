// js/main.js
// Состояние, переключение эффектов, старт приложения.

(function () {
  "use strict";

  const { computeClassification } = window.Alchemy.analysis;
  const ui = window.Alchemy.ui;

  const state = {
    selectedEffects: new Set(),
    pureOnly: true,                 // "Чистые зелья" — включено по умолчанию
    onlySelectedIngredients: false, // "Только с выбранными эффектами" — выключено
    ingredientsSearch: "",          // строка поиска по ингредиентам
    addableByPair: new Set(),
    addableByTripleOnly: new Set(),
    incompatibleEffects: new Set(),
    onToggleEffect: null,
  };

  function toggleEffect(effId) {
    if (state.selectedEffects.has(effId)) {
      state.selectedEffects.delete(effId);
    } else {
      state.selectedEffects.add(effId);
    }
    renderAll();
  }

  state.onToggleEffect = toggleEffect;

  function applyClassification() {
    const cls = computeClassification(state.selectedEffects, state.pureOnly);
    state.addableByPair = cls.addableByPair;
    state.addableByTripleOnly = cls.addableByTripleOnly;
    state.incompatibleEffects = cls.incompatible;
  }

  function renderAll() {
    applyClassification();
    ui.renderAll(state);
  }

  // ---------- Чекбокс "Чистые зелья" ----------
  function bindPureToggle() {
    const checkbox = document.getElementById("pure-toggle");
    if (!checkbox) return;
    checkbox.checked = state.pureOnly;
    checkbox.addEventListener("change", () => {
      state.pureOnly = checkbox.checked;
      renderAll();
    });
  }

  // ---------- Чекбокс "Только с выбранными эффектами" ----------
  function bindOnlySelectedToggle() {
    const checkbox = document.getElementById("only-selected-toggle");
    if (!checkbox) return;
    checkbox.checked = state.onlySelectedIngredients;
    checkbox.addEventListener("change", () => {
      state.onlySelectedIngredients = checkbox.checked;
      renderAll();
    });
  }

  // ---------- Поиск по ингредиентам ----------
  function bindIngredientsSearch() {
    const input = document.getElementById("ingredients-search-input");
    if (!input) return;
    input.value = state.ingredientsSearch;
    input.addEventListener("input", () => {
      state.ingredientsSearch = input.value;
      // Перерисовываем только ингредиенты — остальное не зависит от поиска
      ui.renderIngredients(state);
    });
  }

  // ---------- Кнопка "Сбросить" ----------
  function bindResetEffects() {
    const btn = document.getElementById("reset-effects-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      state.selectedEffects.clear();
      renderAll();
    });
  }

  // ---------- Сворачивание "Моих зелий" ----------
  function bindFavoritesToggle() {
    const btn = document.getElementById("favorites-toggle");
    const list = document.getElementById("favorites-list");
    if (!btn || !list) return;
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const next = !expanded;
      btn.setAttribute("aria-expanded", next ? "true" : "false");
      if (next) {
        list.classList.remove("collapsed");
      } else {
        list.classList.add("collapsed");
      }
    });
  }

  // ---------- Сохранение / загрузка "Моих зелий" ----------
  function bindFavoritesIO() {
    const saveBtn = document.getElementById("favorites-save-btn");
    const loadBtn = document.getElementById("favorites-load-btn");
    const loadInput = document.getElementById("favorites-load-input");

    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const data = window.Alchemy.favorites.exportToJson();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const stamp = new Date().toISOString().slice(0, 10);
        a.download = `skyrim-alchemy-my-potions-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }

    if (loadBtn && loadInput) {
      loadBtn.addEventListener("click", () => {
        loadInput.value = "";
        loadInput.click();
      });

      loadInput.addEventListener("change", () => {
        const file = loadInput.files && loadInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
          let parsed;
          try {
            parsed = JSON.parse(String(reader.result));
          } catch (e) {
            alert("Не удалось прочитать JSON: " + e.message);
            return;
          }

          const ok = confirm(
            "Заменить текущий список «Моих зелий» данными из файла?"
          );
          if (!ok) return;

          const result = window.Alchemy.favorites.importFromJson(parsed);
          if (!result.ok) {
            alert("Ошибка импорта: " + (result.error || "неизвестная ошибка"));
            return;
          }

          renderAll();
        };
        reader.onerror = () => {
          alert("Не удалось прочитать файл");
        };
        reader.readAsText(file, "utf-8");
      });
    }
  }

  // ---------- Старт ----------
  bindPureToggle();
  bindOnlySelectedToggle();
  bindIngredientsSearch();
  bindResetEffects();
  bindFavoritesToggle();
  bindFavoritesIO();
  renderAll();
})();