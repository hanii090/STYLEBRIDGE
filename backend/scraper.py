"""
scraper.py — Shopify product catalogue scraper for StyleBridge.

Fetches /products.json feeds from Pakistani fashion brands, enriches with
AI-extracted colour + occasion tags, and stores into db.products collection.

Tier 1 (Shopify):  khaadi, sapphire, maria_b, sana_safinaz
Tier 2 (Shopify):  limelight, beechtree, alkaram, bonanza_satrangi, outfitters
Tier 3 custom:     gul_ahmed (custom, scrape HTML or use contact)
UK resellers:      janan, burooj

Run standalone:  python scraper.py
Triggered via:   POST /api/scraper/trigger
"""

import asyncio
import logging
import uuid
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

# ── Brand catalogue ────────────────────────────────────────────────────────────

BRANDS: List[Dict] = [
    # Tier 1 — Shopify stores
    {
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "brand_tier": 1,
        "shopify_domain": "khaadi.com",
        "shop_base": "https://khaadi.com",
        "price_multiplier": 1.0,   # prices already in PKR – convert below
        "currency": "PKR",
        "default_occasions": ["casual", "festive"],
        "affiliate_url_prefix": "",
    },
    {
        "brand_id": "sapphire",
        "brand_name": "Sapphire",
        "brand_tier": 1,
        "shopify_domain": "pk.sapphireonline.pk",
        "shop_base": "https://pk.sapphireonline.pk",
        "currency": "PKR",
        "default_occasions": ["casual", "work", "festive"],
    },
    {
        "brand_id": "maria_b",
        "brand_name": "Maria B",
        "brand_tier": 1,
        "shopify_domain": "mariab.pk",
        "shop_base": "https://mariab.pk",
        "currency": "PKR",
        "default_occasions": ["festive", "wedding"],
    },
    {
        "brand_id": "sana_safinaz",
        "brand_name": "Sana Safinaz",
        "brand_tier": 1,
        "shopify_domain": "sanasafinaz.com",
        "shop_base": "https://sanasafinaz.com",
        "currency": "PKR",
        "default_occasions": ["festive", "wedding", "work"],
    },
    # Tier 2
    {
        "brand_id": "limelight",
        "brand_name": "Limelight",
        "brand_tier": 2,
        "shopify_domain": "limelight.pk",
        "shop_base": "https://limelight.pk",
        "currency": "PKR",
        "default_occasions": ["casual", "daily"],
    },
    {
        "brand_id": "beechtree",
        "brand_name": "Beechtree",
        "brand_tier": 2,
        "shopify_domain": "beechtree.pk",
        "shop_base": "https://beechtree.pk",
        "currency": "PKR",
        "default_occasions": ["casual", "daily"],
    },
    {
        "brand_id": "alkaram",
        "brand_name": "Alkaram Studio",
        "brand_tier": 2,
        "shopify_domain": "alkaramstudio.com",
        "shop_base": "https://alkaramstudio.com",
        "currency": "PKR",
        "default_occasions": ["casual", "festive"],
    },
    {
        "brand_id": "bonanza_satrangi",
        "brand_name": "Bonanza Satrangi",
        "brand_tier": 2,
        "shopify_domain": "bonanzasatrangi.com",
        "shop_base": "https://bonanzasatrangi.com",
        "currency": "PKR",
        "default_occasions": ["casual", "daily"],
    },
    {
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "brand_tier": 2,
        "shopify_domain": "outfitters.com.pk",
        "shop_base": "https://outfitters.com.pk",
        "currency": "PKR",
        "default_occasions": ["casual", "streetwear"],
    },
    {
        "brand_id": "j_junaid_jamshed",
        "brand_name": "J. Junaid Jamshed",
        "brand_tier": 2,
        "shopify_domain": "junaidjamshed.com",
        "shop_base": "https://junaidjamshed.com",
        "currency": "PKR",
        "default_occasions": ["work", "formal", "festive"],
    },
    # UK resellers (direct GBP pricing)
    {
        "brand_id": "janan",
        "brand_name": "Janan",
        "brand_tier": 1,
        "shopify_domain": "janan.com",
        "shop_base": "https://janan.com",
        "currency": "GBP",
        "default_occasions": ["casual", "festive", "wedding"],
    },
    {
        "brand_id": "burooj",
        "brand_name": "Burooj",
        "brand_tier": 1,
        "shopify_domain": "burooj.co.uk",
        "shop_base": "https://burooj.co.uk",
        "currency": "GBP",
        "default_occasions": ["festive", "wedding", "casual"],
    },
]

