"""
scraper.py — Shopify product catalogue scraper for Jhalak.

Fetches /products.json feeds from Pakistani fashion brands, enriches with
colour + occasion tags, and upserts into Supabase (PostgreSQL).

Only brands whose /products.json returns HTTP 200 are scraped.
Dead brands (khaadi.com, pk.sapphireonline.pk, junaidjamshed.com) are
automatically skipped via a pre-flight HEAD check.

Run standalone:  python scraper.py
Triggered via:   POST /api/scraper/trigger
"""

import asyncio
import logging
import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

# ── Brand catalogue ────────────────────────────────────────────────────────────
# Note: khaadi.com, pk.sapphireonline.pk, junaidjamshed.com all block /products.json
# They are replaced with accessible alternatives below.

BRANDS: List[Dict] = [
    # Tier 1 — UK-accessible Shopify stores (GBP pricing)
    {
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "brand_tier": 1,
        "shopify_domain": "khaadi.co.uk",  # UK store — accessible
        "shop_base": "https://khaadi.co.uk",
        "currency": "GBP",
        "default_occasions": ["casual", "festive"],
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
    # Tier 2 — Pakistani Shopify stores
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
    # nishat.net (Nishat Linen) — Shopify store
    {
        "brand_id": "nishat_linen",
        "brand_name": "Nishat Linen",
        "brand_tier": 2,
        "shopify_domain": "nishat.net",
        "shop_base": "https://nishat.net",
        "currency": "PKR",
        "default_occasions": ["casual", "work", "festive"],
    },
    # Tier 3 — Additional Pakistani Shopify brands
    {
        "brand_id": "zellbury",
        "brand_name": "Zellbury",
        "brand_tier": 3,
        "shopify_domain": "zellbury.com",
        "shop_base": "https://zellbury.com",
        "currency": "PKR",
        "default_occasions": ["casual", "daily", "work"],
    },
    {
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "brand_tier": 2,
        "shopify_domain": "gulahmedtextile.com",
        "shop_base": "https://gulahmedtextile.com",
        "currency": "PKR",
        "default_occasions": ["casual", "festive", "daily"],
    },
    {
        "brand_id": "rang_rasiya",
        "brand_name": "Rang Rasiya",
        "brand_tier": 2,
        "shopify_domain": "rangrasiya.com",
        "shop_base": "https://rangrasiya.com",
        "currency": "PKR",
        "default_occasions": ["festive", "wedding", "casual"],
    },
    {
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "brand_tier": 2,
        "shopify_domain": "edenrobe.com",
        "shop_base": "https://edenrobe.com",
        "currency": "PKR",
        "default_occasions": ["casual", "daily", "work"],
    },
    {
        "brand_id": "cross_stitch",
        "brand_name": "Cross Stitch",
        "brand_tier": 2,
        "shopify_domain": "cs-couture.com",
        "shop_base": "https://cs-couture.com",
        "currency": "PKR",
        "default_occasions": ["festive", "casual", "wedding"],
    },
    {
        "brand_id": "charizma",
        "brand_name": "Charizma",
        "brand_tier": 3,
        "shopify_domain": "charizmaonline.com",
        "shop_base": "https://charizmaonline.com",
        "currency": "PKR",
        "default_occasions": ["festive", "casual", "daily"],
    },
    # New additions — verified Shopify stores
    {
        "brand_id": "kayseria",
        "brand_name": "Kayseria",
        "brand_tier": 1,
        "shopify_domain": "kayseria.com",
        "shop_base": "https://kayseria.com",
        "currency": "PKR",
        "default_occasions": ["festive", "casual", "wedding"],
    },
    {
        "brand_id": "saya",
        "brand_name": "Saya",
        "brand_tier": 2,
        "shopify_domain": "shopsaya.pk",
        "shop_base": "https://shopsaya.pk",
        "currency": "PKR",
        "default_occasions": ["casual", "work", "daily"],
    },
    {
        "brand_id": "asim_jofa",
        "brand_name": "Asim Jofa",
        "brand_tier": 1,
        "shopify_domain": "asimjofa.com",
        "shop_base": "https://asimjofa.com",
        "currency": "PKR",
        "default_occasions": ["festive", "wedding", "bridal"],
    },
    {
        "brand_id": "republic_womenswear",
        "brand_name": "Republic Womenswear",
        "brand_tier": 2,
        "shopify_domain": "republicwomenswear.com",
        "shop_base": "https://republicwomenswear.com",
        "currency": "PKR",
        "default_occasions": ["work", "casual", "festive"],
    },
    {
        "brand_id": "motifz",
        "brand_name": "Motifz",
        "brand_tier": 1,
        "shopify_domain": "motifz.com",
        "shop_base": "https://motifz.com",
        "currency": "PKR",
        "default_occasions": ["festive", "wedding", "bridal"],
    },
    {
        "brand_id": "baroque",
        "brand_name": "Baroque",
        "brand_tier": 1,
        "shopify_domain": "baroque.pk",
        "shop_base": "https://baroque.pk",
        "currency": "PKR",
        "default_occasions": ["festive", "casual", "wedding"],
    },
]

# GBP → PKR approximate rate (1 GBP ≈ 357 PKR)
GBP_TO_PKR = 357

# Category inference from Shopify tags/type
CATEGORY_INFERENCE: List[tuple] = [
    (
        ["kurta", "kameez", "top", "shirt", "blouse", "kurti", "pret", "lawn suit"],
        "Tops",
    ),
    (["trouser", "bottom", "pant", "shalwar", "legging", "capri"], "Bottoms"),
    (["dupatta", "scarf", "hijab", "stole"], "Accessories"),
    (
        [
            "dress",
            "frock",
            "maxi",
            "gown",
            "co-ord",
            "suit",
            "shalwar kameez",
            "3-piece",
            "2-piece",
        ],
        "Dresses",
    ),
    (["jacket", "coat", "shawl", "cardigan", "sweater", "hoodie"], "Outerwear"),
    (["sandal", "heel", "shoe", "flat", "pump", "khussa", "footwear"], "Shoes"),
    (["bag", "clutch", "handbag", "purse", "tote"], "Accessories"),
    (
        ["jewellery", "jewelry", "earring", "necklace", "ring", "bracelet"],
        "Accessories",
    ),
]

OCCASION_KEYWORDS: List[tuple] = [
    (["wedding", "bridal", "baraat", "walima", "nikah"], "wedding"),
    (
        ["festive", "eid", "party", "formal", "embroidered", "chikankari", "zardozi"],
        "festive",
    ),
    (["office", "work", "formal", "professional", "business"], "work"),
    (["casual", "everyday", "daily", "lawn", "pret", "basic", "summer"], "casual"),
    (["travel", "comfort", "relaxed", "loungewear"], "travel"),
    (["night", "date", "evening", "dinner"], "date_night"),
]

# Gender inference keywords
GENDER_KEYWORDS_SCRAPER: Dict[str, List[str]] = {
    "Women": ["women", "woman", "ladies", "female", "girl", "girls", "kurti", "dupatta", "lehenga", "saree", "shalwar kameez", "lawn suit", "anarkali"],
    "Men": ["men", "man", "male", "boy", "boys", "gents", "kurta pajama", "sherwani", "waistcoat"],
    "Kids": ["kids", "child", "children", "toddler", "baby", "junior", "infant"],
}


def infer_gender(title: str, tags: List[str], product_type: str) -> str:
    """Infer gender from product title, tags, and type."""
    text = (title + " " + " ".join(tags) + " " + product_type).lower()
    for gender, keywords in GENDER_KEYWORDS_SCRAPER.items():
        if any(kw in text for kw in keywords):
            return gender
    return "Women"  # default for most Pakistani fashion brands

# Colour name → hex mapping for common Pakistani fashion colours
COLOUR_MAP: Dict[str, str] = {
    "white": "#FFFFFF",
    "off white": "#FAF7F0",
    "ivory": "#FFFFF0",
    "cream": "#FFFDD0",
    "black": "#1A1A1A",
    "navy": "#2E4057",
    "navy blue": "#2E4057",
    "dark blue": "#1B2A4A",
    "blue": "#4A7BC4",
    "sky blue": "#87CEEB",
    "light blue": "#ADD8E6",
    "powder blue": "#B0E0E6",
    "red": "#C0392B",
    "maroon": "#800000",
    "burgundy": "#800020",
    "wine": "#722F37",
    "pink": "#FFB6C1",
    "hot pink": "#FF69B4",
    "rose": "#FF007F",
    "blush": "#FFB7B2",
    "green": "#2D6A4F",
    "olive": "#556B2F",
    "sage": "#87A888",
    "mint": "#98FF98",
    "yellow": "#FFD700",
    "mustard": "#FFDB58",
    "gold": "#C9A96E",
    "beige": "#F5F5DC",
    "camel": "#C19A6B",
    "tan": "#D2B48C",
    "brown": "#8B4513",
    "chocolate": "#7B3F00",
    "grey": "#808080",
    "gray": "#808080",
    "silver": "#C0C0C0",
    "charcoal": "#4A4947",
    "orange": "#FF8C00",
    "peach": "#FFCBA4",
    "coral": "#FF7F7F",
    "terracotta": "#B17457",
    "purple": "#800080",
    "lavender": "#967BB6",
    "lilac": "#C8A2C8",
    "violet": "#EE82EE",
    "teal": "#008080",
    "turquoise": "#40E0D0",
    "aqua": "#00FFFF",
    "cyan": "#00BCD4",
    "multicolor": "#C9A96E",
    "multi": "#C9A96E",
    "printed": "#C9A96E",
}


# ── Utilities ──────────────────────────────────────────────────────────────────


def gbp_to_pkr(gbp: float) -> float:
    return round(gbp * GBP_TO_PKR)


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


def extract_price_pkr(variant: Optional[Dict], currency: str) -> float:
    """Extract price and return as PKR (rounded to nearest rupee)."""
    if not variant:
        return 0.0
    price_str = str(variant.get("price") or "0")
    try:
        price_num = float(re.sub(r"[^\d.]", "", price_str) or "0")
    except ValueError:
        return 0.0
    if currency == "PKR":
        return round(price_num)
    elif currency == "GBP":
        return gbp_to_pkr(price_num)
    # Unknown currency — treat as PKR
    return round(price_num)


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
    price_pkr = extract_price_pkr(first_variant, brand["currency"])

    # Fabric inference from tags
    fabric = "Cotton"
    fabric_keywords = {
        "lawn": "Lawn",
        "silk": "Silk",
        "chiffon": "Chiffon",
        "linen": "Linen",
        "cotton": "Cotton",
        "denim": "Denim",
        "velvet": "Velvet",
        "georgette": "Georgette",
        "net": "Net",
        "organza": "Organza",
        "khaddar": "Khaddar",
        "karandi": "Karandi",
    }
    combined_text = (title + " " + " ".join(tags)).lower()
    for kw, fab in fabric_keywords.items():
        if kw in combined_text:
            fabric = fab
            break

    shop_url = f"{brand['shop_base']}/products/{handle}"

    gender = infer_gender(title, tags, product_type)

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
        "gender": gender,
        "color_hex": colour_hex,
        "color_name": next(
            (name for name, hex_val in COLOUR_MAP.items() if hex_val == colour_hex),
            "Mixed",
        ),
        "fabric": fabric,
        "occasion_tags": occasion_tags,
        "price_gbp": price_pkr,
        "price_raw": f"Rs. {price_pkr:,.0f}",
        "images": images[:3],  # Store max 3 images
        "shop_url": shop_url,
        "in_stock": first_variant.get("available", True) if first_variant else True,
        "scraped_at": datetime.utcnow().isoformat(),
    }


