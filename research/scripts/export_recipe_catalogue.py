"""Export the approved recipe workbook to the JSON the API imports.

Usage:
    python research/scripts/export_recipe_catalogue.py \
        data/recipes/Sri_Lankan_Recipes_Master_Final.xlsx \
        api/database/data/recipe_catalogue_v1.json

Reads only the All_Recipes_ML_Dataset sheet. Values are copied as written in
the workbook; the only derived fields are the parsed quantity (number/range
taken from the Original_Quantity text), the ordered steps (split from
Cooking_Steps_Ordered) and the yield/time "basis" flags read from
Data_Quality_Status. Nothing is invented: missing values stay null.
"""
from __future__ import annotations

import json
import re
import sys
from collections import OrderedDict
from fractions import Fraction
from pathlib import Path

import openpyxl

SHEET = "All_Recipes_ML_Dataset"
CATEGORY_SLUGS = {
    "Brinjal": "brinjal",
    "Chicken": "chicken",
    "Jackfruit": "jackfruit",
    "Dhal": "parippu",
    "Potato": "potato",
    "Pumpkin": "pumpkin",
}

NUM = r"\d+(?:\.\d+)?(?:\s+\d+/\d+)?|\d+/\d+"


def to_number(text: str) -> float:
    total = Fraction(0)
    for part in text.split():
        total += Fraction(part)
    return float(total)


def parse_quantity(raw) -> dict:
    text = "" if raw is None else str(raw).strip()
    low = text.lower()
    if text in ("", "—", "-", "N/A"):
        return {"kind": "missing", "value": None, "upper": None}
    if low in ("to taste", "as needed"):
        return {"kind": "qualitative", "value": None, "upper": None}
    if low == "unspecified":
        return {"kind": "unspecified", "value": None, "upper": None}
    m = re.fullmatch(rf"({NUM})\s*[-–]\s*({NUM})(?:\s+.*)?", text)
    if m:
        return {"kind": "range", "value": to_number(m.group(1)), "upper": to_number(m.group(2))}
    m = re.fullmatch(rf"({NUM})(?:\s+[A-Za-z].*)?", text)
    if m:
        return {"kind": "exact", "value": to_number(m.group(1)), "upper": None}
    return {"kind": "unparsed", "value": None, "upper": None}


def split_steps(text) -> list[str]:
    if not text:
        return []
    parts = re.split(r"(?:^|\s)\d+\.\s+", str(text).strip())
    return [p.strip() for p in parts if p.strip()]


def basis(status: str) -> tuple[str, str]:
    status = status or ""
    yield_basis = "assumed" if "does not state a yield" in status else "source_stated"
    time_basis = "estimated" if "ESTIMATED: preparation and cooking time" in status else "source_stated"
    return yield_basis, time_basis


def as_int(v):
    return None if v in (None, "") else int(round(float(v)))


def main(src: str, dst: str) -> None:
    wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
    rows = list(wb[SHEET].iter_rows(values_only=True))
    header = rows[0]
    recipes: "OrderedDict[str, dict]" = OrderedDict()

    for row_number, values in enumerate(rows[1:], start=2):
        r = dict(zip(header, values))
        rid = r["Recipe_ID"]
        if not rid:
            continue
        if rid not in recipes:
            yield_basis, time_basis = basis(r["Data_Quality_Status"])
            recipes[rid] = {
                "source_recipe_id": rid,
                "source_title": r["Recipe_Name"],
                "main_ingredient": r["Main_Ingredient"],
                "category_slug": CATEGORY_SLUGS[r["Main_Ingredient"]],
                "recipe_type": r["Recipe_Type"],
                "cooking_variation": r["Cooking_Variation"],
                "region": r["Region"],
                "description": r["Recipe_Description"],
                "base_servings": r["Source_Yield_People"],
                "yield_basis": yield_basis,
                "preparation_minutes": as_int(r["Preparation_Time_Min"]),
                "cooking_minutes": as_int(r["Cooking_Time_Min"]),
                "total_minutes": as_int(r["Total_Time_Min"]),
                "time_basis": time_basis,
                "method": r["Cooking_Method_Paragraph"],
                "steps": split_steps(r["Cooking_Steps_Ordered"]),
                "source": {
                    "source_id": r["Source_ID"],
                    "title": r["Source_Title"],
                    "url": r["Source_URL"],
                    "sheet": SHEET,
                    "row": row_number,
                    "evidence_notes": r["Data_Quality_Status"],
                },
                "ingredients": [],
            }
        q = parse_quantity(r["Original_Quantity"])
        recipes[rid]["ingredients"].append({
            "source_line_id": r["Ingredient_ID"],
            "name": r["Ingredient_Name"],
            "category": r["Ingredient_Category"],
            "is_main": r["Is_Main_Ingredient"] == "Yes",
            "original_quantity": None if r["Original_Quantity"] is None else str(r["Original_Quantity"]),
            "original_unit": r["Original_Unit"],
            "quantity_kind": q["kind"],
            "quantity_value": q["value"],
            "quantity_upper": q["upper"],
            "preparation": None if r["Ingredient_Preparation"] in (None, "N/A") else r["Ingredient_Preparation"],
            "required": r["Required_or_Optional"],
            "notes": r["Ingredient_Notes"],
        })

    out = {
        "workbook": Path(src).name,
        "sheet": SHEET,
        "recipe_count": len(recipes),
        "recipes": list(recipes.values()),
    }
    Path(dst).write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    kinds = {}
    for rec in recipes.values():
        for line in rec["ingredients"]:
            kinds[line["quantity_kind"]] = kinds.get(line["quantity_kind"], 0) + 1
    print(f"{len(recipes)} recipes, {sum(len(r['ingredients']) for r in recipes.values())} ingredient lines, quantity kinds {kinds}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
