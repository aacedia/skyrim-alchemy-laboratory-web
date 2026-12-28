// js/cache.js
// Обёртка над предвычисленным кэшем (data/cache.js).
// Если data/cache.js не подключён — работает как раньше (пустые Map).

(function () {
  "use strict";

  const baked = window.ALCHEMY_CACHE || {
    single: {},
    pair: {},
    triple: {},
  };

  function toSetMap(obj, fields) {
    const map = new Map();
    for (const [key, value] of Object.entries(obj)) {
      const entry = {};
      for (const field of fields) {
        entry[field] = new Set(value[field] || []);
      }
      map.set(key, entry);
    }
    return map;
  }

  const addableCache = toSetMap(baked.pair || {}, ["pair", "tripleOnly"]);
  const singleCache = toSetMap(baked.single || {}, [
    "pair",
    "tripleOnly",
    "incompatible",
  ]);
  const tripleCache = toSetMap(baked.triple || {}, ["pair"]);

  window.Alchemy = window.Alchemy || {};
  window.Alchemy.cache = {
    addableCache,
    singleCache,
    tripleCache,
    baked: true,
  };
})();