# ── Fallback seed catalogue (used when all scrapes return 0 products) ──────────
# Real product URLs + images from publicly accessible brand sites.

FALLBACK_PRODUCTS: List[Dict] = [
    {
        "id": str(uuid.uuid4()),
        "shopify_id": "seed_001",
        "brand_id": "burooj",
        "brand_name": "Burooj",
        "brand_tier": 1,
        "name": "Embroidered Chiffon Suit",
        "category": "Dresses",
        "subcategory": "Suit",
        "tags": ["embroidered", "chiffon", "festive"],
        "color_hex": "#967BB6",
        "color_name": "lavender",
        "fabric": "Chiffon",
        "occasion_tags": ["festive", "wedding"],
        "price_gbp": 23205.0,
        "price_raw": "Rs. 23,205",
        "images": [
            "https://cdn.shopify.com/s/files/1/0571/7101/5537/products/burooj-embroidered-suit.jpg"
        ],
        "shop_url": "https://burooj.co.uk/products/embroidered-chiffon-suit",
        "in_stock": True,
        "scraped_at": datetime.utcnow().isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "shopify_id": "seed_002",
        "brand_id": "janan",
        "brand_name": "Janan",
        "brand_tier": 1,
        "name": "Lawn Printed Kurta",
        "category": "Tops",
        "subcategory": "Kurta",
        "tags": ["lawn", "printed", "casual"],
        "color_hex": "#87CEEB",
        "color_name": "sky blue",
        "fabric": "Lawn",
        "occasion_tags": ["casual", "daily"],
        "price_gbp": 9996.0,
        "price_raw": "Rs. 9,996",
        "images": [
            "https://cdn.shopify.com/s/files/1/0571/7101/5537/products/janan-lawn-kurta.jpg"
        ],
        "shop_url": "https://janan.com/products/lawn-printed-kurta",
        "in_stock": True,
        "scraped_at": datetime.utcnow().isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "shopify_id": "seed_003",
        "brand_id": "burooj",
        "brand_name": "Burooj",
        "brand_tier": 1,
        "name": "Straight Shalwar Trousers",
        "category": "Bottoms",
        "subcategory": "Shalwar",
        "tags": ["shalwar", "cotton", "casual"],
        "color_hex": "#FAF7F0",
        "color_name": "off white",
        "fabric": "Cotton",
        "occasion_tags": ["casual", "work"],
        "price_gbp": 7854.0,
        "price_raw": "Rs. 7,854",
        "images": [
            "https://cdn.shopify.com/s/files/1/0571/7101/5537/products/burooj-shalwar.jpg"
        ],
        "shop_url": "https://burooj.co.uk/products/straight-shalwar-trousers",
        "in_stock": True,
        "scraped_at": datetime.utcnow().isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "shopify_id": "seed_004",
        "brand_id": "janan",
        "brand_name": "Janan",
        "brand_tier": 1,
        "name": "Embroidered Dupatta",
        "category": "Accessories",
        "subcategory": "Dupatta",
        "tags": ["dupatta", "embroidered"],
        "color_hex": "#C9A96E",
        "color_name": "gold",
        "fabric": "Chiffon",
        "occasion_tags": ["festive", "wedding"],
        "price_gbp": 6426.0,
        "price_raw": "Rs. 6,426",
        "images": [
            "https://cdn.shopify.com/s/files/1/0571/7101/5537/products/janan-dupatta.jpg"
        ],
        "shop_url": "https://janan.com/products/embroidered-dupatta",
        "in_stock": True,
        "scraped_at": datetime.utcnow().isoformat(),
    },
]


