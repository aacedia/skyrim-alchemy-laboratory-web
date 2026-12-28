// js/ui.js
// Рендер: сетка эффектов, ингредиенты, комбинации, мои зелья.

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
  const { findCombos, getComboEffects } = window.Alchemy.combos;
  const favorites = window.Alchemy.favorites;

  // DOM
  const effectsGrid = document.getElementById("effects-grid");
  const ingredientsListEl = document.getElementById("ingredients-list");
  const combinationsListEl = document.getElementById("combinations-list");
  const favoritesListEl = document.getElementById("favorites-list");

  // ---------- Вспомогательное ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // ---------- Сетка эффектов ----------
  function renderEffectsGrid(state) {
    effectsGrid.innerHTML = "";

    // Показываем кнопку "Сбросить" только если есть выбранные эффекты
    const resetBtn = document.getElementById("reset-effects-btn");
    if (resetBtn) {
      resetBtn.style.display = state.selectedEffects.size > 0 ? "" : "none";
    }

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

    const onlySelected = !!state.onlySelectedIngredients;
    const query = (state.ingredientsSearch || "").trim().toLowerCase();

    if (onlySelected && state.selectedEffects.size === 0) {
      ingredientsListEl.innerHTML = "<em>Выберите хотя бы один эффект</em>";
      return;
    }

    let matched;
    if (onlySelected) {
      matched = INGREDIENTS.filter((ing) =>
        ing.effects.some((e) => state.selectedEffects.has(e))
      );
    } else {
      matched = INGREDIENTS.slice();
    }

    // Фильтр по поиску (по названию, регистронезависимо)
    if (query) {
      matched = matched.filter((ing) =>
        ing.name.toLowerCase().includes(query)
      );
    }

    const favFormIds = favorites.getFavoriteIngredientFormIds();

    // Сортировка: сначала избранные, потом остальные; внутри — по алфавиту
    matched.sort((a, b) => {
      const favA = favFormIds.has(a.formId);
      const favB = favFormIds.has(b.formId);
      if (favA !== favB) return favA ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    if (matched.length === 0) {
      ingredientsListEl.innerHTML = "<em>Ничего не найдено</em>";
      return;
    }

    for (const ing of matched) {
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

      const card = document.createElement("div");
      card.className = "ingredient-card" + (isFav ? " favorite" : "");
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
        if (favorites.isFavorite(combo)) {
          // Уже в избранном — спрашиваем подтверждение
          showRemoveConfirmInCard(card, favBtn, combo, state);
        } else {
          favorites.toggleFavorite(combo);
          renderFavorites(state);
          renderCombinations(state);
          renderIngredients(state);
        }
      });

      combinationsListEl.appendChild(card);
    }
  }

  // ---------- Мои зелья (избранные связки) ----------
  function renderFavorites(state) {
    favoritesListEl.innerHTML = "";

    const favCombos = favorites.getFavoriteCombosOrdered();

    if (favCombos.length === 0) {
      favoritesListEl.innerHTML =
        "<em>Пока ничего не добавлено в избранное</em>";
      return;
    }

    for (let i = 0; i < favCombos.length; i++) {
      const combo = favCombos[i];
      const comboEffects = getComboEffects(combo);

      const effectsChips = [...comboEffects]
        .sort((a, b) => (EFFECTS[a] || a).localeCompare(EFFECTS[b] || b))
        .map((effId) => {
          const isSelected = state.selectedEffects.has(effId);
          const name = EFFECTS[effId] || effId;
          return `<span class="effect-chip ${isSelected ? "match" : ""}">${name}</span>`;
        })
        .join("");

      const price = combo.reduce((s, ing) => s + ing.value, 0);
      const icon = favorites.getPotionIcon(combo);
      const potionName = favorites.getPotionName(combo, i);

      const item = document.createElement("div");
      item.className = "fav-item";

      const card = document.createElement("div");
      card.className = "combo-card";
      card.innerHTML = `
        <div class="potion-title-row">
          <img class="potion-icon" src="${icon}" alt="" />
          <input class="potion-name-input" type="text" value="${escapeHtml(potionName)}" placeholder="Название зелья" />
          <span class="price">${price} <img class="septim-icon" src="img/septim.png" alt="септимы" title="Септимы" /></span>
        </div>
        <div class="ing-names">${combo.map((ing) => ing.name).join(" + ")}</div>
        <div class="combo-effects">${effectsChips}</div>
      `;

      // Переименование
      const nameInput = card.querySelector(".potion-name-input");
      nameInput.addEventListener("change", () => {
        favorites.setPotionName(combo, nameInput.value);
        // Если поле пустое — вернём значение по умолчанию (Potion N)
        nameInput.value = favorites.getPotionName(combo, i);
      });
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") nameInput.blur();
        if (ev.key === "Escape") {
          // Отмена редактирования — вернуть сохранённое значение
          nameInput.value = favorites.getPotionName(combo, i);
          nameInput.blur();
        }
      });
      nameInput.addEventListener("click", (ev) => ev.stopPropagation());

      // Кнопки ↑/↓ и звёздочка — в правой колонке:
      // ▲/▼ — по центру, ★ — внизу
      const orderBtns = document.createElement("div");
      orderBtns.className = "fav-order-btns";
      orderBtns.innerHTML = `
        <div class="fav-order-nav">
          <button type="button" class="fav-up" title="Вверх" ${i === 0 ? "disabled" : ""}>▲</button>
          <button type="button" class="fav-down" title="Вниз" ${i === favCombos.length - 1 ? "disabled" : ""}>▼</button>
        </div>
        <button type="button" class="fav-btn active" title="Убрать из избранного">★</button>
      `;

      orderBtns.querySelector(".fav-up").addEventListener("click", (ev) => {
        ev.stopPropagation();
        favorites.movePotion(combo, -1);
        renderFavorites(state);
      });
      orderBtns.querySelector(".fav-down").addEventListener("click", (ev) => {
        ev.stopPropagation();
        favorites.movePotion(combo, +1);
        renderFavorites(state);
      });
      orderBtns.querySelector(".fav-btn").addEventListener("click", (ev) => {
        ev.stopPropagation();
        showRemoveConfirm(orderBtns, combo, state);
      });

      item.appendChild(card);
      item.appendChild(orderBtns);
      favoritesListEl.appendChild(item);
    }
  }

  // ---------- Подтверждение удаления из избранного (в "Моих зельях") ----------
  function showRemoveConfirm(container, combo, state) {
    const originalBtn = container.querySelector(".fav-btn");
    if (!originalBtn) return;

    const confirm = document.createElement("div");
    confirm.className = "fav-confirm";
    confirm.innerHTML = `
      <button type="button" class="fav-confirm-yes" title="Удалить">✓</button>
      <button type="button" class="fav-confirm-no" title="Отмена">✕</button>
    `;

    originalBtn.style.display = "none";
    container.appendChild(confirm);

    const yesBtn = confirm.querySelector(".fav-confirm-yes");
    const noBtn = confirm.querySelector(".fav-confirm-no");

    yesBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      favorites.toggleFavorite(combo);
      renderFavorites(state);
      renderCombinations(state);
      renderIngredients(state);
    });

    noBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      confirm.remove();
      originalBtn.style.display = "";
    });
  }

  // ---------- Подтверждение удаления (для карточки комбинации) ----------
  function showRemoveConfirmInCard(card, originalBtn, combo, state) {
    const confirm = document.createElement("div");
    confirm.className = "fav-confirm fav-confirm-card";
    confirm.innerHTML = `
      <button type="button" class="fav-confirm-yes" title="Удалить">✓</button>
      <button type="button" class="fav-confirm-no" title="Отмена">✕</button>
    `;

    originalBtn.style.display = "none";
    card.appendChild(confirm);

    const yesBtn = confirm.querySelector(".fav-confirm-yes");
    const noBtn = confirm.querySelector(".fav-confirm-no");

    yesBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      favorites.toggleFavorite(combo);
      renderFavorites(state);
      renderCombinations(state);
      renderIngredients(state);
    });

    noBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      confirm.remove();
      originalBtn.style.display = "";
    });
  }

  // ---------- Общий рендер ----------
  function renderAll(state) {
    renderEffectsGrid(state);
    renderIngredients(state);
    renderCombinations(state);
    renderFavorites(state);
  }

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.ui = {
    renderEffectsGrid,
    renderIngredients,
    renderCombinations,
    renderFavorites,
    renderAll,
  };
})();