#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Конвертирует ingredients.csv в ingredients.js и cache.js.

Оптимизированная версия: перебирает связки ингредиентов один раз
и раскладывает результаты по ключам кэша.

Запуск:
    python csv_to_js.py
"""

import csv
import json
import os
import time
from collections import OrderedDict, defaultdict


# ---------- Классификация эффектов (должна совпадать с js/config.js) ----------
# Отрицательные по точному ID
NEGATIVE_EXACT = {
    "MAG_AlchFear",
    "MAG_AlchFrenzy",
    "MAG_AlchParalysis",
    "MAG_AlchSilence",
    "MAG_AlchBurden",
    "MAG_AlchSlow",
    "MAG_AlchCalm",
    "MAG_AlchCommand",
}

# Отрицательные по подстроке (но не Damage — для него отдельное правило)
NEGATIVE_PATTERNS = ("Ravage", "Weakness", "LingeringDamage")


def is_negative(eff_id: str) -> bool:
    # Reflect Damage — положительный эффект (не путать с Damage *)
    if eff_id == "MAG_AlchReflectDamage":
        return False
    if eff_id in NEGATIVE_EXACT:
        return True
    # Damage * — только если ID начинается с MAG_AlchDamage
    if eff_id.startswith("MAG_AlchDamage"):
        return True
    for p in NEGATIVE_PATTERNS:
        if p in eff_id:
            return True
    return False


# ---------- Парсинг CSV ----------
def parse_effect(raw: str):
    raw = raw.strip()
    if not raw:
        return None, None
    effect_id = raw.split()[0]
    name = effect_id
    if '"' in raw:
        try:
            name = raw.split('"')[1]
        except IndexError:
            pass
    return effect_id, name


def load_data(csv_path: str):
    effects = OrderedDict()
    ingredients = OrderedDict()

    with open(csv_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, delimiter=";")
        for row in reader:
            form_id = row["FormID"].strip()
            name = row["Name"].strip()
            value = int(row["Value"]) if row["Value"].strip() else 0
            effect_id, effect_name = parse_effect(row["BaseEffect"])
            if effect_id is None:
                continue

            if effect_id not in effects:
                effects[effect_id] = effect_name

            if form_id not in ingredients:
                ingredients[form_id] = {
                    "formId": form_id,
                    "name": name,
                    "value": value,
                    "effects": [],
                }
            if effect_id not in ingredients[form_id]["effects"]:
                ingredients[form_id]["effects"].append(effect_id)

    return effects, list(ingredients.values())


# ---------- Предвычисление кэша ----------
def _process_combo(common, is_pair, single_pair, single_triple,
                   pair_pair, pair_triple):
    """
    Обрабатывает одну связку ингредиентов с множеством эффектов `common`.
    Раскладывает по single_* и pair_* аккумуляторам.
    """
    common_list = list(common)

    # Для single: каждый эффект e1 получает остальные
    target_single = single_pair if is_pair else single_triple
    for e1 in common_list:
        rest = common - {e1}
        target_single[e1].update(rest)

    # Для pair: каждая пара (e1, e2) получает остальные
    target_pair = pair_pair if is_pair else pair_triple
    L = len(common_list)
    for i in range(L):
        e1 = common_list[i]
        for j in range(i + 1, L):
            e2 = common_list[j]
            key = (e1, e2) if e1 < e2 else (e2, e1)
            rest = common - {e1, e2}
            target_pair[key].update(rest)


def _process_triple(common, triple_pair):
    """
    Для связки с множеством эффектов `common` (обычно 3–4):
    каждая тройка эффектов получает остальные как "четвёртые".
    """
    common_list = list(common)
    L = len(common_list)
    if L < 4:
        # Если эффектов < 4, добавить четвёртый нельзя — пропускаем
        return
    for i in range(L):
        e1 = common_list[i]
        for j in range(i + 1, L):
            e2 = common_list[j]
            for k in range(j + 1, L):
                e3 = common_list[k]
                key = tuple(sorted((e1, e2, e3)))
                rest = common - {e1, e2, e3}
                if rest:
                    triple_pair[key].update(rest)


def build_cache(effects, ingredients):
    all_effects = list(effects.keys())
    neg = {e: is_negative(e) for e in all_effects}

    single_pair = defaultdict(set)
    single_triple = defaultdict(set)
    pair_pair = defaultdict(set)
    pair_triple = defaultdict(set)
    # triple_pair[(e1,e2,e3)] — эффекты, добавляемые к тройке (четвёртые)
    triple_pair = defaultdict(set)

    n = len(ingredients)
    ing_effects = [set(ing["effects"]) for ing in ingredients]

    # --- Пары ингредиентов ---
    for i in range(n):
        ei = ing_effects[i]
        for j in range(i + 1, n):
            common = ei & ing_effects[j]
            if not common:
                continue
            _process_combo(
                common, True,
                single_pair, single_triple,
                pair_pair, pair_triple,
            )

    # --- Тройки ингредиентов ---
    for i in range(n):
        ei = ing_effects[i]
        for j in range(i + 1, n):
            ej = ing_effects[j]
            cij = ei & ej
            for k in range(j + 1, n):
                ek = ing_effects[k]
                common = cij | (ei & ek) | (ej & ek)
                if not common:
                    continue
                _process_combo(
                    common, False,
                    single_pair, single_triple,
                    pair_pair, pair_triple,
                )
                # Для тройки: каждая тройка эффектов получает остальные
                # как "четвёртые"
                _process_triple(common, triple_pair)

    # --- Сборка single-кэша ---
    single = {}
    for e1 in all_effects:
        sp = set(single_pair.get(e1, set()))
        st = set(single_triple.get(e1, set()))
        sp.discard(e1)
        st.discard(e1)

        e1_neg = neg[e1]

        if e1_neg:
            sp_p = sorted(e for e in sp if neg[e])
            st_p = sorted(e for e in st if neg[e] and e not in sp)
            inc_p = sorted(
                e for e in all_effects
                if e != e1 and (
                    not neg[e]
                    or (e not in sp and e not in st)
                )
            )
        else:
            sp_p = sorted(e for e in sp if not neg[e])
            st_p = sorted(e for e in st if not neg[e] and e not in sp)
            inc_p = sorted(
                e for e in all_effects
                if e != e1 and (
                    neg[e]
                    or (e not in sp and e not in st)
                )
            )

        single[f"{e1}|p"] = {
            "pair": sp_p,
            "tripleOnly": st_p,
            "incompatible": inc_p,
        }

        single[f"{e1}|a"] = {
            "pair": sorted(sp),
            "tripleOnly": sorted(st - sp),
            "incompatible": sorted(
                e for e in all_effects
                if e != e1 and e not in sp and e not in st
            ),
        }

    # --- Сборка pair-кэша ---
    pair = {}
    for i, e1 in enumerate(all_effects):
        for e2 in all_effects[i + 1:]:
            a, b = (e1, e2) if e1 < e2 else (e2, e1)
            key_pair = (a, b)

            pp = set(pair_pair.get(key_pair, set()))
            pt = set(pair_triple.get(key_pair, set()))
            pp.discard(a)
            pp.discard(b)
            pt.discard(a)
            pt.discard(b)

            if neg[a] and neg[b]:
                sign = "negative"
            elif not neg[a] and not neg[b]:
                sign = "positive"
            else:
                sign = "mixed"

            if sign == "positive":
                pp_p = sorted(e for e in pp if not neg[e])
                pt_p = sorted(e for e in pt if not neg[e] and e not in pp)
            elif sign == "negative":
                pp_p = sorted(e for e in pp if neg[e])
                pt_p = sorted(e for e in pt if neg[e] and e not in pp)
            else:
                pp_p = sorted(pp)
                pt_p = sorted(pt - pp)

            pair[f"{a}|{b}|p|{sign}"] = {
                "pair": pp_p,
                "tripleOnly": pt_p,
            }
            pair[f"{a}|{b}|a|{sign}"] = {
                "pair": sorted(pp),
                "tripleOnly": sorted(pt - pp),
            }

    # --- Сборка triple-кэша ---
    triple = {}
    for i, e1 in enumerate(all_effects):
        for j in range(i + 1, len(all_effects)):
            e2 = all_effects[j]
            for k in range(j + 1, len(all_effects)):
                e3 = all_effects[k]
                key_triple = tuple(sorted((e1, e2, e3)))

                tp = set(triple_pair.get(key_triple, set()))
                tp.discard(e1)
                tp.discard(e2)
                tp.discard(e3)

                neg1, neg2, neg3 = neg[e1], neg[e2], neg[e3]
                if neg1 and neg2 and neg3:
                    sign = "negative"
                elif not neg1 and not neg2 and not neg3:
                    sign = "positive"
                else:
                    sign = "mixed"

                if sign == "positive":
                    tp_p = sorted(e for e in tp if not neg[e])
                elif sign == "negative":
                    tp_p = sorted(e for e in tp if neg[e])
                else:
                    tp_p = sorted(tp)

                a, b, c = key_triple
                triple[f"{a}|{b}|{c}|p|{sign}"] = {"pair": tp_p}
                triple[f"{a}|{b}|{c}|a|{sign}"] = {"pair": sorted(tp)}

    return {"single": single, "pair": pair, "triple": triple}


# ---------- Запись файлов ----------
def write_ingredients_js(js_path, effects, ingredients):
    with open(js_path, "w", encoding="utf-8") as f:
        f.write("// ingredients.js\n")
        f.write("// Автоматически сгенерировано из ingredients.csv\n")
        f.write("// Формат: window.EFFECTS = { effectId: \"Effect Name\", ... }\n")
        f.write("//         window.INGREDIENTS = [ { formId, name, value, effects: [...] }, ... ]\n\n")
        f.write("window.EFFECTS = ")
        f.write(json.dumps(effects, ensure_ascii=False, indent=2))
        f.write(";\n\n")
        f.write("window.INGREDIENTS = ")
        f.write(json.dumps(ingredients, ensure_ascii=False, indent=2))
        f.write(";\n")


def write_cache_js(js_path, cache):
    with open(js_path, "w", encoding="utf-8") as f:
        f.write("// cache.js\n")
        f.write("// Автоматически сгенерировано из ingredients.csv\n")
        f.write("// Предвычисленный кэш совместимости эффектов.\n\n")
        f.write("window.ALCHEMY_CACHE = ")
        f.write(json.dumps(cache, ensure_ascii=False, separators=(",", ":")))
        f.write(";\n")


def convert():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    csv_path = os.path.join(base_dir, "ingredients.csv")
    ingredients_js_path = os.path.join(base_dir, "ingredients.js")
    cache_js_path = os.path.join(base_dir, "cache.js")

    if not os.path.isfile(csv_path):
        raise FileNotFoundError(f"Не найден файл: {csv_path}")

    t0 = time.time()
    print("Загрузка CSV...")
    effects, ingredients = load_data(csv_path)
    print(f"  ингредиентов: {len(ingredients)}, эффектов: {len(effects)}")
    print(f"  время: {time.time() - t0:.2f} с")

    print("Запись ingredients.js...")
    write_ingredients_js(ingredients_js_path, effects, ingredients)

    t1 = time.time()
    print("Предвычисление кэша...")
    cache = build_cache(effects, ingredients)
    print(f"  время: {time.time() - t1:.2f} с")

    print("Запись cache.js...")
    write_cache_js(cache_js_path, cache)

    size_ing = os.path.getsize(ingredients_js_path) / 1024
    size_cache = os.path.getsize(cache_js_path) / 1024
    print(f"OK: ingredients.js — {size_ing:.1f} КБ, cache.js — {size_cache:.1f} КБ")
    print(f"Общее время: {time.time() - t0:.2f} с")


if __name__ == "__main__":
    convert()