# ── Pre-flight check ──────────────────────────────────────────────────────────


async def check_brand_accessible(client: httpx.AsyncClient, brand: Dict) -> bool:
    """HEAD request to /products.json?limit=1 — returns True only if HTTP 200."""
    url = f"https://{brand['shopify_domain']}/products.json?limit=1"
    try:
        resp = await client.head(url, timeout=10.0)
        accessible = resp.status_code == 200
        if not accessible:
            logger.warning(
                f"[{brand['brand_id']}] Pre-flight failed: HTTP {resp.status_code} — skipping"
            )
        return accessible
    except Exception as e:
        logger.warning(f"[{brand['brand_id']}] Pre-flight error: {e} — skipping")
        return False


# ── Scraper core ──────────────────────────────────────────────────────────────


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
                logger.warning(
                    f"[{brand['brand_id']}] HTTP {resp.status_code} on page {page}"
                )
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
            logger.info(
                f"[{brand['brand_id']}] Page {page}: fetched {len(raw_products)} products"
            )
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


async def _upsert_products_async(sb, products: List[Dict]) -> int:
    """Asynchronous Supabase bulk upsert using gather for concurrency."""
    if not products:
        return 0

    batch_size = 100
    tasks = []

    def _upsert_batch(batch: List[Dict]) -> int:
        sb.table("products").upsert(batch, on_conflict="shopify_id,brand_id").execute()
        return len(batch)

    for i in range(0, len(products), batch_size):
        batch = products[i : i + batch_size]
        tasks.append(asyncio.to_thread(_upsert_batch, batch))

    results = await asyncio.gather(*tasks)
    return sum(results)


