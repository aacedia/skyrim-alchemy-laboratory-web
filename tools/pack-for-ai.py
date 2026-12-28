#!/usr/bin/env python3
"""
Упаковщик проекта Skyrim Alchemy Calculator в бандлы для анализа ИИ.

Скрипт лежит в <project>/tools/pack-for-ai.py.
По умолчанию сохраняет бандлы в <project>/temp/.

Примеры:
  python pack-for-ai.py
  python pack-for-ai.py "D:\\work\\potion-calc-html"
  python pack-for-ai.py . --max-chars 300000 --dry-run
  python pack-for-ai.py . --out-dir .\\ai-bundles
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


# ---------- Пути ----------

TOOLS_DIR_NAME = "tools"
OUT_DIR_NAME = "temp"
DEFAULT_PROJECT_PATH = r"D:\work\potion-calc-html"
THIS_SCRIPT_NAME = "pack-for-ai.py"


TEXT_EXTENSIONS = {
    ".md", ".txt", ".json", ".ini", ".cfg", ".conf",
    ".html", ".htm",
    ".js", ".mjs", ".cjs", ".ts",
    ".css", ".scss", ".less",
    ".py",
    ".svg",
}

SKIP_DIRS = {
    ".git", ".svn", ".hg", "node_modules",
    "__pycache__", ".venv", "venv", "env",
    "dist", "build", ".idea", ".vscode",
    "temp", "ai-bundles",
    "img",          # картинки — не текстовые
    "data",         # data/ — не попадает в бандлы (ingredients.js, cache.js и т.п.)
}

DEFAULT_OUTPUT_NAMES = (
    "out-js.txt",
    "out-ui.txt",
    "out-css.txt",
    "out-html.txt",
    "out-docs.txt",
    "out-all-1.txt",
    "out-all-2.txt",
)

SKIP_FILES = set(DEFAULT_OUTPUT_NAMES) | {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    "tsconfig.tsbuildinfo",
    THIS_SCRIPT_NAME,
}

# Файлы, которые нужно исключить по относительному пути (а не по имени).
# Сейчас всё, что нужно, исключено через SKIP_DIRS (data/).
SKIP_PATHS: set[str] = set()

SKIP_FILE_PATTERNS = (
    re.compile(r"\.min\.(?:js|css)$", re.IGNORECASE),
    re.compile(r"\.map$", re.IGNORECASE),
    re.compile(r"^out-all-\d+\.txt$", re.IGNORECASE),
)

# Приоритет внутри бандла (чем меньше — тем раньше).
PRIORITY = {
    "index.html": 0,
    # js
    "js/config.js": 20,
    "js/cache.js": 21,
    "js/combos.js": 22,
    "js/analysis.js": 23,
    "js/sort.js": 24,
    "js/favorites.js": 25,
    "js/main.js": 40,
    # js/ui
    "js/ui/ui-utils.js": 50,
    "js/ui/ui-effects.js": 51,
    "js/ui/ui-ingredients.js": 52,
    "js/ui/ui-combos.js": 53,
    "js/ui/ui-favorites.js": 54,
    "js/ui/ui-core.js": 55,
    # css
    "styles/base.css": 100,
    "styles/controls.css": 101,
    "styles/effects.css": 102,
    "styles/ingredients.css": 103,
    "styles/combinations.css": 104,
    "styles/favorites.css": 105,
    # tools
    "tools/pack-for-ai.py": 200,
    "tools/csv_to_js.py": 201,
    "tools/check_effects.py": 202,
    # docs
    "README.md": 300,
    "TESTING.md": 301,
    ".gitignore": 302,
}
PRIORITY_DEFAULT = 1000


@dataclass
class ScanStats:
    found: int = 0
    skipped_size: int = 0
    skipped_read: int = 0
    skipped_binary: int = 0
    skipped_output: int = 0


@dataclass
class BundleStats:
    written: int = 0
    skipped_by_budget: int = 0
    total_chars: int = 0
    parts: int = 1


def detect_default_project() -> str:
    try:
        here = Path(__file__).resolve()
    except NameError:
        return DEFAULT_PROJECT_PATH
    if here.parent.name == TOOLS_DIR_NAME:
        candidate = here.parent.parent
        if (candidate / "index.html").exists() or (candidate / "js").is_dir():
            return str(candidate)
    return DEFAULT_PROJECT_PATH


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Собрать текстовые файлы проекта в бандлы для анализа ИИ."
    )
    parser.add_argument("project", nargs="?", default=detect_default_project(),
                        help="корень проекта (по умолчанию: родитель tools/ или DEFAULT_PROJECT_PATH)")
    parser.add_argument("--out-dir", default=None,
                        help=f"каталог для результатов (по умолчанию: <project>/{OUT_DIR_NAME})")
    parser.add_argument("--max-chars", type=int, default=300_000,
                        help="максимум символов на один бандл (по умолчанию: 300000)")
    parser.add_argument("--max-file-size", type=int, default=2 * 1024 * 1024,
                        help="максимальный размер одного файла в байтах (по умолчанию: 2097152)")
    parser.add_argument("--dry-run", action="store_true",
                        help="показать состав сборок, не записывая файлы")
    parser.add_argument("--quiet", action="store_true",
                        help="не печатать список файлов, только сводку")
    args = parser.parse_args()
    if args.max_chars < 1:
        parser.error("--max-chars должен быть больше нуля")
    if args.max_file_size < 1:
        parser.error("--max-file-size должен быть больше нуля")
    return args


def resolve_out_dir(project_path: Path, out_dir_arg: str | None) -> Path:
    if out_dir_arg:
        return Path(out_dir_arg).expanduser().resolve()
    return (project_path / OUT_DIR_NAME).resolve()


def is_inside(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def is_skipped_file(name: str) -> bool:
    return name in SKIP_FILES or any(pattern.search(name) for pattern in SKIP_FILE_PATTERNS)


def is_text_file(path: Path) -> bool:
    if is_skipped_file(path.name):
        return False
    if path.suffix.lower() in TEXT_EXTENSIONS:
        return True
    return path.suffix == "" and path.name.lower() in {".gitignore", ".env", ".editorconfig"}


def iter_text_files(root: Path, max_file_size: int, stats: ScanStats, out_dir: Path) -> Iterable[Path]:
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        current = Path(dirpath)
        dirnames[:] = sorted(
            name for name in dirnames
            if name not in SKIP_DIRS
            and not (current / name).is_symlink()
            and not is_inside(current / name, out_dir)
        )
        for name in sorted(filenames):
            path = current / name
            if not is_text_file(path) or path.is_symlink():
                continue

            rel = path.relative_to(root).as_posix()
            if rel in SKIP_PATHS:
                continue

            if is_inside(path, out_dir):
                stats.skipped_output += 1
                continue
            try:
                if path.stat().st_size > max_file_size:
                    stats.skipped_size += 1
                    continue
            except OSError:
                stats.skipped_read += 1
                continue
            stats.found += 1
            yield path


def safe_read(path: Path) -> tuple[str | None, str | None]:
    try:
        raw = path.read_bytes()
    except OSError:
        return None, "read"
    if b"\x00" in raw:
        return None, "binary"
    for encoding in ("utf-8-sig", "cp1251"):
        try:
            return raw.decode(encoding), None
        except UnicodeDecodeError:
            pass
    return raw.decode("utf-8", errors="replace"), None


def priority_key(path: Path, root: Path) -> tuple[int, str]:
    rel = path.relative_to(root).as_posix()
    return PRIORITY.get(rel, PRIORITY_DEFAULT), rel.casefold()


def bundle_matches(kind: str, rel: str) -> bool:
    if kind == "js":
        return rel.startswith("js/") and not rel.startswith("js/ui/")
    if kind == "ui":
        return rel.startswith("js/ui/")
    if kind == "css":
        return rel.startswith("styles/") or rel == "style.css"
    if kind == "html":
        return rel.endswith(".html")
    if kind == "docs":
        return rel in {"README.md", "TESTING.md", ".gitignore"}
    if kind == "tools":
        return rel.startswith("tools/")
    raise ValueError(f"Неизвестный тип сборки: {kind}")


def _read_file_payload(root: Path, path: Path) -> tuple[str | None, str | None]:
    rel = path.relative_to(root).as_posix()
    content, error = safe_read(path)
    if error is not None:
        return None, error
    assert content is not None
    header = f"\n### FILE: {rel}\n"
    separator = "" if not content or content.endswith("\n") else "\n"
    return f"{header}{content}{separator}", None


def write_bundle(
    root: Path,
    out_path: Path,
    files: list[Path],
    *,
    title: str,
    max_chars: int,
    dry_run: bool,
) -> BundleStats:
    stats = BundleStats()

    payloads: list[tuple[str, str]] = []
    for path in files:
        block, error = _read_file_payload(root, path)
        if block is None:
            continue
        rel = path.relative_to(root).as_posix()
        payloads.append((rel, block))

    toc_lines = [f"{i:>4}. {rel}" for i, rel in enumerate((r for r, _ in payloads), 1)]
    toc = "\n".join(toc_lines)
    prefix = (
        f"PROJECT: {root.name}\n"
        f"BUNDLE: {title}\n"
        f"FILES:  {len(payloads)}\n\n"
        f"### TABLE OF CONTENTS (output order)\n\n"
        f"{toc}\n\n"
        f"### FILES CONTENT\n\n"
    )

    parts = [prefix]
    total = len(prefix)
    written = 0
    skipped = 0
    for rel, block in payloads:
        if total + len(block) > max_chars:
            skipped += 1
            continue
        parts.append(block)
        total += len(block)
        written += 1

    if skipped:
        note = f"\n... (пропущено файлов из-за лимита MAX_CHARS={max_chars}: {skipped})\n"
        if total + len(note) <= max_chars:
            parts.append(note)
            total += len(note)

    if not dry_run:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text("".join(parts), encoding="utf-8", newline="\n")

    stats.written = written
    stats.skipped_by_budget = skipped
    stats.total_chars = total
    stats.parts = 1
    return stats


BUNDLE_SPECS = (
    ("out-js.txt",    "JS — логика приложения (без ui/)", "js"),
    ("out-ui.txt",    "UI — модули js/ui/*", "ui"),
    ("out-css.txt",   "CSS — стили", "css"),
    ("out-html.txt",  "HTML — index.html", "html"),
    ("out-docs.txt",  "DOCS — README, TESTING, .gitignore", "docs"),
)

ALL_BUNDLE_GROUPS = (
    ("out-all-1.txt", "ALL (часть 1) — js, ui, css, html", {"js", "ui", "css", "html"}),
    ("out-all-2.txt", "ALL (часть 2) — docs, tools", {"docs", "tools"}),
)


def main() -> int:
    args = parse_args()
    root = Path(args.project).expanduser().resolve()
    out_dir = resolve_out_dir(root, args.out_dir)

    if not root.exists():
        print(f"Ошибка: путь не найден: {root}", file=sys.stderr)
        return 2
    if not root.is_dir():
        print(f"Ошибка: это не каталог: {root}", file=sys.stderr)
        return 2

    scan_stats = ScanStats()
    all_files = list(iter_text_files(root, args.max_file_size, scan_stats, out_dir))
    all_files.sort(key=lambda path: priority_key(path, root))

    print(f"Проект: {root}")
    print(f"Каталог вывода: {out_dir}")
    print(f"Найдено текстовых файлов: {len(all_files)}")
    print(
        f"Пропущено: слишком большие={scan_stats.skipped_size}, "
        f"ошибка доступа={scan_stats.skipped_read}, "
        f"файлы вывода={scan_stats.skipped_output}"
    )
    print("-" * 76)

    def report(name: str, stats: BundleStats) -> None:
        mode = "план" if args.dry_run else "готово"
        print(
            f"{name:<24} {mode:<7} "
            f"файлов={stats.written:<4} "
            f"символов={stats.total_chars:<8} "
            f"не вошло={stats.skipped_by_budget}"
        )

    for filename, title, kind in BUNDLE_SPECS:
        files = [
            path for path in all_files
            if bundle_matches(kind, path.relative_to(root).as_posix())
        ]
        target = out_dir / filename
        stats = write_bundle(
            root, target, files,
            title=title,
            max_chars=args.max_chars,
            dry_run=args.dry_run,
        )
        report(filename, stats)
        if not args.quiet:
            for path in files:
                print(f"  - {path.relative_to(root).as_posix()}")

    for filename, title, kinds in ALL_BUNDLE_GROUPS:
        files = [
            path for path in all_files
            if any(
                bundle_matches(kind, path.relative_to(root).as_posix())
                for kind in kinds
            )
        ]
        target = out_dir / filename
        stats = write_bundle(
            root, target, files,
            title=title,
            max_chars=args.max_chars,
            dry_run=args.dry_run,
        )
        report(filename, stats)
        if not args.quiet:
            for path in files:
                print(f"  - {path.relative_to(root).as_posix()}")

    if args.dry_run:
        print("\nПредварительный просмотр завершён. Файлы не записывались.")
        print(f"Были бы сохранены в: {out_dir}")
    else:
        print(f"\nБандлы сохранены в: {out_dir}")

    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        raise
    