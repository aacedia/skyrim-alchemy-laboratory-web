// js/ui/ui-favorites.js
// Рендер "Моих зелий" + подтверждение удаления для правой колонки.

(function () {
    "use strict";

    const { EFFECTS } = window.Alchemy.config;
    const { getComboEffects } = window.Alchemy.combos;
    const favorites = window.Alchemy.favorites;

    // Из ui-utils.js (подключается первым)
    const escapeHtml = window.Alchemy.uiParts.escapeHtml;
    const refreshRelated = window.Alchemy.uiParts.refreshRelated;

    const favoritesListEl = document.getElementById("favorites-list");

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

            const iconBound = favorites.isIconEffectBound(combo);
            const iconTitle = iconBound
                ? "Иконка определяется эффектом"
                : "Нажмите, чтобы сменить иконку";

            const item = document.createElement("div");
            item.className = "fav-item";

            const card = document.createElement("div");
            card.className = "combo-card";
            card.innerHTML = `
        <div class="potion-title-row">
          <img class="potion-icon${iconBound ? " bound" : " clickable"}" src="${icon}" alt="" title="${iconTitle}" />
          <input class="potion-name-input" type="text" value="${escapeHtml(potionName)}" placeholder="Название зелья" />
          <span class="price">${price} <img class="septim-icon" src="img/septim.png" alt="септимы" title="Септимы" /></span>
        </div>
        <div class="ing-names">${combo.map((ing) => ing.name).join(" + ")}</div>
        <div class="combo-effects">${effectsChips}</div>
      `;

            // Клик по иконке — сменить на случайную (если не привязана к эффекту)
            const iconEl = card.querySelector(".potion-icon");
            iconEl.addEventListener("click", (ev) => {
                ev.stopPropagation();
                const next = favorites.cyclePotionIcon(combo);
                if (next !== null) {
                    renderFavorites(state);
                }
            });

            // Переименование
            const nameInput = card.querySelector(".potion-name-input");
            nameInput.addEventListener("change", () => {
                favorites.setPotionName(combo, nameInput.value);
                nameInput.value = favorites.getPotionName(combo, i);
            });
            nameInput.addEventListener("keydown", (ev) => {
                if (ev.key === "Enter") nameInput.blur();
                if (ev.key === "Escape") {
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

    // ---------- Подтверждение удаления из избранного ----------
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
            confirm.remove();
            refreshRelated(state);
        });

        noBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            confirm.remove();
            originalBtn.style.display = "";
        });
    }

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.uiParts = window.Alchemy.uiParts || {};
    window.Alchemy.uiParts.renderFavorites = renderFavorites;
    window.Alchemy.uiParts.showRemoveConfirm = showRemoveConfirm;
})();