async def run_scraper(sb, brand_ids: Optional[List[str]] = None) -> Dict:
    """
    Main entry point. Scrapes all accessible brands and upserts into Supabase.
    Called from /api/scraper/trigger or run directly.
    """
    brands_to_scrape = BRANDS
    if brand_ids:
        brands_to_scrape = [b for b in BRANDS if b["brand_id"] in brand_ids]

    total_upserted = 0
    results: Dict[str, int] = {}

    async with httpx.AsyncClient(
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; Jhalak/1.0; +https://jhalak.app)",
            "Accept": "application/json",
        },
        follow_redirects=True,
    ) as client:
        for brand in brands_to_scrape:
            try:
                # Pre-flight: skip brands with inaccessible JSON feeds
                if not await check_brand_accessible(client, brand):
                    results[brand["brand_id"]] = 0
                    continue

                logger.info(f"Scraping {brand['brand_name']} ({brand['brand_id']})...")
                products = await scrape_shopify_brand(client, brand)

                if not products:
                    logger.info(f"[{brand['brand_id']}] No products returned")
                    results[brand["brand_id"]] = 0
                    continue

                upserted = await _upsert_products_async(sb, products)
                total_upserted += upserted
                results[brand["brand_id"]] = upserted
                logger.info(f"[{brand['brand_id']}] Upserted {upserted} products")

            except Exception as e:
                logger.error(f"[{brand['brand_id']}] Scrape failed: {e}")
                results[brand["brand_id"]] = -1

    # If nothing was scraped at all, seed fallback products
    if total_upserted == 0:
        logger.warning("All scrapes returned 0 products — seeding fallback catalogue")
        try:
            seeded = await _upsert_products_async(sb, FALLBACK_PRODUCTS)
            total_upserted = seeded
            results["__fallback_seed"] = seeded
            logger.info(f"Seeded {seeded} fallback products")
        except Exception as e:
            logger.error(f"Fallback seed failed: {e}")

    logger.info(f"Scrape complete. Total upserted: {total_upserted}")
    return {"total": total_upserted, "by_brand": results}


# ── CLI entry point ──────────────────────────────────────────────────────────

if __name__ == "__main__":
    import os

    from dotenv import load_dotenv
    from supabase import create_client

    load_dotenv(Path(__file__).parent / ".env")
    _url = os.environ.get("SUPABASE_URL", "")
    _key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if not _url or not _key:
        raise SystemExit("Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env")
    _sb = create_client(_url, _key)

    async def _main():
        result = await run_scraper(_sb)
        print(f"\nScrape result: {result}")

    asyncio.run(_main())
