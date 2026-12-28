// js/ui/ui-effects.js
// Рендер сетки эффектов.

(function () {
    "use strict";

    const {
        EFFECTS,
        effectToIngredients,
        isNegativeEffect,
        getResourceType,
        getIcon,
    } = window.Alchemy.config;

    const effectsGrid = document.getElementById("effects-grid");

    function renderEffectsGrid(state) {
        effectsGrid.innerHTML = "";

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

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.uiParts = window.Alchemy.uiParts || {};
    window.Alchemy.uiParts.renderEffectsGrid = renderEffectsGrid;
})();
