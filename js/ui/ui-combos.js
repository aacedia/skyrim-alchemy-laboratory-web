// js/ui/ui-combos.js
// Рендер комбинаций + подтверждение удаления для карточки комбинации.

(function () {
    "use strict";

    const { EFFECTS } = window.Alchemy.config;
    const { findCombos } = window.Alchemy.combos;
    const favorites = window.Alchemy.favorites;

    // Из ui-utils.js (подключается первым)
    const refreshRelated = window.Alchemy.uiParts.refreshRelated;

    const combinationsListEl = document.getElementById("combinations-list");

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
                    showRemoveConfirmInCard(card, favBtn, combo, state);
                } else {
                    favorites.toggleFavorite(combo);
                    refreshRelated(state);
                }
            });

            combinationsListEl.appendChild(card);
        }
    }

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
    window.Alchemy.uiParts.renderCombinations = renderCombinations;
    window.Alchemy.uiParts.showRemoveConfirmInCard = showRemoveConfirmInCard;
})();
