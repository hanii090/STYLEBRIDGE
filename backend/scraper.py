#!/usr/bin/env python3
"""
Zeba Fashion — Standalone Shopify Scraper
Runs independently (no FastAPI server needed).
Called by GitHub Actions daily cron or manually.

Usage:
  python backend/scraper.py

Required env vars:
  SUPABASE_URL
  SUPABASE_SERVICE_KEY
"""
import os
import re
import json
import asyncio
import hashlib
import random
from datetime import datetime, timezone
from typing import Optional, List

import httpx
from bs4 import BeautifulSoup
from supabase import create_client

# ── Supabase ──────────────────────────────────────────────────────────────────
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")

if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
    raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set")

db = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
print("[Supabase] Client ready")

# ── Pakistani Fashion Brands ──────────────────────────────────────────────────
PAKISTANI_BRANDS = {
    "khaadi": {
        "name": "Khaadi",
        "base_url": "https://pk.khaadi.com",
        "categories": [
            {"path": "/ready-to-wear/women", "gender": "women"},
            {"path": "/ready-to-wear/men", "gender": "men"},
        ],
    },
    "sapphire": {
        "name": "Sapphire",
        "base_url": "https://pk.sapphireonline.pk",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
    },
    "gul_ahmed": {
        "name": "Gul Ahmed",
        "base_url": "https://www.gulahmedshop.com",
        "categories": [
            {"path": "/women/ready-to-wear.html", "gender": "women"},
            {"path": "/men/ready-to-wear.html", "gender": "men"},
        ],
    },
    "alkaram": {
        "name": "Alkaram Studio",
        "base_url": "https://www.alkaramstudio.com",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
    },
    "limelight": {
        "name": "Limelight",
        "base_url": "https://www.limelight.pk",
        "categories": [
            {"path": "/pret", "gender": "women"},
            {"path": "/menswear", "gender": "men"},
        ],
    },
    "bonanza_satrangi": {
        "name": "Bonanza Satrangi",
        "base_url": "https://bonanzasatrangi.com",
        "categories": [
            {"path": "/collections/women-stitched", "gender": "women"},
            {"path": "/collections/men-stitched", "gender": "men"},
        ],
    },
    "nishat_linen": {
        "name": "Nishat Linen",
        "base_url": "https://nishatlinen.com",
        "categories": [
            {"path": "/collections/women-ready-to-wear", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
    },
    "sana_safinaz": {
        "name": "Sana Safinaz",
        "base_url": "https://www.sanasafinaz.com",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
    },
    "maria_b": {
        "name": "Maria.B",
        "base_url": "https://www.mariab.pk",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
    },
    "edenrobe": {
        "name": "Edenrobe",
        "base_url": "https://www.edenrobe.com",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
    },
    "outfitters": {
        "name": "Outfitters",
        "base_url": "https://outfitters.com.pk",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
    },
}


async def scrape_brand(brand_id: str, brand_config: dict, category: dict) -> List[dict]:
    """Scrape products from a Shopify brand store."""
    products = []
    url = f"{brand_config['base_url']}{category['path']}"

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "application/json, text/html",
            }

            # Primary: Shopify JSON endpoint
            json_url = f"{url}.json" if not url.endswith(".json") else url
            response = await client.get(json_url, headers=headers)

            if response.status_code == 200:
                try:
                    data = response.json()
                    if "products" in data:
                        for p in data["products"][:20]:
                            images = [img.get("src", "") for img in p.get("images", [])[:3]]
                            variant = p.get("variants", [{}])[0]
                            price = float(variant.get("price", 0))
                            tags = p.get("tags", [])
                            if isinstance(tags, str):
                                tags = [t.strip() for t in tags.split(",")]
                            products.append({
                                "product_id": f"{brand_id}_{p.get('id', '')}",
                                "name": p.get("title", ""),
                                "brand_id": brand_id,
                                "brand_name": brand_config["name"],
                                "category": category["gender"],
                                "price_pkr": price,
                                "price_gbp": round(price / 350, 2) if price else None,
                                "images": images,
                                "shop_url": f"{brand_config['base_url']}/products/{p.get('handle', '')}",
                                "in_stock": variant.get("available", True),
                                "occasion_tags": tags[:5],
                                "colors": [],
                                "fabric": None,
                                "scraped_at": datetime.now(timezone.utc).isoformat(),
                            })
                except json.JSONDecodeError:
                    pass

            # Fallback: HTML scraping
            if not products:
                response = await client.get(url, headers=headers)
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, "lxml")
                    cards = soup.select(".product-card, .product-item, .grid-product, [data-product-card]")
                    for card in cards[:20]:
                        try:
                            name_el = card.select_one(".product-card__title, .product-title, h3, h4")
                            price_el = card.select_one(".price, .product-price, [data-price]")
                            img_el = card.select_one("img")
                            link_el = card.select_one("a")
                            if not name_el:
                                continue
                            name = name_el.get_text(strip=True)
                            price_text = price_el.get_text(strip=True) if price_el else "0"
                            price = float(re.sub(r"[^\d.]", "", price_text) or 0)
                            image = img_el.get("src", "") if img_el else ""
                            link = link_el.get("href", "") if link_el else ""
                            if not link.startswith("http"):
                                link = f"{brand_config['base_url']}{link}"
                            if not image.startswith("http"):
                                image = f"https:{image}" if image.startswith("//") else f"{brand_config['base_url']}{image}"
                            product_id = hashlib.md5(f"{brand_id}_{name}_{link}".encode()).hexdigest()[:12]
                            products.append({
                                "product_id": f"{brand_id}_{product_id}",
                                "name": name,
                                "brand_id": brand_id,
                                "brand_name": brand_config["name"],
                                "category": category["gender"],
                                "price_pkr": price,
                                "price_gbp": round(price / 350, 2) if price else None,
                                "images": [image] if image else [],
                                "shop_url": link,
                                "in_stock": True,
                                "occasion_tags": [],
                                "colors": [],
                                "fabric": None,
                                "scraped_at": datetime.now(timezone.utc).isoformat(),
                            })
                        except Exception as e:
                            print(f"[Scraper] Card parse error: {e}")
    except Exception as e:
        print(f"[Scraper] Error scraping {brand_id}: {e}")

    return products


def upsert_products(products: List[dict]) -> int:
    """Upsert a list of scraped products into Supabase."""
    if not products:
        return 0
    try:
        # Bolt performance optimization: Batch database insertions to resolve N+1 API calls issue.
        # This reduces roundtrips to Supabase by passing the entire list of products to upsert().
        response = db.table("products").upsert(products, on_conflict="product_id").execute()
        return len(response.data) if response.data else 0
    except Exception as e:
        print(f"[Supabase] upsert_products error: {e}")
        return 0


async def run():
    """Run the full scraper for all brands."""
    print(f"[Scraper] Starting at {datetime.now(timezone.utc).isoformat()}")
    total = 0

    for brand_id, brand_config in PAKISTANI_BRANDS.items():
        print(f"[Scraper] {brand_config['name']}...")
        for category in brand_config["categories"]:
            try:
                products = await scrape_brand(brand_id, brand_config, category)
                saved = upsert_products(products)
                total += saved
                print(f"[Scraper]   {category['path']}: {len(products)} scraped, {saved} saved")
                await asyncio.sleep(1)  # Be polite
            except Exception as e:
                print(f"[Scraper]   Error {category['path']}: {e}")

    print(f"[Scraper] Done. Total products saved: {total}")
    return total


if __name__ == "__main__":
    asyncio.run(run())
