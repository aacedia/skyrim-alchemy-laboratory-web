// js/ui/ui-ingredients.js
// Рендер списка ингредиентов.

(function () {
    "use strict";

    const {
        EFFECTS,
        INGREDIENTS,
    } = window.Alchemy.config;
    const favorites = window.Alchemy.favorites;

    const ingredientsListEl = document.getElementById("ingredients-list");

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

        if (query) {
            matched = matched.filter((ing) =>
                ing.name.toLowerCase().includes(query)
            );
        }

        const favFormIds = favorites.getFavoriteIngredientFormIds();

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

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.uiParts = window.Alchemy.uiParts || {};
    window.Alchemy.uiParts.renderIngredients = renderIngredients;
})();