# PKR → GBP approximate rate (update periodically)
PKR_TO_GBP = 0.0028

# Category inference from Shopify tags/type
CATEGORY_INFERENCE: List[tuple] = [
    (["kurta", "kameez", "top", "shirt", "blouse", "kurti", "pret", "lawn suit"], "Tops"),
    (["trouser", "bottom", "pant", "shalwar", "legging", "capri"], "Bottoms"),
    (["dupatta", "scarf", "hijab", "stole"], "Accessories"),
    (["dress", "frock", "maxi", "gown", "co-ord", "suit", "shalwar kameez", "3-piece", "2-piece"], "Dresses"),
    (["jacket", "coat", "shawl", "cardigan", "sweater", "hoodie"], "Outerwear"),
    (["sandal", "heel", "shoe", "flat", "pump", "khussa", "footwear"], "Shoes"),
    (["bag", "clutch", "handbag", "purse", "tote"], "Accessories"),
    (["jewellery", "jewelry", "earring", "necklace", "ring", "bracelet"], "Accessories"),
]

OCCASION_KEYWORDS: List[tuple] = [
    (["wedding", "bridal", "baraat", "walima", "nikah"], "wedding"),
    (["festive", "eid", "party", "formal", "embroidered", "chikankari", "zardozi"], "festive"),
    (["office", "work", "formal", "professional", "business"], "work"),
    (["casual", "everyday", "daily", "lawn", "pret", "basic", "summer"], "casual"),
    (["travel", "comfort", "relaxed", "loungewear"], "travel"),
    (["night", "date", "evening", "dinner"], "date_night"),
]

# Colour name → hex mapping for common Pakistani fashion colours
COLOUR_MAP: Dict[str, str] = {
    "white": "#FFFFFF", "off white": "#FAF7F0", "ivory": "#FFFFF0", "cream": "#FFFDD0",
    "black": "#1A1A1A", "navy": "#2E4057", "navy blue": "#2E4057", "dark blue": "#1B2A4A",
    "blue": "#4A7BC4", "sky blue": "#87CEEB", "light blue": "#ADD8E6", "powder blue": "#B0E0E6",
    "red": "#C0392B", "maroon": "#800000", "burgundy": "#800020", "wine": "#722F37",
    "pink": "#FFB6C1", "hot pink": "#FF69B4", "rose": "#FF007F", "blush": "#FFB7B2",
    "green": "#2D6A4F", "olive": "#556B2F", "sage": "#87A888", "mint": "#98FF98",
    "yellow": "#FFD700", "mustard": "#FFDB58", "gold": "#C9A96E", "beige": "#F5F5DC",
    "camel": "#C19A6B", "tan": "#D2B48C", "brown": "#8B4513", "chocolate": "#7B3F00",
    "grey": "#808080", "gray": "#808080", "silver": "#C0C0C0", "charcoal": "#4A4947",
    "orange": "#FF8C00", "peach": "#FFCBA4", "coral": "#FF7F7F", "terracotta": "#B17457",
    "purple": "#800080", "lavender": "#967BB6", "lilac": "#C8A2C8", "violet": "#EE82EE",
    "teal": "#008080", "turquoise": "#40E0D0", "aqua": "#00FFFF", "cyan": "#00BCD4",
    "multicolor": "#C9A96E", "multi": "#C9A96E", "printed": "#C9A96E",
}


# ── Utilities ──────────────────────────────────────────────────────────────────

def pkr_to_gbp(pkr: float) -> float:
    return round(pkr * PKR_TO_GBP, 2)


