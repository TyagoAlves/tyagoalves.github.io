#!/usr/bin/env python3
"""Deterministic local validator for tyagoalves.github.io.

Checks:
  1. All local links, images, data-src-light/dark, CSS and JS across all HTML files.
  2. loja/data/produtos.json syntax and image/route resolution.
  3. sitemap.xml syntax, uniqueness, and route existence.
  4. Absence of legacy external style/layout.js, style/style.css, placeholder captions,
     broken /antigravity-linux/ links, meta-refresh redirects in loja/*/, and legacy
     inline <style> patch blocks.
  5. WinTools integrity (assets/wintools-painel.png exists and untouched in git;
     no wintools/ folder created in this repo).
  6. Asset hygiene warnings (unreferenced assets, oversized images > 350 KB).

Exit code 0 on pass (warnings allowed), 1 on any error.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE_ORIGIN = "https://tyagoalves.github.io"
SIBLING_GH_PAGES_PREFIXES = (
    "/wintools",
    "/OpenDesign-Rust",
    "/Anonimizador-Local-Presidio-JS",
    "/dashboard-financeiro",
    "/dashboard-financeiro-app",
    "/planos-para-2027",
    "/quadro-kanban-de-atividades",
    "/tiktok-gadgets-conteudo",
    "/youtube-postagem-de-videos",
    "/aplicativo-do-pet",
)
LEGACY_STYLE_IDS = (
    "portal-local-fix",
    "sidebar-related-contrast-fix",
    "adendo5-sidebar-theme-fix",
    "adendo6-sidebar-all-fix",
    "adendo6-home-theme-fix",
    "adendo6-proj-grid-light-override",
    "proj-btn-palette-fix",
    "rodada6-theme-contrast-fix",
    "rodada7-carousel-smooth",
    "proj-badge-fix",
    "wintools-cta-band",
    "project-standard-layout",
    "outros-projetos-layout-fix",
    "btn-blue-contrast-fix",
    "btn-blue-force-white",
    "loja-nav-sync",
)
IMAGE_EXTS = {".png", ".webp", ".jpg", ".jpeg", ".svg", ".gif"}


def is_sibling_repo_path(path: str) -> bool:
    for prefix in SIBLING_GH_PAGES_PREFIXES:
        if path == prefix or path.startswith(prefix + "/"):
            return True
    return False


def resolve_local_ref(base_file: Path, raw_ref: str) -> tuple[bool, Path | None]:
    """Return (should_exist_locally, resolved_path)."""
    ref = raw_ref.strip()
    if not ref or ref.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
        return False, None
    if ref.startswith(("http://", "https://")):
        if not ref.startswith(SITE_ORIGIN + "/"):
            return False, None
        parsed = urlsplit(ref)
        path = unquote(parsed.path)
        if is_sibling_repo_path(path):
            return False, None
        rel = path.lstrip("/")
        target = ROOT / rel
    elif ref.startswith("/"):
        parsed = urlsplit(ref)
        path = unquote(parsed.path)
        if is_sibling_repo_path(path):
            return False, None
        target = ROOT / path.lstrip("/")
    else:
        parsed = urlsplit(ref)
        rel = unquote(parsed.path)
        if not rel:
            return False, None
        target = (base_file.parent / rel).resolve()

    try:
        target.relative_to(ROOT)
    except ValueError:
        return True, target

    if target.is_dir():
        return True, target / "index.html"
    if str(raw_ref).split("?")[0].split("#")[0].endswith("/"):
        return True, target / "index.html"
    return True, target


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    html_files = sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts)
    referenced_files: set[Path] = set()

    attr_pattern = re.compile(
        r"""\b(?:href|src|data-src-light|data-src-dark)=["']([^"']+)["']""",
        re.IGNORECASE,
    )
    meta_img_pattern = re.compile(
        r"""<meta[^>]+(?:property=["']og:image["']|name=["']twitter:image["'])[^>]+content=["']([^"']+)["']""",
        re.IGNORECASE,
    )
    js_asset_pattern = re.compile(
        r"""["']((?:\.\./|/)?(?:assets/img/[^\s"']+|assets/wintools-painel\.png|loja/assets/[^\s"']+))["']"""
    )

    for html_path in html_files:
        rel = html_path.relative_to(ROOT).as_posix()
        text = html_path.read_text(encoding="utf-8", errors="replace")

        # Forbidden legacy patterns
        if "style/layout.js" in text:
            errors.append(f"{rel}: contains forbidden external style/layout.js")
        if "style/style.css" in text:
            errors.append(f"{rel}: contains forbidden external style/style.css")
        if "/antigravity-linux/" in text:
            errors.append(f"{rel}: contains broken route /antigravity-linux/")
        if "substituir quando houver print dedicado" in text.lower():
            errors.append(f"{rel}: contains placeholder caption")
        if rel.startswith("loja/") and re.search(r'http-equiv=["\']refresh["\']', text, re.I):
            errors.append(f"{rel}: contains meta-refresh redirect")

        for sid in LEGACY_STYLE_IDS:
            if re.search(rf'<style[^>]+id=["\']{re.escape(sid)}["\']', text, re.I):
                errors.append(f"{rel}: contains legacy inline patch <style id=\"{sid}\">")

        # Duplicate <script src>
        script_srcs = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', text, re.I)
        if len(script_srcs) != len(set(script_srcs)):
            errors.append(f"{rel}: contains duplicate <script src> tags: {script_srcs}")

        # Check all href/src/data-src-* attributes + og:image/twitter:image + JS asset strings
        refs = (
            attr_pattern.findall(text)
            + meta_img_pattern.findall(text)
            + js_asset_pattern.findall(text)
        )
        for ref in refs:
            if "${" in ref or "{{" in ref:
                continue
            should_exist, target = resolve_local_ref(html_path, ref)
            if not should_exist or target is None:
                continue
            if not target.exists():
                errors.append(f"{rel}: broken reference -> {ref} (expected {target})")
            else:
                referenced_files.add(target.resolve())

    # Validate JS files for syntax (if node exists) and asset refs
    js_files = sorted(p for p in ROOT.rglob("*.js") if ".git" not in p.parts)
    for js_path in js_files:
        rel = js_path.relative_to(ROOT).as_posix()
        txt = js_path.read_text(encoding="utf-8", errors="replace")
        for m in re.findall(r"""["'](/assets/[^"']+)["']""", txt):
            should_exist, target = resolve_local_ref(js_path, m)
            if should_exist and target is not None:
                if not target.exists():
                    errors.append(f"{rel}: broken JS asset reference -> {m}")
                else:
                    referenced_files.add(target.resolve())
        proc = subprocess.run(["node", "--check", str(js_path)], capture_output=True, text=True)
        if proc.returncode != 0:
            errors.append(f"{rel}: JS syntax error: {proc.stderr.strip()}")

    # Validate loja/data/produtos.json
    produtos_path = ROOT / "loja" / "data" / "produtos.json"
    if not produtos_path.exists():
        errors.append("loja/data/produtos.json: missing")
    else:
        try:
            data = json.loads(produtos_path.read_text(encoding="utf-8"))
            items = data.get("itens") if isinstance(data, dict) else data
            if not isinstance(items, list) or not items:
                errors.append("loja/data/produtos.json: no catalog items found")
            else:
                loja_dir = ROOT / "loja"
                for idx, item in enumerate(items):
                    if not isinstance(item, dict):
                        continue
                    for key in ("imagem", "capa", "image"):
                        val = item.get(key)
                        if isinstance(val, str) and val.strip():
                            ok, target = resolve_local_ref(loja_dir / "index.html", val)
                            if ok and target:
                                if not target.exists():
                                    errors.append(f"produtos.json[{idx}].{key}: missing file {val}")
                                else:
                                    referenced_files.add(target.resolve())
                    for key in ("url", "href", "link"):
                        val = item.get(key)
                        if isinstance(val, str) and val.strip():
                            ok, target = resolve_local_ref(loja_dir / "index.html", val)
                            if ok and target and not target.exists():
                                errors.append(f"produtos.json[{idx}].{key}: broken route {val}")
        except json.JSONDecodeError as exc:
            errors.append(f"loja/data/produtos.json: invalid JSON ({exc})")

    # Validate sitemap.xml
    sitemap_path = ROOT / "sitemap.xml"
    if not sitemap_path.exists():
        errors.append("sitemap.xml: missing")
    else:
        try:
            tree = ET.parse(sitemap_path)
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            locs = [el.text.strip() for el in tree.findall(".//sm:loc", ns) if el.text]
            if len(locs) != len(set(locs)):
                errors.append("sitemap.xml: contains duplicate <loc> entries")
            for loc in locs:
                ok, target = resolve_local_ref(sitemap_path, loc)
                if ok and target and not target.exists():
                    errors.append(f"sitemap.xml: route missing locally -> {loc}")
        except ET.ParseError as exc:
            errors.append(f"sitemap.xml: invalid XML ({exc})")

    # WinTools integrity check
    wintools_img = ROOT / "assets" / "wintools-painel.png"
    if not wintools_img.exists():
        errors.append("WinTools integrity: assets/wintools-painel.png is missing!")
    if (ROOT / "wintools").exists():
        errors.append("WinTools integrity: wintools/ directory must NOT exist in this repo!")
    git_wt = subprocess.run(
        ["git", "-C", str(ROOT), "status", "--short", "--", "wintools/", "assets/wintools-painel.png"],
        capture_output=True,
        text=True,
    )
    if git_wt.returncode == 0 and git_wt.stdout.strip():
        errors.append(f"WinTools integrity: untouched files modified:\n{git_wt.stdout.strip()}")

    # Asset hygiene warnings (unreferenced media & oversized images)
    for media_root in (ROOT / "assets", ROOT / "loja" / "assets"):
        if not media_root.exists():
            continue
        for p in sorted(media_root.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in IMAGE_EXTS:
                continue
            rel = p.relative_to(ROOT).as_posix()
            if p.resolve() not in referenced_files and rel != "assets/wintools-painel.png":
                warnings.append(f"Unreferenced image: {rel}")
            size_kb = p.stat().st_size / 1024
            if size_kb > 450 and rel != "assets/wintools-painel.png":
                warnings.append(f"Large image ({size_kb:.0f} KB): {rel}")

    print(f"Validated {len(html_files)} HTML files, {len(js_files)} JS files, produtos.json, sitemap.xml.")
    if warnings:
        print(f"\nWarnings ({len(warnings)}):")
        for w in warnings:
            print(f"  [WARN] {w}")
    if errors:
        print(f"\nErrors ({len(errors)}):")
        for e in errors:
            print(f"  [ERR]  {e}")
        return 1
    print("\nOK: 0 errors.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
