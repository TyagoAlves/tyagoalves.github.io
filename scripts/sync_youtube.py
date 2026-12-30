#!/usr/bin/env python3
"""Sincroniza vídeos e Shorts do canal @TyagoASouza no YouTube e unifica
YouTube (@TyagoASouza), Instagram Reels (@tyagoalvesds) e TikTok (@seuachadotech)
em tyagoalves.github.io/videos/.

Funcionalidades:
  1. Busca o feed Atom RSS público do canal no YouTube (ou lê XML local com --input,
     ou regenera offline a partir de videos/videos.json com --offline).
  2. Extrai videoId, título, datas, formato (Short vs Vídeo), descrição, capítulos,
     hashtags, thumbnail e gera slugs ASCII kebab-case determinísticos.
  3. Classifica plataformas (videos, shorts, reels, tiktok) preservando overrides
     manuais de `plataformas` e `platformLinks` (links diretos de Reels/TikTok)
     salvos em videos/videos.json.
  4. Gera:
     - videos/videos.json
     - videos/index.html (hub unificado dos 3 perfis oficiais com busca sem acentos,
       filtros Todos/Vídeos/Shorts/Reels/TikTok e grade 3 col.)
     - videos/<slug>/index.html (página dedicada padrão WinTools para cada vídeo
       com player responsivo, descrição, capítulos, comentários Utterances e links
       para os 3 canais oficiais)
  5. Faz merge seguro das URLs /videos/ e /videos/<slug>/ em sitemap.xml sem remover
     URLs existentes nem criar duplicatas.

Uso:
  python3 scripts/sync_youtube.py
  python3 scripts/sync_youtube.py --offline
  python3 scripts/sync_youtube.py --input feed.xml
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import unicodedata
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
VIDEOS_DIR = ROOT / "videos"
VIDEOS_JSON = VIDEOS_DIR / "videos.json"
SITEMAP_PATH = ROOT / "sitemap.xml"

SITE_ORIGIN = "https://tyagoalves.github.io"

# Perfis oficiais unificados em /videos/
CHANNEL_ID = "UC0VwCuRBwP7DJwV61GNjLuA"
CHANNEL_HANDLE = "@TyagoASouza"
CHANNEL_NAME = "Tyago A. Souza"
CHANNEL_URL = "https://www.youtube.com/@TyagoASouza"
SUBSCRIBE_URL = "https://www.youtube.com/@TyagoASouza?sub_confirmation=1"
FEED_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"

INSTAGRAM_HANDLE = "@tyagoalvesds"
INSTAGRAM_URL = "https://www.instagram.com/tyagoalvesds/"

TIKTOK_HANDLE = "@seuachadotech"
TIKTOK_URL = "https://www.tiktok.com/@seuachadotech"

DEFAULT_PROFILES = {
    "youtube": {
        "name": "YouTube",
        "handle": CHANNEL_HANDLE,
        "url": CHANNEL_URL,
        "subscribeUrl": SUBSCRIBE_URL,
        "description": "Vídeos longos (16:9) e Shorts verticais com bastidores, tecnologia, hardware, projetos e rotina.",
    },
    "instagram": {
        "name": "Instagram Reels",
        "handle": INSTAGRAM_HANDLE,
        "url": INSTAGRAM_URL,
        "description": "Reels verticais com rotina, projetos faça-você-mesmo, pet e cortes rápidos no Instagram.",
    },
    "tiktok": {
        "name": "TikTok",
        "handle": TIKTOK_HANDLE,
        "url": TIKTOK_URL,
        "description": "Achadinhos, reviews rápidos, gadgets, hardware e testes reais do dia a dia em vídeo curto.",
    },
}

ATOM_NS = "http://www.w3.org/2005/Atom"
YT_NS = "http://www.youtube.com/xml/schemas/2015"
MEDIA_NS = "http://search.yahoo.com/mrss/"
NS = {"atom": ATOM_NS, "yt": YT_NS, "media": MEDIA_NS}

CHAPTER_RE = re.compile(r"^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s+(.+)$")
URL_RE = re.compile(r"(https?://[^\s<>\"']+)")
HASHTAG_RE = re.compile(r"#([A-Za-zÀ-ÿ0-9_]+)")

VALID_PLATFORMS = ("videos", "shorts", "reels", "tiktok")
TIKTOK_KEYWORDS = (
    "achadinhos",
    "gadgets",
    "tiktok",
    "tiktokshop",
    "hardware",
    "pcgamer",
    "placamae",
    "sabertooth",
    "racao",
    "petlove",
    "galheteiro",
    "cozinha",
    "moto",
    "mecanica",
    "bicicleta",
    "pedal",
    "rotina",
    "lavarlouca",
    "vlog",
    "review",
    "testei",
    "tech",
)


def clean_text(raw: str | None) -> str:
    """Remove caracteres invisíveis e normaliza quebras de linha."""
    if not raw:
        return ""
    text = raw.replace("\r\n", "\n").replace("\r", "\n")
    text = text.replace("\u200b", "").replace("\ufeff", "").replace("\u2060", "")
    return text.strip()


def _normalize_ascii(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    return normalized.encode("ascii", "ignore").decode("ascii").lower()


def _to_ascii_kebab(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", _normalize_ascii(text)).strip("-")


def slugify(title: str, max_len: int = 88, sentence_threshold: int = 72) -> str:
    """Gera um slug ASCII kebab-case limpo, evitando cortes no meio de frases."""
    full_slug = _to_ascii_kebab(title)
    if not full_slug:
        return "video"
    if len(full_slug) <= sentence_threshold:
        return full_slug

    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", title.strip()) if s.strip()]
    if len(sentences) > 1:
        acc = ""
        for sent in sentences:
            candidate = _to_ascii_kebab(f"{acc} {sent}".strip()) if acc else _to_ascii_kebab(sent)
            if len(candidate) <= max_len:
                acc = f"{acc} {sent}".strip() if acc else sent
            else:
                break
        if acc:
            cand_slug = _to_ascii_kebab(acc)
            if len(cand_slug) >= 16:
                return cand_slug

    if len(full_slug) <= max_len:
        return full_slug

    cut = full_slug[:max_len]
    if "-" in cut:
        cut = cut.rsplit("-", 1)[0]
    trailing_stop = {
        "a", "o", "e", "de", "da", "do", "das", "dos", "em",
        "na", "no", "com", "para", "por", "um", "uma", "que",
    }
    parts = cut.split("-")
    while len(parts) > 2 and parts[-1] in trailing_stop:
        parts.pop()
    return "-".join(parts).strip("-") or full_slug[:max_len].strip("-")


def format_date_br(iso_str: str) -> str:
    """Converte ISO-8601 para DD/MM/AAAA."""
    if not iso_str:
        return ""
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        return dt.strftime("%d/%m/%Y")
    except ValueError:
        m = re.match(r"(\d{4})-(\d{2})-(\d{2})", iso_str)
        if m:
            return f"{m.group(3)}/{m.group(2)}/{m.group(1)}"
        return iso_str[:10]


def format_date_iso(iso_str: str) -> str:
    """Extrai YYYY-MM-DD de uma string ISO-8601."""
    if not iso_str:
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")
    m = re.match(r"(\d{4}-\d{2}-\d{2})", iso_str)
    if m:
        return m.group(1)
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def parse_description(raw_description: str) -> dict[str, Any]:
    """Separa descrição limpa em parágrafos, capítulos e hashtags."""
    cleaned = clean_text(raw_description)
    if not cleaned:
        return {"paragraphs": [], "chapters": [], "hashtags": [], "plain_summary": ""}

    cleaned = re.sub(r"\*{2,}\s*$", "", cleaned).strip()
    separated = re.sub(r"(?<=[^\s#])(?=#+[A-Za-zÀ-ÿ0-9_])", "\n", cleaned)
    separated = re.sub(
        r"(#[a-zà-ÿ0-9_]+)([A-ZÀ-Ý][a-zà-ÿ]+\s)",
        r"\1\n\2",
        separated,
    )

    hashtags: list[str] = []
    seen_tags: set[str] = set()
    chapters: list[dict[str, Any]] = []
    paragraphs: list[str] = []

    raw_lines = [ln.strip() for ln in separated.split("\n")]
    for line in raw_lines:
        if not line:
            continue

        cm = CHAPTER_RE.match(line)
        if cm:
            hours = int(cm.group(1)) if cm.group(1) else 0
            mins = int(cm.group(2))
            secs = int(cm.group(3))
            total_seconds = hours * 3600 + mins * 60 + secs
            timestamp = f"{hours:02d}:{mins:02d}:{secs:02d}" if cm.group(1) else f"{mins:02d}:{secs:02d}"
            label = cm.group(4).strip()
            chapters.append({"time": timestamp, "seconds": total_seconds, "label": label})
            continue

        line_tags = HASHTAG_RE.findall(line)
        for tag in line_tags:
            key = tag.lower()
            if key not in seen_tags:
                seen_tags.add(key)
                hashtags.append(tag)

        without_tags = HASHTAG_RE.sub("", line)
        without_tags = re.sub(r"\*{2,}", "", without_tags)
        without_tags = re.sub(r"\s{2,}", " ", without_tags).strip()
        if not without_tags:
            continue

        if re.fullmatch(r"cap[ií]tulos(?:\s+do\s+v[ií]deo)?\s*:?", without_tags, re.IGNORECASE):
            continue

        without_tags = re.sub(r"([\U0001F300-\U0001FAFF\u2600-\u27BF])([A-ZÀ-Ý])", r"\1 \2", without_tags)
        paragraphs.append(without_tags)

    plain_summary = " ".join(paragraphs).strip()
    return {
        "paragraphs": paragraphs,
        "chapters": chapters,
        "hashtags": hashtags,
        "plain_summary": plain_summary,
    }


def make_snippet(summary: str, is_short: bool, max_len: int = 152) -> str:
    """Cria um resumo curto e limpo para cartões e meta descriptions."""
    text = re.sub(r"\s+", " ", summary or "").strip()
    if not text:
        kind = "Short" if is_short else "Vídeo"
        return (
            f"{kind} publicado no canal {CHANNEL_HANDLE} no YouTube. "
            "Assista direto nesta página com player incorporado e espaço para comentários."
        )
    if len(text) <= max_len:
        return text
    cut = text[: max_len - 1]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    cut = cut.rstrip(" ,;:-")
    return cut + "…"


def infer_default_platforms(item: dict[str, Any]) -> list[str]:
    """Determina plataformas padrão do vídeo (shorts/videos + reels + tiktok)."""
    is_short = bool(item.get("isShort"))
    if not is_short:
        return ["videos"]

    platforms = ["shorts", "reels"]
    haystack = _normalize_ascii(
        " ".join(
            [
                str(item.get("title") or ""),
                str(item.get("description") or ""),
                " ".join(item.get("hashtags") or []),
            ]
        )
    )
    if any(kw in haystack for kw in TIKTOK_KEYWORDS):
        platforms.append("tiktok")
    return platforms


def normalize_platforms(raw_list: Any, default_list: list[str], platform_links: dict[str, str | None]) -> list[str]:
    """Normaliza lista de plataformas mantendo ordem canônica e overrides."""
    base: list[str] = []
    if isinstance(raw_list, list) and raw_list:
        for p in raw_list:
            if isinstance(p, str):
                key = p.strip().lower()
                if key in VALID_PLATFORMS and key not in base:
                    base.append(key)
    if not base:
        base = list(default_list)

    if platform_links.get("reels") and "reels" not in base:
        base.append("reels")
    if platform_links.get("tiktok") and "tiktok" not in base:
        base.append("tiktok")

    return [p for p in VALID_PLATFORMS if p in base]


def fetch_feed_xml(url: str) -> bytes:
    """Baixa o XML público do feed Atom do YouTube."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "tyagoalves.github.io/sync_youtube.py (+https://tyagoalves.github.io/videos/)",
            "Accept": "application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def parse_feed_entries(xml_bytes: bytes) -> tuple[dict[str, str], list[dict[str, Any]]]:
    """Extrai metadados do canal e lista de vídeos do Atom XML."""
    root = ET.fromstring(xml_bytes)
    channel_title = (root.findtext("atom:title", default=CHANNEL_NAME, namespaces=NS) or CHANNEL_NAME).strip()
    channel_id = (root.findtext("yt:channelId", default=CHANNEL_ID, namespaces=NS) or CHANNEL_ID).strip()
    if not channel_id.startswith("UC"):
        channel_id = CHANNEL_ID

    channel_meta = {
        "id": channel_id,
        "name": channel_title,
        "handle": CHANNEL_HANDLE,
        "url": CHANNEL_URL,
        "feedUrl": FEED_URL,
    }

    entries: list[dict[str, Any]] = []
    for entry in root.findall("atom:entry", NS):
        video_id = (entry.findtext("yt:videoId", default="", namespaces=NS) or "").strip()
        if not video_id:
            continue

        title = clean_text(entry.findtext("atom:title", default="", namespaces=NS))
        published = clean_text(entry.findtext("atom:published", default="", namespaces=NS))
        updated = clean_text(entry.findtext("atom:updated", default=published, namespaces=NS))

        link = ""
        for link_el in entry.findall("atom:link", NS):
            if link_el.attrib.get("rel", "alternate") == "alternate" and link_el.attrib.get("href"):
                link = link_el.attrib["href"].strip()
                break
        if not link:
            link = f"https://www.youtube.com/watch?v={video_id}"

        media_group = entry.find("media:group", NS)
        description = ""
        views: int | None = None
        if media_group is not None:
            description = clean_text(media_group.findtext("media:description", default="", namespaces=NS))
            stats_el = media_group.find("media:community/media:statistics", NS)
            if stats_el is not None and stats_el.attrib.get("views", "").isdigit():
                views = int(stats_el.attrib["views"])

        is_short = "/shorts/" in link.lower()
        thumbnail = f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
        embed_url = f"https://www.youtube-nocookie.com/embed/{video_id}"

        parsed_desc = parse_description(description)
        snippet = make_snippet(parsed_desc["plain_summary"], is_short)

        entries.append(
            {
                "videoId": video_id,
                "title": title,
                "published": published,
                "updated": updated,
                "publishedDate": format_date_iso(published),
                "publishedFormatted": format_date_br(published),
                "link": link,
                "isShort": is_short,
                "format": "Short" if is_short else "Vídeo",
                "category": "shorts" if is_short else "videos",
                "description": description,
                "snippet": snippet,
                "hashtags": parsed_desc["hashtags"],
                "chapters": parsed_desc["chapters"],
                "thumbnail": thumbnail,
                "embedUrl": embed_url,
                "views": views,
            }
        )

    return channel_meta, entries


def load_existing_videos() -> dict[str, dict[str, Any]]:
    """Carrega videos/videos.json existente (se houver) indexado por videoId."""
    if not VIDEOS_JSON.exists():
        return {}
    try:
        data = json.loads(VIDEOS_JSON.read_text(encoding="utf-8"))
        items = data.get("videos", []) if isinstance(data, dict) else []
        return {
            item["videoId"]: item
            for item in items
            if isinstance(item, dict) and isinstance(item.get("videoId"), str)
        }
    except (OSError, json.JSONDecodeError):
        return {}


def assign_slugs_and_merge(
    fresh_entries: list[dict[str, Any]],
    existing_by_id: dict[str, dict[str, Any]],
    fresh_slugs: bool = False,
) -> list[dict[str, Any]]:
    """Faz merge preservando histórico, slugs, plataformas e overrides manuais de links."""
    merged_by_id: dict[str, dict[str, Any]] = {}

    for vid, old in existing_by_id.items():
        merged_by_id[vid] = dict(old)

    for item in fresh_entries:
        vid = item["videoId"]
        old = existing_by_id.get(vid, {})
        updated_item = dict(item)
        if not fresh_slugs and isinstance(old.get("slug"), str) and old["slug"].strip():
            updated_item["slug"] = old["slug"].strip()
        # Preserva overrides manuais salvos anteriormente em videos.json
        if isinstance(old.get("plataformas"), list) and old["plataformas"]:
            updated_item["plataformas"] = list(old["plataformas"])
        if isinstance(old.get("platformLinks"), dict):
            updated_item["platformLinks"] = dict(old["platformLinks"])
        merged_by_id[vid] = updated_item

    ordered = sorted(
        merged_by_id.values(),
        key=lambda v: (v.get("published") or "", v.get("videoId") or ""),
        reverse=True,
    )

    used_slugs: set[str] = set()
    for item in ordered:
        base_slug = item.get("slug") if (not fresh_slugs and item.get("slug")) else slugify(item["title"])
        slug = base_slug
        if slug in used_slugs:
            suffix = item["videoId"].lower()[:6]
            slug = f"{base_slug}-{suffix}"
            counter = 2
            while slug in used_slugs:
                slug = f"{base_slug}-{suffix}-{counter}"
                counter += 1
        used_slugs.add(slug)
        item["slug"] = slug
        item["pagePath"] = f"/videos/{slug}/"
        item["pageUrl"] = f"{SITE_ORIGIN}/videos/{slug}/"

        if "snippet" not in item or not item["snippet"]:
            parsed = parse_description(item.get("description", ""))
            item["snippet"] = make_snippet(parsed["plain_summary"], bool(item.get("isShort")))
        if "hashtags" not in item or "chapters" not in item:
            parsed = parse_description(item.get("description", ""))
            item["hashtags"] = parsed["hashtags"]
            item["chapters"] = parsed["chapters"]

        # Normaliza platformLinks preservando URLs diretas manuais de Reels e TikTok
        existing_links = item.get("platformLinks") if isinstance(item.get("platformLinks"), dict) else {}
        reels_link = existing_links.get("reels")
        tiktok_link = existing_links.get("tiktok")
        platform_links: dict[str, str | None] = {
            "youtube": item["link"],
            "reels": reels_link.strip() if isinstance(reels_link, str) and reels_link.strip() else None,
            "tiktok": tiktok_link.strip() if isinstance(tiktok_link, str) and tiktok_link.strip() else None,
        }
        item["platformLinks"] = platform_links

        default_platforms = infer_default_platforms(item)
        item["plataformas"] = normalize_platforms(item.get("plataformas"), default_platforms, platform_links)

    return ordered


def linkify_html(text: str) -> str:
    """Escapa HTML e transforma URLs em links clicáveis seguros."""
    parts: list[str] = []
    last = 0
    for m in URL_RE.finditer(text):
        start, end = m.span()
        parts.append(html.escape(text[last:start]))
        raw_url = m.group(1)
        trailing = ""
        while raw_url and raw_url[-1] in ".,;:!?)":
            trailing = raw_url[-1] + trailing
            raw_url = raw_url[:-1]
        esc_url = html.escape(raw_url, quote=True)
        parts.append(f'<a href="{esc_url}" target="_blank" rel="noopener">{esc_url}</a>{html.escape(trailing)}')
        last = end
    parts.append(html.escape(text[last:]))
    return "".join(parts)


def json_for_script(obj: Any) -> str:
    """Serializa JSON seguro para embutir em <script type='application/ld+json'>."""
    return json.dumps(obj, ensure_ascii=False, indent=2).replace("</", "<\\/")


def early_theme_script() -> str:
    return """<script>
  (function () {
    try {
      var saved = localStorage.getItem("tyagoalves-theme") || localStorage.getItem("theme") || localStorage.getItem("wintools-theme");
      var mode = (saved === "light" || saved === "dark") ? saved : "dark";
      document.documentElement.setAttribute("data-theme", mode);
      document.documentElement.classList.toggle("dark", mode === "dark");
      document.documentElement.classList.toggle("light", mode === "light");
    } catch (e) {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  })();
</script>"""


def format_platforms_summary(platforms: list[str]) -> str:
    labels = []
    if "videos" in platforms:
        labels.append("YouTube")
    if "shorts" in platforms:
        labels.append("YouTube Shorts")
    if "reels" in platforms:
        labels.append("Instagram Reels")
    if "tiktok" in platforms:
        labels.append("TikTok")
    return " · ".join(labels) if labels else "YouTube"


def render_videos_hub(videos: list[dict[str, Any]], channel: dict[str, str]) -> str:
    """Gera /videos/index.html unificando YouTube, Instagram Reels e TikTok."""
    total = len(videos)
    regular_count = sum(1 for v in videos if "videos" in v["plataformas"])
    shorts_count = sum(1 for v in videos if "shorts" in v["plataformas"])
    reels_count = sum(1 for v in videos if "reels" in v["plataformas"])
    tiktok_count = sum(1 for v in videos if "tiktok" in v["plataformas"])

    og_image = videos[0]["thumbnail"] if videos else f"{SITE_ORIGIN}/assets/wintools-painel.png"
    meta_desc = (
        f"Hub unificado de vídeos, Shorts, Reels e TikTok de Tyago Alves: "
        f"YouTube ({CHANNEL_HANDLE}), Instagram Reels ({INSTAGRAM_HANDLE}) e TikTok ({TIKTOK_HANDLE}), "
        "com busca instantânea, filtros por plataforma e página dedicada para cada publicação."
    )

    cards_html: list[str] = []
    for idx, v in enumerate(videos):
        platforms = v["plataformas"]
        fmt_slug = "shorts" if v["isShort"] else "videos"
        fmt_label = "Short" if v["isShort"] else "Vídeo"
        fmt_cls = "is-short" if v["isShort"] else "is-video"
        platforms_attr = " ".join(platforms)

        badge_items = [f'<span class="badge video-format {fmt_cls}">{fmt_label}</span>']
        if "reels" in platforms:
            badge_items.append('<span class="badge video-format is-reels">Reels</span>')
        if "tiktok" in platforms:
            badge_items.append('<span class="badge video-format is-tiktok">TikTok</span>')
        badges_html = "".join(badge_items)

        platform_kw_parts = ["youtube", CHANNEL_HANDLE, fmt_label, fmt_slug]
        if "reels" in platforms:
            platform_kw_parts.extend(["instagram", "reels", INSTAGRAM_HANDLE])
        if "tiktok" in platforms:
            platform_kw_parts.extend(["tiktok", TIKTOK_HANDLE])

        tags_text = " ".join(v.get("hashtags", []))
        parsed_kw = parse_description(v.get("description", ""))
        keywords = " ".join(platform_kw_parts + [v["videoId"], tags_text, parsed_kw["plain_summary"]])
        keywords_clean = re.sub(r"\s+", " ", keywords).strip()

        loading_attr = "eager" if idx < 3 else "lazy"
        esc_title = html.escape(v["title"])
        esc_title_attr = html.escape(v["title"], quote=True)
        esc_snippet = html.escape(v["snippet"])
        esc_slug = html.escape(v["slug"], quote=True)
        esc_yt_link = html.escape(v["link"], quote=True)
        esc_thumb = html.escape(v["thumbnail"], quote=True)
        esc_kw = html.escape(keywords_clean, quote=True)
        esc_date_iso = html.escape(v["publishedDate"], quote=True)
        esc_date_br = html.escape(v["publishedFormatted"])

        p_links = v.get("platformLinks") or {}
        reels_href = html.escape(p_links.get("reels") or INSTAGRAM_URL, quote=True)
        tiktok_href = html.escape(p_links.get("tiktok") or TIKTOK_URL, quote=True)

        extra_links: list[str] = [
            (
                f'            <a class="video-plat-pill is-yt" href="{esc_yt_link}" target="_blank" rel="noopener">'
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
                '<span>YouTube</span></a>'
            )
        ]
        if "reels" in platforms:
            extra_links.append(
                f'            <a class="video-plat-pill is-ig" href="{reels_href}" target="_blank" rel="noopener">'
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>'
                '<span>Reels</span></a>'
            )
        if "tiktok" in platforms:
            extra_links.append(
                f'            <a class="video-plat-pill is-tt" href="{tiktok_href}" target="_blank" rel="noopener">'
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.76a8.26 8.26 0 0 0 4.76 1.5V6.82a4.84 4.84 0 0 1-1-.13z"/></svg>'
                '<span>TikTok</span></a>'
            )
        pills_block = "\n".join(extra_links)

        card = f"""    <article class="post video-card" data-format="{fmt_slug}" data-platforms="{html.escape(platforms_attr, quote=True)}" data-keywords="{esc_kw}">
      <a class="video-thumb-link" href="{esc_slug}/" aria-label="Abrir página do vídeo: {esc_title_attr}">
        <img class="thumb" src="{esc_thumb}" alt="Miniatura do vídeo: {esc_title_attr}" width="480" height="360" loading="{loading_attr}" decoding="async">
        <span class="play-badge" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </span>
      </a>
      <div class="in">
        <div class="top-row">
          <div class="platform-badges">{badges_html}</div>
          <time class="video-date" datetime="{esc_date_iso}">{esc_date_br}</time>
        </div>
        <h2><a href="{esc_slug}/">{esc_title}</a></h2>
        <p>{esc_snippet}</p>
        <div class="video-card-footer">
          <a class="video-card-primary" href="{esc_slug}/">Abrir página →</a>
          <div class="video-plat-row" aria-label="Abrir nas plataformas">
{pills_block}
          </div>
        </div>
      </div>
    </article>"""
        cards_html.append(card)

    count_word = "vídeo" if total == 1 else "vídeos"
    cards_joined = "\n\n".join(cards_html)

    return f"""<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Vídeos, Shorts, Reels &amp; TikTok — Tyago Alves</title>
<meta name="description" content="{html.escape(meta_desc, quote=True)}">
<link rel="canonical" href="{SITE_ORIGIN}/videos/">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎬</text></svg>">
<meta property="og:type" content="website">
<meta property="og:title" content="Vídeos, Shorts, Reels &amp; TikTok — Tyago Alves">
<meta property="og:description" content="{html.escape(meta_desc, quote=True)}">
<meta property="og:image" content="{html.escape(og_image, quote=True)}">
<meta property="og:url" content="{SITE_ORIGIN}/videos/">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{html.escape(og_image, quote=True)}">
{early_theme_script()}
<link rel="stylesheet" href="../assets/css/portal.css">
<link rel="stylesheet" href="../assets/css/chrome.css" data-ta-chrome="1">
<style>
  .hub-chip{{
    background:linear-gradient(135deg, #cc1d1d 0%, #c13584 55%, #0e7490 100%);
    color:#ffffff;
  }}
  .hero-stats{{
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    margin-top:14px;
  }}
  .hero-stat{{
    display:inline-flex;
    align-items:center;
    gap:6px;
    padding:4px 10px;
    border-radius:999px;
    border:1px solid var(--line);
    background:var(--surface);
    color:var(--sub);
    font-size:.82rem;
    font-weight:600;
  }}
  .hero-stat b{{color:var(--ink)}}

  /* Faixa dos 3 perfis oficiais */
  .platforms-section{{margin:0 0 26px}}
  .platforms-grid{{
    display:grid;
    grid-template-columns:repeat(3, minmax(0, 1fr));
    gap:16px;
  }}
  .platform-card{{
    position:relative;
    border:1px solid var(--line);
    border-radius:var(--radius);
    padding:18px 20px;
    background:var(--surface);
    box-shadow:var(--card-shadow-rest);
    display:flex;
    flex-direction:column;
    gap:10px;
    min-width:0;
    transition:border-color .18s ease, box-shadow .2s ease, transform .18s ease;
  }}
  .platform-card:hover{{
    box-shadow:var(--card-shadow);
    transform:translateY(-2px);
  }}
  .platform-card.is-yt{{border-top:3px solid #cc1d1d}}
  .platform-card.is-ig{{border-top:3px solid #d9468f}}
  .platform-card.is-tt{{border-top:3px solid #0891b2}}
  .platform-card.is-selected{{
    border-color:var(--blue);
    box-shadow:0 0 0 2px rgba(59,130,246,.22), var(--card-shadow);
  }}
  .platform-head{{
    display:flex;
    align-items:center;
    gap:12px;
  }}
  .platform-icon{{
    width:40px;
    height:40px;
    border-radius:11px;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    flex-shrink:0;
    color:#ffffff;
  }}
  .platform-icon.is-yt{{background:#cc1d1d}}
  .platform-icon.is-ig{{background:linear-gradient(135deg, #f58529 0%, #dd2a7b 55%, #8134af 100%)}}
  .platform-icon.is-tt{{background:linear-gradient(135deg, #0f172a 0%, #0e7490 100%)}}
  .platform-meta{{min-width:0}}
  .platform-meta h2{{
    margin:0;
    font-size:1.03rem;
    color:var(--ink);
    line-height:1.25;
  }}
  .platform-handle{{
    font-size:.82rem;
    font-weight:700;
    color:var(--mut);
    display:block;
    margin-top:2px;
    overflow-wrap:anywhere;
  }}
  .platform-card p{{
    margin:0;
    font-size:.88rem;
    color:var(--sub);
    line-height:1.52;
    flex:1;
  }}
  .platform-count{{
    font-size:.78rem;
    font-weight:700;
    color:var(--mut);
  }}
  .platform-actions{{
    display:flex;
    flex-wrap:wrap;
    gap:7px;
    margin-top:auto;
    padding-top:4px;
  }}
  .platform-actions .btn{{
    min-height:36px;
    padding:6px 11px;
    font-size:.81rem;
  }}
  .btn.yt-btn{{background:#cc1d1d;color:#ffffff;border-color:#cc1d1d}}
  .btn.yt-btn:hover{{background:#a81616;border-color:#a81616;color:#ffffff}}
  .btn.ig-btn{{background:#be185d;color:#ffffff;border-color:#be185d}}
  .btn.ig-btn:hover{{background:#9d174d;border-color:#9d174d;color:#ffffff}}
  .btn.tt-btn{{background:#0e7490;color:#ffffff;border-color:#0e7490}}
  .btn.tt-btn:hover{{background:#155e75;border-color:#155e75;color:#ffffff}}

  .catalog-heading{{
    margin:6px 0 14px;
    font-size:1.25rem;
    color:var(--ink);
    border-bottom:1px solid var(--line-strong);
    padding-bottom:8px;
    scroll-margin-top:80px;
  }}
  .catalog-heading .dot{{color:var(--blue)}}

  .top-search-bar{{
    margin:0 0 16px;
    padding:14px 16px;
    border-radius:var(--radius);
    border:1px solid var(--line);
    background:var(--surface);
    box-shadow:var(--card-shadow-rest);
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:10px 14px;
  }}
  .search-input-wrap{{
    position:relative;
    flex:1 1 280px;
    display:flex;
    align-items:center;
  }}
  .search-icon{{
    position:absolute;
    left:14px;
    color:var(--mut);
    pointer-events:none;
    display:inline-flex;
    align-items:center;
  }}
  #video-search{{
    width:100%;
    min-height:44px;
    padding:10px 42px 10px 42px;
    border-radius:999px;
    border:1px solid var(--line);
    background:var(--bg);
    color:var(--ink);
    font:inherit;
    font-size:.95rem;
    outline:none;
    transition:border-color .16s ease, box-shadow .16s ease;
  }}
  #video-search::placeholder{{color:var(--mut)}}
  #video-search:focus{{
    border-color:var(--blue);
    box-shadow:0 0 0 3px rgba(59,130,246,.22);
  }}
  #video-search::-webkit-search-cancel-button{{-webkit-appearance:none;appearance:none}}
  .search-clear-btn{{
    position:absolute;
    right:10px;
    width:28px;
    height:28px;
    border-radius:50%;
    border:1px solid var(--line);
    background:var(--surface-2);
    color:var(--ink);
    font-size:.9rem;
    line-height:1;
    cursor:pointer;
    display:inline-flex;
    align-items:center;
    justify-content:center;
  }}
  .search-clear-btn[hidden]{{display:none}}
  .search-clear-btn:hover{{border-color:var(--blue);color:var(--blue)}}
  .search-count{{
    font-size:.86rem;
    font-weight:600;
    color:var(--sub);
    white-space:nowrap;
  }}

  .active-platform-banner{{
    margin:0 0 18px;
    padding:11px 16px;
    border-radius:12px;
    border:1px solid var(--line);
    background:var(--surface);
    display:flex;
    align-items:center;
    justify-content:space-between;
    flex-wrap:wrap;
    gap:10px;
    font-size:.88rem;
    color:var(--sub);
  }}
  .active-platform-banner[hidden]{{display:none}}
  .active-platform-banner b{{color:var(--ink)}}
  .active-platform-banner a{{font-weight:700;text-decoration:none;white-space:nowrap}}
  .active-platform-banner a:hover{{text-decoration:underline}}

  .video-thumb-link{{
    position:relative;
    display:block;
    aspect-ratio:16 / 9;
    overflow:hidden;
    background:#0b0e14;
    border-bottom:1px solid var(--line);
  }}
  .video-card img.thumb{{
    width:100%;
    height:100%;
    object-fit:cover;
    object-position:center;
    display:block;
    border-bottom:none;
    transition:transform .28s ease;
  }}
  .video-card:hover img.thumb{{transform:scale(1.03)}}
  .play-badge{{
    position:absolute;
    right:12px;
    bottom:12px;
    width:38px;
    height:38px;
    border-radius:999px;
    background:rgba(15,17,21,.82);
    border:1px solid rgba(255,255,255,.22);
    color:#ffffff;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    box-shadow:0 6px 18px rgba(0,0,0,.42);
    transition:background-color .18s ease, transform .18s ease, border-color .18s ease;
  }}
  .video-card:hover .play-badge{{
    background:#cc1d1d;
    border-color:#ef4444;
    transform:scale(1.06);
  }}

  .platform-badges{{
    display:flex;
    flex-wrap:wrap;
    gap:5px;
    align-items:center;
  }}
  .post .badge.video-format{{
    font-weight:800;
    letter-spacing:.03em;
    text-transform:uppercase;
    font-size:.68rem;
    padding:2px 8px;
  }}
  .post .badge.video-format.is-short{{
    background:rgba(239,68,68,.15);
    color:#fca5a5;
    border-color:rgba(239,68,68,.35);
  }}
  .post .badge.video-format.is-video{{
    background:rgba(59,130,246,.15);
    color:#93c5fd;
    border-color:rgba(59,130,246,.35);
  }}
  .post .badge.video-format.is-reels{{
    background:rgba(236,72,153,.15);
    color:#f9a8d4;
    border-color:rgba(236,72,153,.35);
  }}
  .post .badge.video-format.is-tiktok{{
    background:rgba(34,211,238,.14);
    color:#67e8f9;
    border-color:rgba(34,211,238,.34);
  }}
  [data-theme="light"] .post .badge.video-format.is-short{{
    background:#fef2f2;
    color:#b91c1c;
    border-color:#fecaca;
  }}
  [data-theme="light"] .post .badge.video-format.is-video{{
    background:#eff6ff;
    color:#1d4ed8;
    border-color:#bfdbfe;
  }}
  [data-theme="light"] .post .badge.video-format.is-reels{{
    background:#fdf2f8;
    color:#be185d;
    border-color:#fbcfe8;
  }}
  [data-theme="light"] .post .badge.video-format.is-tiktok{{
    background:#ecfeff;
    color:#0e7490;
    border-color:#a5f3fc;
  }}
  .video-date{{
    font-size:.78rem;
    font-weight:600;
    color:var(--mut);
    white-space:nowrap;
  }}

  /* Rodapé de ações elegante e alinhado nos cartões de vídeo */
  .video-card-footer{{
    margin-top:16px;
    padding-top:14px;
    border-top:1px solid var(--line);
    display:flex;
    flex-direction:column;
    gap:8px;
  }}
  .video-card-primary{{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:6px;
    width:100%;
    min-height:38px;
    padding:8px 14px;
    border-radius:10px;
    background:var(--blue);
    color:#ffffff !important;
    font-size:.87rem;
    font-weight:700;
    text-decoration:none !important;
    border:1px solid transparent;
    transition:background-color .16s ease, transform .14s ease, box-shadow .16s ease;
  }}
  .video-card-primary:hover{{
    background:var(--blue-hover);
    color:#ffffff !important;
    box-shadow:0 6px 16px rgba(37,104,239,.28);
  }}
  .video-plat-row{{
    display:flex;
    flex-wrap:wrap;
    gap:6px;
  }}
  .video-plat-pill{{
    flex:1 1 0;
    min-width:74px;
    height:32px;
    padding:0 10px;
    border-radius:8px;
    border:1px solid var(--line);
    background:var(--surface-2);
    color:var(--sub) !important;
    font-size:.78rem;
    font-weight:700;
    line-height:1;
    text-decoration:none !important;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:5px;
    white-space:nowrap;
    transition:background-color .16s ease, border-color .16s ease, color .16s ease;
  }}
  .video-plat-pill svg{{flex-shrink:0;opacity:.88}}
  .video-plat-pill.is-yt:hover{{
    border-color:rgba(239,68,68,.48);
    background:rgba(239,68,68,.12);
    color:#fca5a5 !important;
  }}
  .video-plat-pill.is-ig:hover{{
    border-color:rgba(236,72,153,.48);
    background:rgba(236,72,153,.12);
    color:#f9a8d4 !important;
  }}
  .video-plat-pill.is-tt:hover{{
    border-color:rgba(34,211,238,.48);
    background:rgba(34,211,238,.12);
    color:#67e8f9 !important;
  }}
  [data-theme="light"] .video-plat-pill{{
    background:var(--surface-2);
    color:var(--ink) !important;
    border-color:var(--line);
  }}
  [data-theme="light"] .video-plat-pill.is-yt:hover{{
    border-color:#fca5a5;
    background:#fef2f2;
    color:#b91c1c !important;
  }}
  [data-theme="light"] .video-plat-pill.is-ig:hover{{
    border-color:#f9a8d4;
    background:#fdf2f8;
    color:#be185d !important;
  }}
  [data-theme="light"] .video-plat-pill.is-tt:hover{{
    border-color:#67e8f9;
    background:#ecfeff;
    color:#0e7490 !important;
  }}

  .search-empty{{
    margin:18px 0 8px;
    padding:28px 20px;
    border-radius:var(--radius);
    border:1px dashed var(--line-strong);
    background:var(--surface);
    text-align:center;
    color:var(--sub);
  }}
  .search-empty[hidden]{{display:none}}
  .search-empty strong{{display:block;color:var(--ink);font-size:1.05rem;margin-bottom:6px}}
  .search-empty p{{margin:0 0 14px;font-size:.92rem}}

  @media (max-width:960px){{
    .platforms-grid{{grid-template-columns:1fr}}
  }}
  @media (max-width:960px) and (min-width:621px){{
    #videos-grid.cards.three{{grid-template-columns:repeat(2, minmax(0, 1fr))}}
  }}
  @media (max-width:620px){{
    #videos-grid.cards.three{{grid-template-columns:1fr}}
  }}
  @media (prefers-reduced-motion:reduce){{
    .platform-card, .video-card img.thumb, .play-badge{{transition:none}}
    .platform-card:hover, .video-card:hover img.thumb, .video-card:hover .play-badge{{transform:none}}
  }}
</style>
</head>
<body>

<div id="site-navbar"></div>

<main class="wrap">
  <div class="crumbs"><a href="../">Início</a><span>/</span><span>Vídeos</span></div>

  <div class="page-hero">
    <span class="cat-chip hub-chip">YouTube · Instagram Reels · TikTok</span>
    <h1>Vídeos, Shorts, Reels e TikTok</h1>
    <p class="lead">Todos os meus canais de vídeo reunidos em um só lugar — <strong>YouTube ({html.escape(CHANNEL_HANDLE)})</strong>, <strong>Instagram Reels ({html.escape(INSTAGRAM_HANDLE)})</strong> e <strong>TikTok ({html.escape(TIKTOK_HANDLE)})</strong>. Filtre por plataforma ou formato e abra a página dedicada de cada vídeo com player incorporado e comentários.</p>
    <div class="hero-stats" aria-label="Resumo do catálogo unificado de vídeos">
      <span class="hero-stat"><b>{total}</b> publicações</span>
      <span class="hero-stat"><b>{regular_count}</b> Vídeos</span>
      <span class="hero-stat"><b>{shorts_count}</b> Shorts</span>
      <span class="hero-stat"><b>{reels_count}</b> Reels</span>
      <span class="hero-stat"><b>{tiktok_count}</b> TikTok</span>
    </div>
  </div>

  <section class="platforms-section" aria-label="Perfis oficiais nas plataformas de vídeo">
    <div class="platforms-grid">
      <div class="platform-card is-yt" data-platform-card="youtube">
        <div class="platform-head">
          <span class="platform-icon is-yt" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
          </span>
          <div class="platform-meta">
            <h2>YouTube</h2>
            <span class="platform-handle">{html.escape(CHANNEL_HANDLE)}</span>
          </div>
        </div>
        <p>Vídeos longos (16:9) e Shorts verticais com bastidores, tecnologia, hardware, projetos e rotina.</p>
        <span class="platform-count">{regular_count} Vídeos · {shorts_count} Shorts no catálogo</span>
        <div class="platform-actions">
          <button type="button" class="btn ghost small" data-quick-filter="videos">Filtrar Vídeos</button>
          <button type="button" class="btn ghost small" data-quick-filter="shorts">Filtrar Shorts</button>
          <a class="btn yt-btn small" href="{CHANNEL_URL}" target="_blank" rel="noopener">Abrir YouTube ↗</a>
        </div>
      </div>

      <div class="platform-card is-ig" data-platform-card="reels">
        <div class="platform-head">
          <span class="platform-icon is-ig" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
          </span>
          <div class="platform-meta">
            <h2>Instagram Reels</h2>
            <span class="platform-handle">{html.escape(INSTAGRAM_HANDLE)}</span>
          </div>
        </div>
        <p>Reels verticais com rotina, projetos faça-você-mesmo, pet e cortes rápidos publicados no Instagram.</p>
        <span class="platform-count">{reels_count} Reels disponíveis no catálogo</span>
        <div class="platform-actions">
          <button type="button" class="btn ghost small" data-quick-filter="reels">Filtrar Reels</button>
          <a class="btn ig-btn small" href="{INSTAGRAM_URL}" target="_blank" rel="noopener">Abrir Instagram ↗</a>
        </div>
      </div>

      <div class="platform-card is-tt" data-platform-card="tiktok">
        <div class="platform-head">
          <span class="platform-icon is-tt" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.76a8.26 8.26 0 0 0 4.76 1.5V6.82a4.84 4.84 0 0 1-1-.13z"/></svg>
          </span>
          <div class="platform-meta">
            <h2>TikTok</h2>
            <span class="platform-handle">{html.escape(TIKTOK_HANDLE)}</span>
          </div>
        </div>
        <p>Achadinhos, reviews rápidos, gadgets, hardware e testes reais de casa publicados no TikTok.</p>
        <span class="platform-count">{tiktok_count} vídeos disponíveis no catálogo</span>
        <div class="platform-actions">
          <button type="button" class="btn ghost small" data-quick-filter="tiktok">Filtrar TikTok</button>
          <a class="btn tt-btn small" href="{TIKTOK_URL}" target="_blank" rel="noopener">Abrir TikTok ↗</a>
        </div>
      </div>
    </div>
  </section>

  <h2 id="catalogo-videos" class="catalog-heading">Catálogo unificado<span class="dot">.</span></h2>

  <div class="top-search-bar" role="search" aria-label="Buscar vídeos">
    <div class="search-input-wrap">
      <span class="search-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </span>
      <input id="video-search" type="search" placeholder="Buscar vídeo por título, plataforma, assunto ou hashtag..." aria-label="Buscar vídeo por título, plataforma, assunto ou hashtag" autocomplete="off">
      <button id="video-search-clear" class="search-clear-btn" type="button" aria-label="Limpar busca" hidden>×</button>
    </div>
    <span id="video-search-count" class="search-count" aria-live="polite">Mostrando {total} de {total} {count_word}</span>
  </div>

  <div class="filters" role="group" aria-label="Filtrar publicações por plataforma ou formato">
    <button type="button" class="filter-btn active" data-filter="all" aria-pressed="true">Todos</button>
    <button type="button" class="filter-btn" data-filter="videos" aria-pressed="false">Vídeos</button>
    <button type="button" class="filter-btn" data-filter="shorts" aria-pressed="false">Shorts</button>
    <button type="button" class="filter-btn" data-filter="reels" aria-pressed="false">Reels</button>
    <button type="button" class="filter-btn" data-filter="tiktok" aria-pressed="false">TikTok</button>
  </div>

  <div id="active-platform-banner" class="active-platform-banner" hidden>
    <span id="active-platform-text"></span>
    <a id="active-platform-link" href="{CHANNEL_URL}" target="_blank" rel="noopener">Abrir perfil oficial ↗</a>
  </div>

  <div id="videos-grid" class="cards three">
{cards_joined}
  </div>

  <div id="video-empty" class="search-empty" hidden>
    <strong>Nenhum vídeo encontrado</strong>
    <p>Tente outro termo de busca ou volte para o filtro "Todos".</p>
    <button id="video-empty-reset" class="btn blue small" type="button">Limpar busca e filtros</button>
  </div>
</main>

<footer id="loja-footer" aria-label="Rodapé do site"></footer>

<script>
  (function () {{
    var input = document.getElementById("video-search");
    var clearBtn = document.getElementById("video-search-clear");
    var resetBtn = document.getElementById("video-empty-reset");
    var countEl = document.getElementById("video-search-count");
    var emptyEl = document.getElementById("video-empty");
    var bannerEl = document.getElementById("active-platform-banner");
    var bannerTextEl = document.getElementById("active-platform-text");
    var bannerLinkEl = document.getElementById("active-platform-link");
    var catalogEl = document.getElementById("catalogo-videos");
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
    var quickBtns = Array.prototype.slice.call(document.querySelectorAll("[data-quick-filter]"));
    var platformCards = Array.prototype.slice.call(document.querySelectorAll("[data-platform-card]"));
    var cards = Array.prototype.slice.call(document.querySelectorAll("#videos-grid .video-card"));
    if (!input || !cards.length) return;

    var PLATFORM_INFO = {{
      videos: {{
        card: "youtube",
        text: "Filtrando <b>Vídeos do YouTube</b> publicados em {html.escape(CHANNEL_HANDLE)}.",
        href: "{CHANNEL_URL}",
        cta: "Abrir YouTube {html.escape(CHANNEL_HANDLE)} ↗"
      }},
      shorts: {{
        card: "youtube",
        text: "Filtrando <b>YouTube Shorts</b> publicados em {html.escape(CHANNEL_HANDLE)}.",
        href: "{CHANNEL_URL}/shorts",
        cta: "Ver Shorts no YouTube ↗"
      }},
      reels: {{
        card: "reels",
        text: "Filtrando <b>Instagram Reels</b> disponíveis em {html.escape(INSTAGRAM_HANDLE)}.",
        href: "{INSTAGRAM_URL}",
        cta: "Abrir Instagram {html.escape(INSTAGRAM_HANDLE)} ↗"
      }},
      tiktok: {{
        card: "tiktok",
        text: "Filtrando vídeos curtos do <b>TikTok</b> em {html.escape(TIKTOK_HANDLE)}.",
        href: "{TIKTOK_URL}",
        cta: "Abrir TikTok {html.escape(TIKTOK_HANDLE)} ↗"
      }}
    }};

    var activeFilter = "all";

    function norm(text) {{
      return String(text || "")
        .normalize("NFD")
        .replace(/[\\u0300-\\u036f]/g, "")
        .toLowerCase()
        .trim();
    }}

    var indexed = cards.map(function (card) {{
      var plats = (card.getAttribute("data-platforms") || card.getAttribute("data-format") || "videos")
        .split(/\\s+/)
        .filter(Boolean);
      return {{
        el: card,
        platforms: plats,
        haystack: norm((card.textContent || "") + " " + (card.getAttribute("data-keywords") || ""))
      }};
    }});

    function syncPlatformUI() {{
      var info = PLATFORM_INFO[activeFilter] || null;
      if (bannerEl && bannerTextEl && bannerLinkEl) {{
        if (info) {{
          bannerTextEl.innerHTML = info.text;
          bannerLinkEl.href = info.href;
          bannerLinkEl.textContent = info.cta;
          bannerEl.hidden = false;
        }} else {{
          bannerEl.hidden = true;
        }}
      }}
      platformCards.forEach(function (pc) {{
        var key = pc.getAttribute("data-platform-card");
        pc.classList.toggle("is-selected", Boolean(info && info.card === key));
      }});
    }}

    function applyFilter() {{
      var raw = input.value || "";
      var query = norm(raw);
      var tokens = query ? query.split(/\\s+/).filter(Boolean) : [];
      var visible = 0;

      indexed.forEach(function (item) {{
        var matchPlatform = activeFilter === "all" || item.platforms.indexOf(activeFilter) !== -1;
        var matchQuery = tokens.every(function (t) {{
          return item.haystack.indexOf(t) !== -1;
        }});
        var show = matchPlatform && matchQuery;
        item.el.classList.toggle("hidden", !show);
        if (show) visible += 1;
      }});

      var total = indexed.length;
      if (countEl) {{
        if (visible === 0) {{
          countEl.textContent = "Nenhum vídeo encontrado (0 de " + total + ")";
        }} else {{
          countEl.textContent = "Mostrando " + visible + " de " + total + (total === 1 ? " vídeo" : " vídeos");
        }}
      }}
      if (clearBtn) clearBtn.hidden = raw.length === 0;
      if (emptyEl) emptyEl.hidden = visible > 0;
      syncPlatformUI();
    }}

    function setFilter(next, shouldScroll) {{
      activeFilter = next || "all";
      filterBtns.forEach(function (btn) {{
        var isActive = (btn.getAttribute("data-filter") || "all") === activeFilter;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      }});
      applyFilter();
      if (shouldScroll && catalogEl && typeof catalogEl.scrollIntoView === "function") {{
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        catalogEl.scrollIntoView({{ behavior: reduced ? "auto" : "smooth", block: "start" }});
      }}
    }}

    function clearSearchOnly() {{
      input.value = "";
      applyFilter();
      input.focus();
    }}

    function resetAll() {{
      input.value = "";
      setFilter("all", false);
      input.focus();
    }}

    filterBtns.forEach(function (btn) {{
      btn.addEventListener("click", function () {{
        setFilter(btn.getAttribute("data-filter") || "all", false);
      }});
    }});

    quickBtns.forEach(function (btn) {{
      btn.addEventListener("click", function () {{
        setFilter(btn.getAttribute("data-quick-filter") || "all", true);
      }});
    }});

    try {{
      var params = new URLSearchParams(location.search);
      var qParam = params.get("q");
      if (qParam) input.value = qParam;
      var fParam = (params.get("tipo") || params.get("plataforma") || "").toLowerCase();
      if (fParam === "videos" || fParam === "shorts" || fParam === "reels" || fParam === "tiktok") {{
        activeFilter = fParam;
        filterBtns.forEach(function (btn) {{
          var isActive = (btn.getAttribute("data-filter") || "all") === activeFilter;
          btn.classList.toggle("active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
        }});
      }}
    }} catch (e) {{}}

    input.addEventListener("input", applyFilter);
    input.addEventListener("search", applyFilter);
    input.addEventListener("keydown", function (e) {{
      if (e.key === "Escape" && input.value) {{
        e.preventDefault();
        clearSearchOnly();
      }}
    }});
    if (clearBtn) clearBtn.addEventListener("click", clearSearchOnly);
    if (resetBtn) resetBtn.addEventListener("click", resetAll);

    applyFilter();
  }})();
</script>
<script src="../assets/js/nav.js" defer></script>
</body>
</html>
"""


def render_video_detail(
    video: dict[str, Any],
    all_videos: list[dict[str, Any]],
    channel: dict[str, str],
) -> str:
    """Gera /videos/<slug>/index.html no padrão WinTools (projetos/*/index.html)."""
    is_short = bool(video["isShort"])
    platforms = video["plataformas"]
    p_links = video.get("platformLinks") or {}
    reels_href = html.escape(p_links.get("reels") or INSTAGRAM_URL, quote=True)
    tiktok_href = html.escape(p_links.get("tiktok") or TIKTOK_URL, quote=True)

    fmt_label = "Short" if is_short else "Vídeo"
    fmt_detail = "Short (Vertical 9:16)" if is_short else "Vídeo (Widescreen 16:9)"
    platforms_summary = format_platforms_summary(platforms)
    chip_label = f"YouTube Shorts · {channel['handle']}" if is_short else f"YouTube · {channel['handle']}"
    chip_cls = "video-chip-short" if is_short else "video-chip-regular"
    esc_title = html.escape(video["title"])
    esc_title_attr = html.escape(video["title"], quote=True)
    esc_snippet = html.escape(video["snippet"], quote=True)
    esc_link = html.escape(video["link"], quote=True)
    esc_thumb = html.escape(video["thumbnail"], quote=True)
    esc_embed = html.escape(f"{video['embedUrl']}?rel=0", quote=True)
    esc_page_url = html.escape(video["pageUrl"], quote=True)
    esc_date_iso = html.escape(video["publishedDate"], quote=True)
    esc_date_br = html.escape(video["publishedFormatted"])
    esc_vid = html.escape(video["videoId"])

    parsed = parse_description(video.get("description", ""))
    paragraphs = parsed["paragraphs"]
    chapters = parsed["chapters"]
    hashtags = parsed["hashtags"]

    if paragraphs:
        desc_parts = [f"        <p>{linkify_html(p)}</p>" for p in paragraphs]
        desc_body_html = "\n".join(desc_parts)
    else:
        desc_body_html = (
            '        <div class="callout">'
            f"<b>Sem descrição adicional no YouTube:</b> este {fmt_label.lower()} foi publicado no canal "
            f"<b>{html.escape(channel['handle'])}</b>. Assista diretamente no player acima ou abra a publicação original no YouTube."
            "</div>"
        )

    desc_tags_html = ""
    if hashtags:
        tag_spans = "".join(f'<span class="chip">#{html.escape(t)}</span>' for t in hashtags)
        desc_tags_html = f'\n        <div class="chips video-desc-tags" aria-label="Hashtags do vídeo">{tag_spans}</div>'

    chapters_toc_html = ""
    chapters_section_html = ""
    if chapters:
        chapters_toc_html = '\n        <a href="#capitulos">Capítulos</a>'
        ch_rows: list[str] = []
        for ch in chapters:
            t_url = html.escape(
                f"https://www.youtube.com/watch?v={video['videoId']}&t={ch['seconds']}s",
                quote=True,
            )
            ch_rows.append(
                f'          <li><a class="chapter-link" href="{t_url}" target="_blank" rel="noopener">'
                f'<span class="chapter-time">{html.escape(ch["time"])}</span>'
                f'<span class="chapter-label">{html.escape(ch["label"])}</span>'
                f'<span class="chapter-go" aria-hidden="true">↗</span></a></li>'
            )
        chapters_section_html = f"""
      <section id="capitulos">
        <h2>Capítulos do vídeo<span class="dot">.</span></h2>
        <p>Clique em qualquer marcação abaixo para abrir o vídeo diretamente naquele trecho no YouTube:</p>
        <ol class="chapters-list">
{chr(10).join(ch_rows)}
        </ol>
      </section>"""

    if is_short:
        player_inner = f"""          <div class="short-backdrop">
            <div class="player-frame ratio-short">
              <iframe
                src="{esc_embed}"
                title="{esc_title_attr}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerpolicy="strict-origin-when-cross-origin"
                allowfullscreen></iframe>
            </div>
          </div>"""
        stage_cls = "is-short"
    else:
        player_inner = f"""          <div class="player-frame ratio-video">
            <iframe
              src="{esc_embed}"
              title="{esc_title_attr}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerpolicy="strict-origin-when-cross-origin"
              allowfullscreen></iframe>
          </div>"""
        stage_cls = "is-video"

    # Botões principais do topo (mantém uma linha limpa; '← Todos os vídeos' já aparece em .back-row e na sidebar)
    hero_btns = [
        f'        <a class="btn yt-btn" href="{esc_link}" target="_blank" rel="noopener">Assistir no YouTube →</a>',
        f'        <a class="btn ghost" href="{SUBSCRIBE_URL}" target="_blank" rel="noopener">Inscrever-se no canal</a>',
    ]
    if "reels" in platforms:
        hero_btns.append(f'        <a class="btn ghost" href="{reels_href}" target="_blank" rel="noopener">Instagram Reels</a>')
    if "tiktok" in platforms:
        hero_btns.append(f'        <a class="btn ghost" href="{tiktok_href}" target="_blank" rel="noopener">TikTok</a>')
    if "reels" not in platforms and "tiktok" not in platforms:
        hero_btns.append('        <a class="btn ghost" href="../">← Todos os vídeos</a>')
    hero_actions_html = "\n".join(hero_btns)

    # Chips da sidebar
    sidebar_chips: list[str] = [fmt_label, "YouTube"]
    if "reels" in platforms:
        sidebar_chips.append("Instagram Reels")
    if "tiktok" in platforms:
        sidebar_chips.append("TikTok")
    for tag in hashtags[:5]:
        label = f"#{tag}"
        if label not in sidebar_chips:
            sidebar_chips.append(label)
    sidebar_chips_html = "\n          ".join(f'<span class="chip">{html.escape(c)}</span>' for c in sidebar_chips)

    # Outros vídeos do canal
    others = [v for v in all_videos if v["videoId"] != video["videoId"]][:5]
    related_rows: list[str] = []
    for ov in others:
        ov_slug = html.escape(ov["slug"], quote=True)
        ov_title = html.escape(ov["title"])
        ov_meta = f"{format_platforms_summary(ov['plataformas'])} · {html.escape(ov['publishedFormatted'])}"
        related_rows.append(
            f'        <a class="related-link" href="../{ov_slug}/"><b>{ov_title}</b><span>{ov_meta}</span></a>'
        )
    related_rows.append(
        '        <a class="related-link" href="../"><b>Ver todos os vídeos →</b><span>Catálogo unificado dos 3 canais</span></a>'
    )
    related_html = "\n".join(related_rows)

    video_ld = {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        "name": video["title"],
        "description": video["snippet"],
        "thumbnailUrl": [video["thumbnail"]],
        "uploadDate": video["published"] or f"{video['publishedDate']}T00:00:00+00:00",
        "embedUrl": video["embedUrl"],
        "contentUrl": video["link"],
        "url": video["pageUrl"],
        "author": {
            "@type": "Person",
            "name": channel["name"],
            "url": channel["url"],
            "sameAs": [CHANNEL_URL, INSTAGRAM_URL, TIKTOK_URL],
        },
        "publisher": {
            "@type": "Person",
            "name": "Tyago Alves",
            "url": f"{SITE_ORIGIN}/",
        },
    }

    return f"""<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc_title} — Vídeos · Tyago Alves</title>
<meta name="description" content="{esc_snippet}">
<link rel="canonical" href="{esc_page_url}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎬</text></svg>">
{early_theme_script()}
<link rel="stylesheet" href="../../assets/css/theme.css">
<link rel="stylesheet" href="../../assets/css/chrome.css" data-ta-chrome="1">
<meta property="og:type" content="video.other">
<meta property="og:title" content="{esc_title_attr} — Tyago Alves">
<meta property="og:description" content="{esc_snippet}">
<meta property="og:image" content="{esc_thumb}">
<meta property="og:url" content="{esc_page_url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc_title_attr} — Tyago Alves">
<meta name="twitter:description" content="{esc_snippet}">
<meta name="twitter:image" content="{esc_thumb}">
<script type="application/ld+json">
{json_for_script(video_ld)}
</script>
<style>
  .video-chip-short{{background:#cc1d1d;color:#ffffff}}
  .video-chip-regular{{background:var(--blue);color:#ffffff}}
  .btn.yt-btn{{background:#cc1d1d;color:#ffffff;border-color:#cc1d1d}}
  .btn.yt-btn:hover{{background:#a81616;border-color:#a81616;color:#ffffff}}

  .video-player-section{{padding-top:14px !important}}
  .video-stage{{
    border:1px solid var(--line);
    border-radius:var(--radius);
    overflow:hidden;
    background:var(--surface);
    box-shadow:var(--card-shadow-rest);
  }}
  .short-backdrop{{
    padding:22px 16px;
    display:flex;
    justify-content:center;
    align-items:center;
    background:
      radial-gradient(circle at 50% 22%, rgba(204,29,29,.20), transparent 64%),
      linear-gradient(180deg, #0d1017 0%, #090b10 100%);
  }}
  .player-frame{{
    position:relative;
    width:100%;
    background:#000000;
    overflow:hidden;
  }}
  .player-frame.ratio-video{{aspect-ratio:16 / 9}}
  .player-frame.ratio-short{{
    max-width:340px;
    aspect-ratio:9 / 16;
    border-radius:12px;
    border:1px solid rgba(255,255,255,.14);
    box-shadow:0 18px 42px rgba(0,0,0,.55);
  }}
  .player-frame iframe{{
    position:absolute;
    inset:0;
    width:100%;
    height:100%;
    border:0;
    display:block;
  }}
  .player-fallback{{
    display:flex;
    align-items:center;
    justify-content:space-between;
    flex-wrap:wrap;
    gap:12px;
    padding:12px 16px;
    border-top:1px solid var(--line);
    background:var(--surface-2);
    font-size:.86rem;
    color:var(--sub);
  }}
  .player-fallback-info{{
    display:flex;
    align-items:center;
    gap:12px;
    min-width:0;
  }}
  .player-fallback-thumb{{
    width:64px;
    height:36px;
    border-radius:6px;
    object-fit:cover;
    border:1px solid var(--line);
    flex-shrink:0;
    display:block;
  }}
  .player-fallback a{{
    font-weight:700;
    text-decoration:none;
    white-space:nowrap;
  }}
  .player-fallback a:hover{{text-decoration:underline}}

  .video-desc-tags{{margin-top:14px}}
  .chapters-list{{
    list-style:none;
    padding:0 !important;
    margin:12px 0 6px !important;
    display:grid;
    gap:8px;
    max-width:68ch;
  }}
  .chapters-list li{{margin:0 !important}}
  .chapter-link{{
    display:flex;
    align-items:center;
    gap:12px;
    padding:10px 14px;
    border-radius:10px;
    border:1px solid var(--line);
    background:var(--surface);
    color:var(--ink);
    text-decoration:none;
    transition:border-color .16s ease, transform .16s ease;
  }}
  .chapter-link:hover{{
    border-color:var(--blue);
    transform:translateX(2px);
  }}
  .chapter-time{{
    font-family:ui-monospace,SFMono-Regular,Consolas,monospace;
    font-size:.82rem;
    font-weight:700;
    padding:3px 8px;
    border-radius:6px;
    background:var(--chip-bg);
    color:var(--blue);
    border:1px solid var(--line);
    flex-shrink:0;
  }}
  .chapter-label{{flex:1;min-width:0;font-size:.92rem;font-weight:600}}
  .chapter-go{{color:var(--mut);font-size:.85rem;flex-shrink:0}}

  @media (max-width:600px){{
    .short-backdrop{{padding:14px 12px}}
    .player-frame.ratio-short{{max-width:300px}}
    .player-fallback{{flex-direction:column;align-items:flex-start}}
  }}
</style>
</head>
<body>

<div id="site-navbar"></div>

<main class="wrap">
  <div class="crumbs"><a href="../../">Início</a><span>/</span><a href="../">Vídeos</a><span>/</span><span>{esc_title}</span></div>

  <div class="project-grid">
    <article class="article-body">
      <div class="back-row"><a class="back-link" href="../">← Todos os vídeos</a></div>
      <span class="cat-chip {chip_cls}">{html.escape(chip_label)}</span>
      <h1>{esc_title}</h1>

      <div class="meta">
        <span>Por <span class="author">{html.escape(channel['name'])}</span></span><span class="sep">•</span>
        <time datetime="{esc_date_iso}">{esc_date_br}</time><span class="sep">•</span>
        <span>{html.escape(fmt_detail)}</span><span class="sep">•</span>
        <span>{html.escape(platforms_summary)}</span>
      </div>

      <div class="hero-actions">
{hero_actions_html}
      </div>

      <div class="toc-pills" aria-label="Atalhos da página">
        <a href="#player">Assistir</a>
        <a href="#descricao">Descrição</a>{chapters_toc_html}
        <a href="#comentarios">Comentários</a>
      </div>

      <section id="player" class="video-player-section" aria-label="Player do vídeo">
        <div class="video-stage {stage_cls}">
{player_inner}
          <div class="player-fallback">
            <div class="player-fallback-info">
              <img class="player-fallback-thumb" src="{esc_thumb}" alt="Miniatura de {esc_title_attr}" width="160" height="90" loading="lazy" decoding="async">
              <span>Player incorporado via YouTube (modo sem cookies). Não carregou no seu navegador?</span>
            </div>
            <a href="{esc_link}" target="_blank" rel="noopener">Assistir no YouTube ↗</a>
          </div>
        </div>
      </section>

      <section id="descricao">
        <h2>Descrição do vídeo<span class="dot">.</span></h2>
{desc_body_html}{desc_tags_html}
      </section>{chapters_section_html}

      <section id="comentarios" aria-labelledby="comentarios-titulo">
        <h2 id="comentarios-titulo">Comentários<span class="dot">.</span></h2>
        <p class="comments-sub">Espaço aberto para dúvidas, sugestões e conversa sobre este vídeo. Os comentários são autenticados com segurança via GitHub Issues — você também pode acompanhar ou abrir um tópico direto em <a href="https://github.com/TyagoAlves/tyagoalves.github.io/issues" target="_blank" rel="noopener">GitHub Issues</a>.</p>
        <div class="comments-box" id="video-comments-box"></div>
      </section>
    </article>

    <aside class="sidebar">
      <div class="side-card">
        <h3>Ficha do vídeo</h3>
        <ul class="spec-list">
          <li><span>Canal</span><b>{html.escape(channel['handle'])}</b></li>
          <li><span>Formato</span><b>{html.escape(fmt_detail)}</b></li>
          <li><span>Publicado em</span><b>{esc_date_br}</b></li>
          <li><span>Plataformas</span><b>{html.escape(platforms_summary)}</b></li>
          <li><span>ID no YouTube</span><b><code>{esc_vid}</code></b></li>
        </ul>
        <div class="chips">
          {sidebar_chips_html}
        </div>
        <div class="side-links">
          <a class="btn yt-btn small" href="{esc_link}" target="_blank" rel="noopener">Assistir no YouTube</a>
          <a class="btn ghost small" href="{SUBSCRIBE_URL}" target="_blank" rel="noopener">Inscrever-se no canal</a>
          <a class="btn ghost small" href="../">← Todos os vídeos</a>
        </div>
      </div>

      <div class="side-card">
        <h3>Canais oficiais</h3>
        <a class="related-link" href="{CHANNEL_URL}" target="_blank" rel="noopener"><b>YouTube · {html.escape(CHANNEL_HANDLE)}</b><span>Vídeos completos e Shorts ↗</span></a>
        <a class="related-link" href="{reels_href}" target="_blank" rel="noopener"><b>Instagram Reels · {html.escape(INSTAGRAM_HANDLE)}</b><span>Reels, rotina e bastidores ↗</span></a>
        <a class="related-link" href="{tiktok_href}" target="_blank" rel="noopener"><b>TikTok · {html.escape(TIKTOK_HANDLE)}</b><span>Achadinhos, reviews e tech ↗</span></a>
      </div>

      <div class="side-card">
        <h3>Outros vídeos do canal</h3>
{related_html}
      </div>
    </aside>
  </div>
</main>

<footer id="loja-footer" aria-label="Rodapé do site"></footer>

<script>
  (function () {{
    var box = document.getElementById("video-comments-box");
    if (!box || box.dataset.utterancesLoaded === "1") return;
    box.dataset.utterancesLoaded = "1";

    function currentTheme() {{
      var attr = document.documentElement.getAttribute("data-theme");
      if (attr === "light" || attr === "dark") return attr;
      return document.documentElement.classList.contains("light") ? "light" : "dark";
    }}

    function syncTheme() {{
      var frame = box.querySelector("iframe.utterances-frame");
      if (!frame || !frame.contentWindow) return;
      try {{
        frame.contentWindow.postMessage(
          {{ type: "set-theme", theme: currentTheme() === "light" ? "github-light" : "github-dark" }},
          "https://utteranc.es"
        );
      }} catch (_) {{}}
    }}

    var s = document.createElement("script");
    s.src = "https://utteranc.es/client.js";
    s.setAttribute("repo", "TyagoAlves/tyagoalves.github.io");
    s.setAttribute("issue-term", "pathname");
    s.setAttribute("label", "comentario");
    s.setAttribute("theme", currentTheme() === "light" ? "github-light" : "github-dark");
    s.setAttribute("crossorigin", "anonymous");
    s.async = true;
    box.appendChild(s);

    new MutationObserver(function () {{
      var frame = box.querySelector("iframe.utterances-frame");
      if (frame && frame.dataset.taThemeBound !== "1") {{
        frame.dataset.taThemeBound = "1";
        frame.addEventListener("load", syncTheme);
        syncTheme();
      }}
    }}).observe(box, {{ childList: true, subtree: true }});
  }})();
</script>
<script src="../../assets/js/theme.js"></script>
<script src="../../assets/js/nav.js" defer></script>
</body>
</html>
"""


def update_sitemap(videos: list[dict[str, Any]]) -> int:
    """Mescla /videos/ e /videos/<slug>/ em sitemap.xml sem remover URLs existentes."""
    sm_ns = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ns = {"sm": sm_ns}
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    existing_entries: list[dict[str, str]] = []
    if SITEMAP_PATH.exists():
        tree = ET.parse(SITEMAP_PATH)
        root = tree.getroot()
        for url_el in root.findall("sm:url", ns):
            loc = (url_el.findtext("sm:loc", default="", namespaces=ns) or "").strip()
            if not loc:
                continue
            entry: dict[str, str] = {"loc": loc}
            for tag in ("lastmod", "changefreq", "priority"):
                val = (url_el.findtext(f"sm:{tag}", default="", namespaces=ns) or "").strip()
                if val:
                    entry[tag] = val
            existing_entries.append(entry)

    hub_loc = f"{SITE_ORIGIN}/videos/"
    latest_video_date = videos[0]["publishedDate"] if videos else today
    video_urls: dict[str, dict[str, str]] = {
        hub_loc: {
            "loc": hub_loc,
            "lastmod": latest_video_date,
            "changefreq": "weekly",
            "priority": "0.8",
        }
    }
    for v in videos:
        loc = v["pageUrl"]
        video_urls[loc] = {
            "loc": loc,
            "lastmod": v["publishedDate"],
            "priority": "0.6",
        }

    final_entries: list[dict[str, str]] = []
    seen: set[str] = set()
    for entry in existing_entries:
        loc = entry["loc"]
        if loc in seen:
            continue
        if loc == hub_loc or loc.startswith(hub_loc):
            continue
        seen.add(loc)
        final_entries.append(entry)

    added_videos: list[dict[str, str]] = []
    for loc, entry in video_urls.items():
        if loc not in seen:
            seen.add(loc)
            added_videos.append(entry)

    def format_url_line(e: dict[str, str]) -> str:
        parts = [f"<loc>{html.escape(e['loc'])}</loc>"]
        if "lastmod" in e:
            parts.append(f"<lastmod>{html.escape(e['lastmod'])}</lastmod>")
        if "changefreq" in e:
            parts.append(f"<changefreq>{html.escape(e['changefreq'])}</changefreq>")
        if "priority" in e:
            parts.append(f"<priority>{html.escape(e['priority'])}</priority>")
        return "  <url>" + "".join(parts) + "</url>"

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]

    prev_group: str | None = None
    all_out = final_entries + added_videos
    for entry in all_out:
        loc = entry["loc"]
        if "/projetos/" in loc and not loc.endswith("/projetos/"):
            grp = "projetos"
        elif "/loja/" in loc and not loc.endswith("/loja/"):
            grp = "loja"
        elif "/videos/" in loc:
            grp = "videos"
        else:
            grp = "root"

        if prev_group is not None and grp != prev_group:
            lines.append("")
        lines.append(format_url_line(entry))
        prev_group = grp

    lines.append("</urlset>")
    SITEMAP_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(all_out)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Sincroniza vídeos e Shorts do YouTube (@TyagoASouza) e unifica Reels/TikTok."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=None,
        help="Lê o XML Atom de um arquivo local em vez de baixar da internet.",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Regenera os HTMLs e sitemap.xml a partir do videos/videos.json existente.",
    )
    parser.add_argument(
        "--fresh-slugs",
        action="store_true",
        help="Recalcula todos os slugs a partir dos títulos atuais.",
    )
    args = parser.parse_args()

    existing_by_id = load_existing_videos()
    channel_meta = {
        "id": CHANNEL_ID,
        "name": CHANNEL_NAME,
        "handle": CHANNEL_HANDLE,
        "url": CHANNEL_URL,
        "feedUrl": FEED_URL,
    }

    if args.offline:
        if not existing_by_id:
            print("Erro: --offline requer um videos/videos.json existente.", file=sys.stderr)
            return 1
        fresh_entries: list[dict[str, Any]] = []
    else:
        try:
            if args.input:
                xml_bytes = args.input.read_bytes()
            else:
                xml_bytes = fetch_feed_xml(FEED_URL)
        except (OSError, urllib.error.URLError) as exc:
            print(f"Erro ao obter feed do YouTube ({FEED_URL}): {exc}", file=sys.stderr)
            return 1
        channel_meta, fresh_entries = parse_feed_entries(xml_bytes)

    videos = assign_slugs_and_merge(fresh_entries, existing_by_id, fresh_slugs=args.fresh_slugs)
    if not videos:
        print("Nenhum vídeo encontrado no feed.", file=sys.stderr)
        return 1

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

    payload = {
        "channel": channel_meta,
        "profiles": DEFAULT_PROFILES,
        "syncedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total": len(videos),
        "videosCount": sum(1 for v in videos if "videos" in v["plataformas"]),
        "shortsCount": sum(1 for v in videos if "shorts" in v["plataformas"]),
        "reelsCount": sum(1 for v in videos if "reels" in v["plataformas"]),
        "tiktokCount": sum(1 for v in videos if "tiktok" in v["plataformas"]),
        "videos": videos,
    }
    VIDEOS_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    hub_html = render_videos_hub(videos, channel_meta)
    (VIDEOS_DIR / "index.html").write_text(hub_html, encoding="utf-8")

    for v in videos:
        page_dir = VIDEOS_DIR / v["slug"]
        page_dir.mkdir(parents=True, exist_ok=True)
        detail_html = render_video_detail(v, videos, channel_meta)
        (page_dir / "index.html").write_text(detail_html, encoding="utf-8")

    total_sitemap_urls = update_sitemap(videos)

    print(
        f"Sincronização concluída: {len(videos)} vídeos "
        f"({payload['videosCount']} Vídeos, {payload['shortsCount']} Shorts, "
        f"{payload['reelsCount']} Reels, {payload['tiktokCount']} TikTok)."
    )
    print(f"  - Dados:   {VIDEOS_JSON.relative_to(ROOT)}")
    print(f"  - Hub:     {(VIDEOS_DIR / 'index.html').relative_to(ROOT)}")
    for v in videos:
        plats = "/".join(v["plataformas"])
        print(f"  - Página:  videos/{v['slug']}/index.html ({plats} · {v['videoId']})")
    print(f"  - Sitemap: {SITEMAP_PATH.relative_to(ROOT)} ({total_sitemap_urls} URLs totais)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