def infer_category(product_type: str, tags: List[str]) -> str:
    text = (product_type + " " + " ".join(tags)).lower()
    for keywords, category in CATEGORY_INFERENCE:
        if any(kw in text for kw in keywords):
            return category
    return "Tops"  # default


def infer_occasions(product_type: str, tags: List[str], title: str) -> List[str]:
    text = (product_type + " " + " ".join(tags) + " " + title).lower()
    found = []
    for keywords, occasion in OCCASION_KEYWORDS:
        if any(kw in text for kw in keywords):
            found.append(occasion)
    return list(set(found)) or ["casual"]


def infer_colour_hex(title: str, tags: List[str], options: List[Dict]) -> str:
    """Try to extract a dominant hex colour from product data."""
    # Check option colour values first
    for opt in options or []:
        if opt.get("name", "").lower() in ("color", "colour"):
            val = (opt.get("values") or [""])[0].lower().strip()
            for colour_name, hex_val in COLOUR_MAP.items():
                if colour_name in val:
                    return hex_val

    # Scan title + tags
    text = (title + " " + " ".join(tags)).lower()
    for colour_name, hex_val in sorted(COLOUR_MAP.items(), key=lambda x: -len(x[0])):
        if colour_name in text:
            return hex_val

    return "#C9A96E"  # warm gold default


def extract_price_gbp(variant: Optional[Dict], currency: str) -> float:
    if not variant:
        return 0.0
    price_str = str(variant.get("price") or "0")
    try:
        price_num = float(re.sub(r"[^\d.]", "", price_str) or "0")
    except ValueError:
        return 0.0
    if currency == "GBP":
        return round(price_num, 2)
    elif currency == "PKR":
        return pkr_to_gbp(price_num)
    return round(price_num / 100, 2)


def shopify_product_to_doc(
    raw: Dict,
    brand: Dict,
) -> Dict:
    """Convert a Shopify product JSON object to our MongoDB product document."""
    product_id = str(uuid.uuid4())
    title = raw.get("title", "")
    product_type = raw.get("product_type", "")
    tags = raw.get("tags", [])
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",")]
    handle = raw.get("handle", "")
    variants = raw.get("variants") or []
    first_variant = variants[0] if variants else None
    options = raw.get("options") or []
    images = [img["src"] for img in (raw.get("images") or []) if img.get("src")]

    category = infer_category(product_type, tags)
    occasion_tags = infer_occasions(product_type, tags, title)
    colour_hex = infer_colour_hex(title, tags, options)
    price_gbp = extract_price_gbp(first_variant, brand["currency"])

    # Fabric inference from tags
    fabric = "Cotton"
    fabric_keywords = {
        "lawn": "Lawn", "silk": "Silk", "chiffon": "Chiffon", "linen": "Linen",
        "cotton": "Cotton", "denim": "Denim", "velvet": "Velvet", "georgette": "Georgette",
        "net": "Net", "organza": "Organza", "khaddar": "Khaddar", "karandi": "Karandi",
    }
    combined_text = (title + " " + " ".join(tags)).lower()
    for kw, fab in fabric_keywords.items():
        if kw in combined_text:
            fabric = fab
            break

    shop_url = f"{brand['shop_base']}/products/{handle}"

    return {
        "id": product_id,
        "shopify_id": str(raw.get("id", "")),
        "brand_id": brand["brand_id"],
        "brand_name": brand["brand_name"],
        "brand_tier": brand["brand_tier"],
        "name": title,
        "category": category,
        "subcategory": product_type or category,
        "tags": tags,
        "color_hex": colour_hex,
        "color_name": next(
            (name for name, hex_val in COLOUR_MAP.items() if hex_val == colour_hex),
            "Mixed"
        ),
        "fabric": fabric,
        "occasion_tags": occasion_tags,
        "price_gbp": price_gbp,
        "price_raw": f"£{price_gbp:.0f}",
        "images": images[:3],  # Store max 3 images
        "shop_url": shop_url,
        "in_stock": first_variant.get("available", True) if first_variant else True,
        "scraped_at": datetime.utcnow().isoformat(),
    }


