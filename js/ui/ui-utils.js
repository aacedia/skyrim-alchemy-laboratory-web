// js/ui/ui-utils.js
// Общие утилиты для ui-модулей: escapeHtml, refreshRelated.

(function () {
    "use strict";

    // Экранирование HTML для значений, попадающих в атрибуты/текст
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    // Перерисовать всё, что зависит от избранного:
    //   - "Мои зелья"
    //   - "Комбинации"
    //   - "Ингредиенты" (звёздочки/рамка у избранных)
    function refreshRelated(state) {
        const parts = window.Alchemy.uiParts || {};
        if (parts.renderFavorites) parts.renderFavorites(state);
        if (parts.renderCombinations) parts.renderCombinations(state);
        if (parts.renderIngredients) parts.renderIngredients(state);
    }

    window.Alchemy = window.Alchemy || {};
    window.Alchemy.uiParts = window.Alchemy.uiParts || {};
    window.Alchemy.uiParts.escapeHtml = escapeHtml;
    window.Alchemy.uiParts.refreshRelated = refreshRelated;
})();
