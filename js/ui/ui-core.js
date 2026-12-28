// js/ui/ui-core.js
// Общие вещи: escapeHtml, renderAll, сборка window.Alchemy.ui.

(function () {
    "use strict";

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    // Делаем escapeHtml доступным для других ui-модулей
    window.Alchemy = window.Alchemy || {};
    window.Alchemy.uiParts = window.Alchemy.uiParts || {};
    window.Alchemy.uiParts.escapeHtml = escapeHtml;

    // renderAll использует функции из window.Alchemy.uiParts
    function renderAll(state) {
        const parts = window.Alchemy.uiParts;
        if (parts.renderEffectsGrid) parts.renderEffectsGrid(state);
        if (parts.renderIngredients) parts.renderIngredients(state);
        if (parts.renderCombinations) parts.renderCombinations(state);
        if (parts.renderFavorites) parts.renderFavorites(state);
    }

    // Собираем публичный API
    window.Alchemy.ui = {
        renderAll,
        renderEffectsGrid: (s) => window.Alchemy.uiParts.renderEffectsGrid(s),
        renderIngredients: (s) => window.Alchemy.uiParts.renderIngredients(s),
        renderCombinations: (s) => window.Alchemy.uiParts.renderCombinations(s),
        renderFavorites: (s) => window.Alchemy.uiParts.renderFavorites(s),
    };
})();