# ── Scraper core ───────────────────────────────────────────────────────────────

async def scrape_shopify_brand(
    client: httpx.AsyncClient,
    brand: Dict,
    max_pages: int = 4,
) -> List[Dict]:
    """Fetch up to max_pages * 250 products from a Shopify /products.json feed."""
    domain = brand["shopify_domain"]
    products: List[Dict] = []
    page = 1

    while page <= max_pages:
        url = f"https://{domain}/products.json?limit=250&page={page}"
        try:
            resp = await client.get(url, timeout=30.0)
            if resp.status_code != 200:
                logger.warning(f"[{brand['brand_id']}] HTTP {resp.status_code} on page {page}")
                break
            data = resp.json()
            raw_products = data.get("products", [])
            if not raw_products:
                break
            for raw in raw_products:
                try:
                    doc = shopify_product_to_doc(raw, brand)
                    products.append(doc)
                except Exception as e:
                    logger.warning(f"[{brand['brand_id']}] Skipping product: {e}")
            logger.info(f"[{brand['brand_id']}] Page {page}: fetched {len(raw_products)} products")
            if len(raw_products) < 250:
                break
            page += 1
        except httpx.ConnectError:
            logger.warning(f"[{brand['brand_id']}] Cannot connect to {domain}")
            break
        except Exception as e:
            logger.error(f"[{brand['brand_id']}] Error on page {page}: {e}")
            break

    return products


async def run_scraper(db, brand_ids: Optional[List[str]] = None) -> Dict:
    """
    Main entry point. Scrapes all brands (or a subset) and upserts into db.products.
    Called from /api/scraper/trigger or run directly.
    """
    brands_to_scrape = BRANDS
    if brand_ids:
        brands_to_scrape = [b for b in BRANDS if b["brand_id"] in brand_ids]

    total_upserted = 0
    results: Dict[str, int] = {}

    async with httpx.AsyncClient(
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; StyleBridge/1.0; +https://stylebridge.app)",
            "Accept": "application/json",
        },
        follow_redirects=True,
    ) as client:
        for brand in brands_to_scrape:
            try:
                logger.info(f"Scraping {brand['brand_name']} ({brand['brand_id']})...")
                products = await scrape_shopify_brand(client, brand)

                if not products:
                    logger.info(f"[{brand['brand_id']}] No products found (may need authentication or different URL)")
                    results[brand["brand_id"]] = 0
                    continue

                # Upsert into MongoDB by shopify_id + brand_id
                upserted = 0
                for doc in products:
                    filter_key = {
                        "shopify_id": doc["shopify_id"],
                        "brand_id": doc["brand_id"],
                    }
                    await db.products.replace_one(filter_key, doc, upsert=True)
                    upserted += 1

                total_upserted += upserted
                results[brand["brand_id"]] = upserted
                logger.info(f"[{brand['brand_id']}] Upserted {upserted} products")

            except Exception as e:
                logger.error(f"[{brand['brand_id']}] Scrape failed: {e}")
                results[brand["brand_id"]] = -1

    # Ensure MongoDB text index for search exists
    try:
        await db.products.create_index([("name", "text"), ("tags", "text"), ("subcategory", "text")])
        await db.products.create_index([("brand_id", 1), ("category", 1), ("price_gbp", 1)])
        await db.products.create_index([("occasion_tags", 1)])
    except Exception:
        pass

    logger.info(f"Scrape complete. Total upserted: {total_upserted}")
    return {"total": total_upserted, "by_brand": results}


# ── CLI entry point ────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import os
    from pathlib import Path
    from dotenv import load_dotenv
    from motor.motor_asyncio import AsyncIOMotorClient

    load_dotenv(Path(__file__).parent / ".env")
    mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    _client = AsyncIOMotorClient(mongo_url)
    _db = _client[os.environ.get("DB_NAME", "stylebridge")]

    async def _main():
        result = await run_scraper(_db)
        print(f"\nScrape result: {result}")
        _client.close()

    asyncio.run(_main())
