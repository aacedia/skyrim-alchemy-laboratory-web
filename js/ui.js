// js/ui.js
// Рендер: сетка эффектов, ингредиенты, комбинации, аккордеон.

(function () {
  "use strict";

  const {
    EFFECTS,
    INGREDIENTS,
    effectToIngredients,
    isNegativeEffect,
    getResourceType,
    getIcon,
  } = window.Alchemy.config;
  const { findCombos } = window.Alchemy.combos;
  const favorites = window.Alchemy.favorites;

  // DOM
  const effectsGrid = document.getElementById("effects-grid");
  const ingredientsListEl = document.getElementById("ingredients-list");
  const ingredientsToggle = document.getElementById("ingredients-toggle");
  const combinationsListEl = document.getElementById("combinations-list");

  // ---------- Сетка эффектов ----------
  function renderEffectsGrid(state) {
    effectsGrid.innerHTML = "";

    const allEffects = window.Alchemy.sort.getSortedEffectIds();
    const greenAllAddable = state.selectedEffects.size === 2;

    for (const effId of allEffects) {
      const count = (effectToIngredients[effId] || []).length;
      const isSelected = state.selectedEffects.has(effId);
      const isAddablePair = !isSelected && state.addableByPair.has(effId);
      const isTripleOnly = !isSelected && state.addableByTripleOnly.has(effId);
      const isNegative = isNegativeEffect(effId);
      const isDisabled = !isSelected && state.incompatibleEffects.has(effId);

      const isGreen = isAddablePair || (greenAllAddable && isTripleOnly);
      const isTripleOnlyStyled = isTripleOnly && !greenAllAddable;

      const icon = getIcon(effId);
      let rightEl = "";
      if (icon) {
        rightEl = `<img class="effect-icon" src="${icon}" alt="" />`;
      } else {
        const resource = getResourceType(effId);
        if (resource) {
          rightEl = `<span class="resource-dot resource-${resource}" title="${resource}"></span>`;
        }
      }

      const btn = document.createElement("button");
      btn.className =
        "effect-btn" +
        (isSelected ? " active" : "") +
        (isGreen ? " addable" : "") +
        (isTripleOnlyStyled ? " triple-only" : "") +
        (isNegative ? " negative" : "") +
        (isDisabled ? " disabled" : "");
      btn.innerHTML = `
        <span class="effect-label">${EFFECTS[effId]}</span>
        ${rightEl}
      `;
      if (isDisabled) {
        btn.title = `Нет связок с выбранными эффектами (ингредиентов: ${count})`;
      } else if (isGreen) {
        btn.title = `Можно добавить к выбранным эффектам (ингредиентов: ${count})`;
      } else if (isTripleOnlyStyled) {
        btn.title = `Можно добавить только тройкой ингредиентов (ингредиентов: ${count})`;
      } else {
        btn.title = `Ингредиентов с этим эффектом: ${count}`;
      }
      btn.addEventListener("click", () => state.onToggleEffect(effId));
      effectsGrid.appendChild(btn);
    }
  }

  // ---------- Ингредиенты ----------
  function renderIngredients(state) {
    ingredientsListEl.innerHTML = "";
    if (state.selectedEffects.size === 0) {
      ingredientsListEl.innerHTML = "<em>Выберите хотя бы один эффект</em>";
      return;
    }

    const matched = INGREDIENTS.filter((ing) =>
      ing.effects.some((e) => state.selectedEffects.has(e))
    ).sort((a, b) => a.name.localeCompare(b.name));

    if (matched.length === 0) {
      ingredientsListEl.innerHTML =
        "<em>Нет ингредиентов с выбранными эффектами</em>";
      return;
    }

    // FormID ингредиентов, входящих в избранные связки
    const favFormIds = favorites.getFavoriteIngredientFormIds();

    for (const ing of matched) {
      const card = document.createElement("div");
      card.className = "ingredient-card";

      const effectChips = ing.effects
        .map((effId) => {
          const isMatch = state.selectedEffects.has(effId);
          const name = EFFECTS[effId] || effId;
          return `<span class="effect-chip ${isMatch ? "match" : ""}">${name}</span>`;
        })
        .join("");

      const isFav = favFormIds.has(ing.formId);
      const favMark = isFav
        ? `<span class="fav-mark" title="Входит в избранную связку">★</span>`
        : "";

      card.innerHTML = `
        <div class="name">${ing.name}</div>
        <div class="meta">FormID: ${ing.formId} · Цена: ${ing.value}</div>
        <div class="effects">${effectChips}</div>
        ${favMark}
      `;
      ingredientsListEl.appendChild(card);
    }
  }

  // ---------- Комбинации ----------
  function renderCombinations(state) {
    combinationsListEl.innerHTML = "";
    if (state.selectedEffects.size === 0) {
      combinationsListEl.innerHTML = "<em>Выберите хотя бы один эффект</em>";
      return;
    }

    const { size, combos } = findCombos(state.selectedEffects);

    if (combos.length === 0) {
      combinationsListEl.innerHTML =
        "<em>Комбинаций не найдено. Попробуйте выбрать меньше эффектов или другие эффекты.</em>";
      return;
    }

    const MAX_SHOW = 200;
    const shown = combos.slice(0, MAX_SHOW);

    const header = document.createElement("div");
    header.className = "muted";
    header.style.marginBottom = "6px";
    const sizeLabel = size === 2 ? "из 2 ингредиентов" : "из 3 ингредиентов";
    header.textContent =
      `Найдено связок ${sizeLabel}: ${combos.length}` +
      (combos.length > MAX_SHOW ? ` (показаны первые ${MAX_SHOW})` : "");
    combinationsListEl.appendChild(header);

    for (const { combo, comboEffects, price } of shown) {
      const card = document.createElement("div");
      card.className = "combo-card";

      const effectsChips = [...comboEffects]
        .sort((a, b) => (EFFECTS[a] || a).localeCompare(EFFECTS[b] || b))
        .map((effId) => {
          const isSelected = state.selectedEffects.has(effId);
          const name = EFFECTS[effId] || effId;
          return `<span class="effect-chip ${isSelected ? "match" : ""}">${name}</span>`;
        })
        .join("");

      const isFav = favorites.isFavorite(combo);

      card.innerHTML = `
        <div class="combo-header">
          <span class="ing-names">${combo.map((i) => i.name).join(" + ")}</span>
          <span class="price">${price} <img class="septim-icon" src="img/septim.png" alt="септимы" title="Септимы" /></span>
        </div>
        <div class="combo-effects">${effectsChips}</div>
        <button class="fav-btn ${isFav ? "active" : ""}" type="button" title="${isFav ? "Убрать из избранного" : "В избранное"}">★</button>
      `;
      const favBtn = card.querySelector(".fav-btn");
      favBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        favorites.toggleFavorite(combo);
        // Перерисовываем, чтобы обновить и карточку, и звёздочки у ингредиентов
        renderCombinations(state);
        renderIngredients(state);
      });

      combinationsListEl.appendChild(card);
    }
  }

  // ---------- Аккордеон ингредиентов ----------
  function applyIngredientsVisibility(expanded) {
    if (expanded) {
      ingredientsListEl.classList.remove("collapsed");
      ingredientsToggle.setAttribute("aria-expanded", "true");
    } else {
      ingredientsListEl.classList.add("collapsed");
      ingredientsToggle.setAttribute("aria-expanded", "false");
    }
  }

  function bindIngredientsToggle(onToggle) {
    ingredientsToggle.addEventListener("click", onToggle);
  }

  // ---------- Общий рендер ----------
  function renderAll(state) {
    renderEffectsGrid(state);
    renderIngredients(state);
    renderCombinations(state);
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.ui = {
    renderEffectsGrid,
    renderIngredients,
    renderCombinations,
    renderAll,
    applyIngredientsVisibility,
    bindIngredientsToggle,
  };
})();
