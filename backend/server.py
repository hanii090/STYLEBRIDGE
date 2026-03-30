# server.py - Zeba Fashion Backend (Supabase edition)
import os
import re
import json
import asyncio
import hashlib
import random
import base64 as b64_module
import uuid
from datetime import datetime, timezone
from typing import Optional, List
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
from bs4 import BeautifulSoup

# ── Supabase ──────────────────────────────────────────────────────────────────
try:
    from supabase import create_client, Client as SupabaseClient
    _supabase_pkg = True
except ImportError:
    _supabase_pkg = False
    SupabaseClient = None  # type: ignore

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")

db: Optional[SupabaseClient] = None  # type: ignore
if _supabase_pkg and SUPABASE_URL and SUPABASE_SERVICE_KEY:
    try:
        db = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
        print("[Supabase] Client created")
    except Exception as _e:
        print(f"[Supabase] Init failed: {_e}")
else:
    print("[Supabase] Not configured — running in demo mode")

# ── API Keys ──────────────────────────────────────────────────────────────────
FAL_KEY = os.environ.get("FAL_KEY", "")
REPLICATE_API_TOKEN = os.environ.get("REPLICATE_API_TOKEN", "")
TOGETHER_API_KEY = os.environ.get("TOGETHER_API_KEY", "")

# ── Pakistani Fashion Brands ──────────────────────────────────────────────────
PAKISTANI_BRANDS = {
    "khaadi": {
        "name": "Khaadi",
        "base_url": "https://pk.khaadi.com",
        "categories": [
            {"path": "/ready-to-wear/women", "gender": "women"},
            {"path": "/ready-to-wear/men", "gender": "men"},
        ],
        "logo": "https://pk.khaadi.com/media/logo/stores/1/khaadi-logo.svg",
    },
    "sapphire": {
        "name": "Sapphire",
        "base_url": "https://pk.sapphireonline.pk",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
        "logo": "https://pk.sapphireonline.pk/media/logo/stores/1/sapphire.svg",
    },
    "gul_ahmed": {
        "name": "Gul Ahmed",
        "base_url": "https://www.gulahmedshop.com",
        "categories": [
            {"path": "/women/ready-to-wear.html", "gender": "women"},
            {"path": "/men/ready-to-wear.html", "gender": "men"},
        ],
        "logo": "https://www.gulahmedshop.com/media/logo/stores/1/ideas-logo.png",
    },
    "alkaram": {
        "name": "Alkaram Studio",
        "base_url": "https://www.alkaramstudio.com",
        "categories": [
            {"path": "/women/ready-to-wear", "gender": "women"},
            {"path": "/men/ready-to-wear", "gender": "men"},
        ],
        "logo": "https://www.alkaramstudio.com/media/logo/stores/1/logo.png",
    },
    "limelight": {
        "name": "Limelight",
        "base_url": "https://www.limelight.pk",
        "categories": [
            {"path": "/pret", "gender": "women"},
            {"path": "/menswear", "gender": "men"},
        ],
        "logo": "https://www.limelight.pk/cdn/shop/files/Logo.svg",
    },
    "bonanza_satrangi": {
        "name": "Bonanza Satrangi",
        "base_url": "https://bonanzasatrangi.com",
        "categories": [
            {"path": "/collections/women-stitched", "gender": "women"},
            {"path": "/collections/men-stitched", "gender": "men"},
        ],
        "logo": "https://bonanzasatrangi.com/cdn/shop/files/logo.svg",
    },
    "nishat_linen": {
        "name": "Nishat Linen",
        "base_url": "https://nishatlinen.com",
        "categories": [
            {"path": "/collections/women-ready-to-wear", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://nishatlinen.com/cdn/shop/files/logo.svg",
    },
    "sana_safinaz": {
        "name": "Sana Safinaz",
        "base_url": "https://www.sanasafinaz.com",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
        "logo": "https://www.sanasafinaz.com/cdn/shop/files/logo.svg",
    },
    "maria_b": {
        "name": "Maria.B",
        "base_url": "https://www.mariab.pk",
        "categories": [
            {"path": "/collections/ready-to-wear", "gender": "women"},
        ],
        "logo": "https://www.mariab.pk/cdn/shop/files/mariab-logo.svg",
    },
    "edenrobe": {
        "name": "Edenrobe",
        "base_url": "https://www.edenrobe.com",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://www.edenrobe.com/cdn/shop/files/logo.svg",
    },
    "outfitters": {
        "name": "Outfitters",
        "base_url": "https://outfitters.com.pk",
        "categories": [
            {"path": "/collections/women", "gender": "women"},
            {"path": "/collections/men", "gender": "men"},
        ],
        "logo": "https://outfitters.com.pk/cdn/shop/files/logo.svg",
    },
}

# ── Demo Products (fallback when Supabase is empty / unavailable) ─────────────
DEMO_PRODUCTS = [
    {
        "product_id": "demo_khaadi_001",
        "name": "Embroidered Lawn 3-Piece Suit",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "women",
        "price_pkr": 7990,
        "price_gbp": 22.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/j/kj240109-green-01.jpg"],
        "shop_url": "https://pk.khaadi.com/ready-to-wear/women",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid", "Summer"],
        "colors": ["Green", "White"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_sapphire_001",
        "name": "Printed Cambric Suit",
        "brand_id": "sapphire",
        "brand_name": "Sapphire",
        "category": "women",
        "price_pkr": 6490,
        "price_gbp": 18.99,
        "images": ["https://pk.sapphireonline.pk/cdn/shop/products/01_1.jpg"],
        "shop_url": "https://pk.sapphireonline.pk/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Pink", "White"],
        "fabric": "Cambric",
    },
    {
        "product_id": "demo_maria_b_001",
        "name": "Luxury Chiffon Formal",
        "brand_id": "maria_b",
        "brand_name": "Maria.B",
        "category": "women",
        "price_pkr": 24990,
        "price_gbp": 72.99,
        "images": ["https://www.mariab.pk/cdn/shop/products/MPC-23-401-Wine-01.jpg"],
        "shop_url": "https://www.mariab.pk/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Party"],
        "colors": ["Wine", "Gold"],
        "fabric": "Chiffon",
    },
    {
        "product_id": "demo_sana_safinaz_001",
        "name": "Embroidered Silk Tunic",
        "brand_id": "sana_safinaz",
        "brand_name": "Sana Safinaz",
        "category": "women",
        "price_pkr": 12990,
        "price_gbp": 37.99,
        "images": ["https://www.sanasafinaz.com/cdn/shop/products/H231-003A-AG-01.jpg"],
        "shop_url": "https://www.sanasafinaz.com/collections/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Formal", "Eid", "Party"],
        "colors": ["Teal", "Gold"],
        "fabric": "Silk",
    },
    {
        "product_id": "demo_limelight_001",
        "name": "Cotton Net Kurti",
        "brand_id": "limelight",
        "brand_name": "Limelight",
        "category": "women",
        "price_pkr": 3490,
        "price_gbp": 9.99,
        "images": ["https://www.limelight.pk/cdn/shop/products/P4396-SLB-BLU-01.jpg"],
        "shop_url": "https://www.limelight.pk/pret",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Blue"],
        "fabric": "Cotton Net",
    },
    {
        "product_id": "demo_outfitters_001",
        "name": "Men's Kurta Pajama Set",
        "brand_id": "outfitters",
        "brand_name": "Outfitters",
        "category": "men",
        "price_pkr": 5990,
        "price_gbp": 17.99,
        "images": ["https://outfitters.com.pk/cdn/shop/products/F0435106-213-01.jpg"],
        "shop_url": "https://outfitters.com.pk/collections/men",
        "in_stock": True,
        "occasion_tags": ["Casual", "Eid"],
        "colors": ["White"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_edenrobe_001",
        "name": "Embroidered Kameez Shalwar",
        "brand_id": "edenrobe",
        "brand_name": "Edenrobe",
        "category": "men",
        "price_pkr": 7990,
        "price_gbp": 22.99,
        "images": ["https://cdn.shopify.com/s/files/1/0841/3796/7889/files/EMTKS6-41249_9_thumbnail.webp"],
        "shop_url": "https://www.edenrobe.com/collections/men",
        "in_stock": True,
        "occasion_tags": ["Formal", "Eid", "Wedding"],
        "colors": ["Navy"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_khaadi_m001",
        "name": "Men's Embroidered Kameez Shalwar",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "category": "men",
        "price_pkr": 6990,
        "price_gbp": 19.99,
        "images": ["https://pk.khaadi.com/media/catalog/product/k/m/km240201-white-01.jpg"],
        "shop_url": "https://pk.khaadi.com/men/kameez-shalwar.html",
        "in_stock": True,
        "occasion_tags": ["Eid", "Formal", "Wedding"],
        "colors": ["Off White", "Gold"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_gul_ahmed_001",
        "name": "Jacquard Embroidered Kameez",
        "brand_id": "gul_ahmed",
        "brand_name": "Gul Ahmed",
        "category": "women",
        "price_pkr": 8990,
        "price_gbp": 25.99,
        "images": ["https://www.gulahmedshop.com/media/catalog/product/w/g/wgs-32156_1.jpg"],
        "shop_url": "https://www.gulahmedshop.com/women/ready-to-wear.html",
        "in_stock": True,
        "occasion_tags": ["Formal", "Wedding", "Eid"],
        "colors": ["Maroon"],
        "fabric": "Jacquard",
    },
    {
        "product_id": "demo_alkaram_001",
        "name": "Printed Lawn 2-Piece",
        "brand_id": "alkaram",
        "brand_name": "Alkaram Studio",
        "category": "women",
        "price_pkr": 5490,
        "price_gbp": 15.99,
        "images": ["https://www.alkaramstudio.com/media/catalog/product/s/s/ss-04-24-blue-01.jpg"],
        "shop_url": "https://www.alkaramstudio.com/women/ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Blue", "Yellow"],
        "fabric": "Lawn",
    },
    {
        "product_id": "demo_nishat_001",
        "name": "Digital Printed Kurta",
        "brand_id": "nishat_linen",
        "brand_name": "Nishat Linen",
        "category": "women",
        "price_pkr": 3990,
        "price_gbp": 11.99,
        "images": ["https://nishatlinen.com/cdn/shop/products/42401143-Pink-01.jpg"],
        "shop_url": "https://nishatlinen.com/collections/women-ready-to-wear",
        "in_stock": True,
        "occasion_tags": ["Casual", "Office"],
        "colors": ["Pink"],
        "fabric": "Cotton",
    },
    {
        "product_id": "demo_bonanza_001",
        "name": "Printed Lawn 3-Piece",
        "brand_id": "bonanza_satrangi",
        "brand_name": "Bonanza Satrangi",
        "category": "women",
        "price_pkr": 4290,
        "price_gbp": 12.99,
        "images": ["https://bonanzasatrangi.com/cdn/shop/products/D2341L-MNT-01.jpg"],
        "shop_url": "https://bonanzasatrangi.com/collections/women-stitched",
        "in_stock": True,
        "occasion_tags": ["Casual", "Summer"],
        "colors": ["Mint"],
        "fabric": "Lawn",
    },
]

# ── Pydantic Models ───────────────────────────────────────────────────────────

class ProductResponse(BaseModel):
    id: str
    name: str
    brand_id: str
    brand_name: str
    category: str
    price_pkr: Optional[float] = None
    price_gbp: Optional[float] = None
    images: List[str]
    shop_url: str
    in_stock: bool = True
    occasion_tags: List[str] = []
    colors: List[str] = []
    fabric: Optional[str] = None

class ProductListResponse(BaseModel):
    products: List[ProductResponse]
    total: int
    page: int
    limit: int

class TryOnRequest(BaseModel):
    user_photo_base64: str
    outfit_image_base64: str

class TryOnResponse(BaseModel):
    success: bool
    generated_image_base64: str = ""
    generated_image_url: Optional[str] = None
    match_assessment: str = ""
    error: Optional[str] = None

class ChatRequest(BaseModel):
    messages: List[dict]
    context: Optional[str] = None
    gender: Optional[str] = None

class ChatResponse(BaseModel):
    success: bool
    message: str = ""
    error: Optional[str] = None

class OutfitGenerateRequest(BaseModel):
    prompt: str
    style: Optional[str] = None
    gender: Optional[str] = None

class OutfitGenerateResponse(BaseModel):
    success: bool
    suggestions: List[dict] = []
    error: Optional[str] = None

class ColorAnalysisRequest(BaseModel):
    image_base64: Optional[str] = None
    messages: Optional[List[dict]] = None

class ColorAnalysisResponse(BaseModel):
    success: bool
    color_profile: Optional[dict] = None
    error: Optional[str] = None

class ExploreTranslationsResponse(BaseModel):
    translations: List[dict]

class UserPreferencesRequest(BaseModel):
    user_id: Optional[str] = None
    gender: Optional[str] = None
    occasions: Optional[List[str]] = None
    aesthetics: Optional[List[str]] = None
    budget: Optional[str] = None
    color_profile: Optional[dict] = None
    saved_brands: Optional[List[str]] = None

class UserPreferencesResponse(BaseModel):
    success: bool
    preferences: Optional[dict] = None
    recommendations: Optional[List[dict]] = None

# ── Supabase Helpers ──────────────────────────────────────────────────────────

def _row_to_product_response(p: dict) -> ProductResponse:
    return ProductResponse(
        id=p.get("product_id", ""),
        name=p.get("name", ""),
        brand_id=p.get("brand_id", ""),
        brand_name=p.get("brand_name", ""),
        category=p.get("category", ""),
        price_pkr=p.get("price_pkr"),
        price_gbp=p.get("price_gbp"),
        images=p.get("images") or [],
        shop_url=p.get("shop_url", ""),
        in_stock=p.get("in_stock", True),
        occasion_tags=p.get("occasion_tags") or [],
        colors=p.get("colors") or [],
        fabric=p.get("fabric"),
    )


def _db_get_products(
    q: Optional[str] = None,
    brand_id: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[List[dict], int]:
    """Query products from Supabase. Returns (rows, total)."""
    if db is None:
        return [], 0
    try:
        query = db.table("products").select("*", count="exact").eq("in_stock", True)
        if q:
            query = query.ilike("name", f"%{q}%")
        if brand_id:
            query = query.eq("brand_id", brand_id)
        if category:
            query = query.eq("category", category)
        if min_price is not None:
            query = query.gte("price_pkr", min_price)
        if max_price is not None:
            query = query.lte("price_pkr", max_price)
        result = query.order("scraped_at", desc=True).range((page - 1) * limit, page * limit - 1).execute()
        return result.data or [], result.count or 0
    except Exception as e:
        print(f"[Supabase] get_products error: {e}")
        return [], 0


def _db_get_brands() -> List[dict]:
    """Get distinct brands with product counts from Supabase."""
    if db is None:
        return []
    try:
        result = db.table("products").select("brand_id, brand_name").eq("in_stock", True).execute()
        brand_map: dict = {}
        for row in (result.data or []):
            bid = row["brand_id"]
            if bid not in brand_map:
                brand_map[bid] = {"id": bid, "name": row["brand_name"], "count": 0}
            brand_map[bid]["count"] += 1
        brands = sorted(brand_map.values(), key=lambda b: b["count"], reverse=True)
        # Attach logos from config
        for b in brands:
            cfg = PAKISTANI_BRANDS.get(b["id"], {})
            b["logo"] = cfg.get("logo")
        return brands
    except Exception as e:
        print(f"[Supabase] get_brands error: {e}")
        return []


def _db_get_random_products(gender: Optional[str] = None, count: int = 20) -> List[dict]:
    """Get random products for Explore feed."""
    if db is None:
        return []
    try:
        query = db.table("products").select("*").eq("in_stock", True)
        if gender:
            query = query.eq("category", gender.strip().lower())
        result = query.limit(100).execute()
        rows = result.data or []
        random.shuffle(rows)
        return rows[:count]
    except Exception as e:
        print(f"[Supabase] get_random_products error: {e}")
        return []


def _db_upsert_product(product: dict) -> bool:
    """Upsert a scraped product into Supabase."""
    if db is None:
        return False
    try:
        # Convert datetime objects to ISO strings
        if isinstance(product.get("scraped_at"), datetime):
            product["scraped_at"] = product["scraped_at"].isoformat()
        db.table("products").upsert(product, on_conflict="product_id").execute()
        return True
    except Exception as e:
        print(f"[Supabase] upsert_product error: {e}")
        return False


def _db_get_total_products() -> tuple[int, dict]:
    """Get total product count and breakdown by brand."""
    if db is None:
        return 0, {}
    try:
        result = db.table("products").select("brand_id", count="exact").execute()
        total = result.count or 0
        by_brand: dict = {}
        for row in (result.data or []):
            bid = row["brand_id"]
            by_brand[bid] = by_brand.get(bid, 0) + 1
        return total, by_brand
    except Exception as e:
        print(f"[Supabase] get_total_products error: {e}")
        return 0, {}


def _db_seed_demo_products():
    """Seed demo products into Supabase if the table is empty."""
    if db is None:
        return
    try:
        result = db.table("products").select("product_id", count="exact").execute()
        if (result.count or 0) > 0:
            return
        print("[Seed] Seeding demo products into Supabase...")
        for product in DEMO_PRODUCTS:
            p = {**product, "scraped_at": datetime.now(timezone.utc).isoformat()}
            db.table("products").upsert(p, on_conflict="product_id").execute()
        print(f"[Seed] Seeded {len(DEMO_PRODUCTS)} products")
    except Exception as e:
        print(f"[Seed] Failed: {e}")


# ── Scraper ───────────────────────────────────────────────────────────────────

async def scrape_shopify_store(brand_id: str, brand_config: dict, category: dict) -> List[dict]:
    """Scrape products from a Shopify brand store."""
    products = []
    url = f"{brand_config['base_url']}{category['path']}"

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept": "application/json, text/html",
            }
            # Try JSON endpoint first (Shopify pattern)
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
                                "occasion_tags": p.get("tags", [])[:5] if isinstance(p.get("tags"), list) else [],
                                "colors": [],
                                "fabric": None,
                                "scraped_at": datetime.now(timezone.utc).isoformat(),
                            })
                except json.JSONDecodeError:
                    pass

            # Fallback to HTML scraping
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


async def run_scraper():
    """Run full scraper for all brands, writing results to Supabase."""
    print("[Scraper] Starting...")
    total = 0
    for brand_id, brand_config in PAKISTANI_BRANDS.items():
        print(f"[Scraper] {brand_config['name']}...")
        for category in brand_config["categories"]:
            try:
                products = await scrape_shopify_store(brand_id, brand_config, category)
                for product in products:
                    if _db_upsert_product(product):
                        total += 1
                print(f"[Scraper]   {category['path']}: {len(products)} products")
                await asyncio.sleep(1)
            except Exception as e:
                print(f"[Scraper]   Error {category['path']}: {e}")
    print(f"[Scraper] Done. Total: {total}")
    return total


# ── App Lifecycle ─────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    _db_seed_demo_products()
    yield


app = FastAPI(title="Zeba Fashion API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # Must be False when allow_origins=["*"] (CORS spec)
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "supabase": db is not None,
    }


# ── Products ──────────────────────────────────────────────────────────────────

@app.get("/api/products", response_model=ProductListResponse)
async def get_products(
    q: Optional[str] = None,
    brand_id: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    page: int = 1,
    limit: int = 20,
):
    cat = category or gender
    rows, total = _db_get_products(q=q, brand_id=brand_id, category=cat, min_price=min_price, max_price=max_price, page=page, limit=limit)

    # Demo fallback
    if not rows:
        source = DEMO_PRODUCTS[:]
        if q:
            source = [p for p in source if q.lower() in p["name"].lower() or q.lower() in p["brand_name"].lower()]
        if brand_id:
            source = [p for p in source if p["brand_id"] == brand_id]
        if cat:
            source = [p for p in source if p["category"].lower() == cat.lower()]
        total = len(source)
        rows = source[(page - 1) * limit: page * limit]

    return ProductListResponse(
        products=[_row_to_product_response(p) for p in rows],
        total=total,
        page=page,
        limit=limit,
    )


@app.get("/api/products/featured")
async def get_featured_products(gender: Optional[str] = None, limit: int = 12):
    rows = _db_get_random_products(gender=gender, count=limit)
    if not rows:
        source = DEMO_PRODUCTS[:]
        if gender:
            filtered = [p for p in source if p["category"].lower() == gender.lower()]
            source = filtered or source
        random.shuffle(source)
        rows = source[:limit]
    return {"products": rows, "total": len(rows)}


@app.get("/api/brands")
async def get_brands():
    brands = _db_get_brands()
    if not brands:
        # Build from demo products
        brand_map: dict = {}
        for p in DEMO_PRODUCTS:
            bid = p["brand_id"]
            if bid not in brand_map:
                cfg = PAKISTANI_BRANDS.get(bid, {})
                brand_map[bid] = {"id": bid, "name": p["brand_name"], "logo": cfg.get("logo"), "product_count": 0}
            brand_map[bid]["product_count"] += 1
        brands = sorted(brand_map.values(), key=lambda b: b["product_count"], reverse=True)
    return {"brands": brands}


# ── Scraper ───────────────────────────────────────────────────────────────────

@app.post("/api/scraper/run")
async def trigger_scraper(background_tasks: BackgroundTasks):
    background_tasks.add_task(run_scraper)
    return {"message": "Scraper started in background", "status": "running"}


@app.get("/api/scraper/status")
async def scraper_status():
    total, by_brand = _db_get_total_products()
    return {"total_products": total, "by_brand": by_brand}


# ── Virtual Try-On ────────────────────────────────────────────────────────────

async def _upload_to_fal_storage(binary_data: bytes, filename: str) -> Optional[str]:
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://v3.fal.media/files/upload",
                content=binary_data,
                headers={
                    "Authorization": f"Key {FAL_KEY}",
                    "Content-Type": "image/jpeg",
                    "X-Fal-File-Name": filename,
                },
            )
            if resp.status_code in [200, 201]:
                data = resp.json()
                url = data.get("url") or data.get("access_url") or data.get("cdn_url")
                if url:
                    print(f"[FAL Storage] Uploaded {filename}")
                    return url
        return None
    except Exception as e:
        print(f"[FAL Storage] Upload error: {e}")
        return None


async def call_fal_virtual_tryon(user_b64: str, outfit_b64: str) -> dict:
    if not FAL_KEY:
        return {"image": None, "error": "FAL_KEY not configured"}

    def clean_and_decode(b64_str: str) -> bytes:
        b64_clean = b64_str.strip()
        if "," in b64_clean:
            b64_clean = b64_clean.split(",")[1]
        padding = 4 - (len(b64_clean) % 4)
        if padding != 4:
            b64_clean += "=" * padding
        return b64_module.b64decode(b64_clean)

    try:
        user_bytes = clean_and_decode(user_b64)
        outfit_bytes = clean_and_decode(outfit_b64)

        print("[TryOn] Uploading to FAL storage...")
        uid = uuid.uuid4().hex[:8]
        user_url, outfit_url = await asyncio.gather(
            _upload_to_fal_storage(user_bytes, f"user_{uid}.jpg"),
            _upload_to_fal_storage(outfit_bytes, f"outfit_{uid}.jpg"),
        )

        if not user_url or not outfit_url:
            print("[FAL] Storage upload failed, using data URIs...")
            user_url = f"data:image/jpeg;base64,{b64_module.b64encode(user_bytes).decode()}"
            outfit_url = f"data:image/jpeg;base64,{b64_module.b64encode(outfit_bytes).decode()}"

        print("[FAL] Calling FASHN tryon v1.6...")
        async with httpx.AsyncClient(timeout=180.0) as client:
            resp = await client.post(
                "https://fal.run/fal-ai/fashn/tryon/v1.6",
                headers={"Authorization": f"Key {FAL_KEY}", "Content-Type": "application/json"},
                json={
                    "model_image": user_url,
                    "garment_image": outfit_url,
                    "category": "auto",
                    "nsfw_filter": True,
                    "guidance_scale": 2.0,
                    "num_images": 1,
                },
            )

            if resp.status_code == 200:
                result = resp.json()
                image_url = None
                if result.get("image"):
                    img = result["image"]
                    image_url = img.get("url") if isinstance(img, dict) else img
                elif result.get("images"):
                    img = result["images"][0]
                    image_url = img.get("url") if isinstance(img, dict) else img

                if image_url:
                    if isinstance(image_url, str) and image_url.startswith("data:"):
                        b64_part = image_url.split(",", 1)[1] if "," in image_url else image_url
                        return {"image": b64_part, "image_url": None, "error": None}
                    async with httpx.AsyncClient(timeout=45.0) as dl:
                        img_resp = await dl.get(image_url)
                        if img_resp.status_code == 200:
                            img_b64 = b64_module.b64encode(img_resp.content).decode("utf-8")
                            print(f"[FAL] ✅ {len(img_b64)//1024}KB")
                            return {"image": img_b64, "image_url": image_url, "error": None}
                    return {"image": None, "image_url": image_url, "error": None}

                return {"image": None, "error": "No image in FAL response"}

            error_text = resp.text[:400]
            print(f"[FAL] HTTP {resp.status_code}: {error_text}")
            return {"image": None, "error": f"FAL error {resp.status_code}: {error_text[:200]}"}

    except Exception as e:
        print(f"[FAL] Exception: {e}")
        return {"image": None, "error": str(e)}


async def call_replicate_virtual_tryon(user_b64: str, outfit_b64: str) -> dict:
    if not REPLICATE_API_TOKEN:
        return {"image": None, "error": "REPLICATE_API_TOKEN not configured"}

    def as_data_uri(b64: str) -> str:
        clean = b64.strip().split(",")[-1]
        padding = 4 - (len(clean) % 4)
        if padding != 4:
            clean += "=" * padding
        return f"data:image/jpeg;base64,{clean}"

    try:
        print("[Replicate] Starting IDM-VTON...")
        headers = {
            "Authorization": f"Token {REPLICATE_API_TOKEN}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                "https://api.replicate.com/v1/models/cuuupid/idm-vton/predictions",
                headers=headers,
                json={
                    "input": {
                        "human_img": as_data_uri(user_b64),
                        "garm_img": as_data_uri(outfit_b64),
                        "garment_des": "Pakistani fashion outfit",
                        "is_checked": True,
                        "is_checked_crop": False,
                        "denoise_steps": 30,
                        "seed": 42,
                    }
                },
            )
        if resp.status_code not in [200, 201]:
            return {"image": None, "error": f"Replicate create failed: {resp.status_code}"}

        prediction_id = resp.json().get("id")
        if not prediction_id:
            return {"image": None, "error": "No prediction ID from Replicate"}

        poll_url = f"https://api.replicate.com/v1/predictions/{prediction_id}"
        for _ in range(40):
            await asyncio.sleep(3)
            async with httpx.AsyncClient(timeout=15.0) as client:
                poll_resp = await client.get(poll_url, headers=headers)
            if poll_resp.status_code != 200:
                continue
            poll_data = poll_resp.json()
            status = poll_data.get("status")
            if status == "succeeded":
                output = poll_data.get("output")
                image_url = output[0] if isinstance(output, list) else output
                if image_url:
                    async with httpx.AsyncClient(timeout=45.0) as dl:
                        img_resp = await dl.get(image_url)
                    if img_resp.status_code == 200:
                        img_b64 = b64_module.b64encode(img_resp.content).decode("utf-8")
                        print(f"[Replicate] ✅ {len(img_b64)//1024}KB")
                        return {"image": img_b64, "image_url": image_url, "error": None}
                return {"image": None, "error": "Replicate returned no image URL"}
            if status in ["failed", "canceled"]:
                return {"image": None, "error": poll_data.get("error", "Replicate failed")}

        return {"image": None, "error": "Replicate timed out"}

    except Exception as e:
        print(f"[Replicate] Exception: {e}")
        return {"image": None, "error": str(e)}


@app.post("/api/tryon/generate", response_model=TryOnResponse)
async def generate_tryon(request: TryOnRequest):
    user_b64 = request.user_photo_base64
    outfit_b64 = request.outfit_image_base64
    if "," in user_b64:
        user_b64 = user_b64.split(",")[1]
    if "," in outfit_b64:
        outfit_b64 = outfit_b64.split(",")[1]

    print(f"[TryOn] user={len(user_b64)//1024}KB outfit={len(outfit_b64)//1024}KB")

    result = await call_fal_virtual_tryon(user_b64, outfit_b64)
    if result.get("image") or result.get("image_url"):
        return TryOnResponse(
            success=True,
            generated_image_base64=result.get("image", ""),
            generated_image_url=result.get("image_url"),
            match_assessment="Here's how you'd look in that outfit! Your features are preserved perfectly.",
        )

    fal_error = result.get("error", "FAL generation failed")
    print(f"[TryOn] FAL failed ({fal_error})")

    if REPLICATE_API_TOKEN:
        result2 = await call_replicate_virtual_tryon(user_b64, outfit_b64)
        if result2.get("image") or result2.get("image_url"):
            return TryOnResponse(
                success=True,
                generated_image_base64=result2.get("image", ""),
                generated_image_url=result2.get("image_url"),
                match_assessment="Here's how you'd look in that outfit!",
            )
        print(f"[TryOn] Replicate also failed: {result2.get('error')}")

    return TryOnResponse(
        success=False,
        generated_image_base64="",
        match_assessment="We couldn't generate the try-on image. Please upload a clear full-body photo with good lighting.",
        error=fal_error,
    )


# ── AI Chat ───────────────────────────────────────────────────────────────────

async def call_together_chat(messages: List[dict], system_prompt: str = "") -> dict:
    if not TOGETHER_API_KEY:
        return {"message": None, "error": "TOGETHER_API_KEY not configured"}
    try:
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://api.together.ai/v1/chat/completions",
                headers={"Authorization": f"Bearer {TOGETHER_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
                    "messages": full_messages,
                    "max_tokens": 1024,
                    "temperature": 0.7,
                },
            )
            if resp.status_code != 200:
                return {"message": None, "error": f"Together AI error: {resp.status_code}"}
            data = resp.json()
            if data.get("choices"):
                return {"message": data["choices"][0]["message"]["content"], "error": None}
            return {"message": None, "error": "No response from Together AI"}
    except Exception as e:
        return {"message": None, "error": str(e)}


@app.post("/api/ai/chat", response_model=ChatResponse)
async def ai_chat(request: ChatRequest):
    gender_label = (request.gender or "").strip().lower()
    if gender_label in ("women", "female", "woman"):
        gender_ctx = "The user identifies as female. Focus on women's fashion: lawn suits, shalwar kameez, kurtis, chiffon dupattas, bridal lehengas, ready-to-wear pret, and accessories."
    elif gender_label in ("men", "male", "man"):
        gender_ctx = "The user identifies as male. Focus on men's fashion: kurta shalwar, waistcoats, sherwanis, casual kurtas, dress shirts, and traditional caps."
    else:
        gender_ctx = ""

    system_prompt = f"""You are Zeba, a knowledgeable and friendly Pakistani fashion stylist AI. Expert in South Asian fashion.

Your expertise:
- Pakistani designer collections (Maria.B, Sana Safinaz, Khaadi, Sapphire, Gul Ahmed, Alkaram, Edenrobe, Limelight, etc.)
- Fabric guidance: lawn, cotton, chiffon, organza, silk, jacquard, cambric, linen
- Color theory: seasonal palettes, skin undertone matching, trending combinations
- Occasion styling: Eid, weddings (mehndi/baraat/walima), office wear, formal events
- Budget-conscious alternatives across price ranges

{gender_ctx}

Guidelines: Keep responses concise (2-4 short paragraphs), suggest specific brands and price ranges, be warm and culturally respectful."""

    if request.context:
        system_prompt += f"\n\nContext: {request.context}"

    result = await call_together_chat(request.messages, system_prompt)
    if result.get("message"):
        return ChatResponse(success=True, message=result["message"])
    return ChatResponse(success=False, message="I'm having trouble responding right now. Please try again.", error=result.get("error"))


@app.post("/api/ai/outfit-generate", response_model=OutfitGenerateResponse)
async def generate_outfit_suggestions(request: OutfitGenerateRequest):
    gender_label = (request.gender or "").strip().lower()
    if gender_label in ("women", "female", "woman"):
        gender_focus = "Focus on WOMEN's Pakistani fashion: lawn suits, kurtis, shalwar kameez sets, chiffon formal wear, pret wear."
    elif gender_label in ("men", "male", "man"):
        gender_focus = "Focus on MEN's Pakistani fashion: kurta shalwar, waistcoats, sherwanis, casual kurtas."
    else:
        gender_focus = ""

    system_prompt = f"""You are a Pakistani fashion expert. {gender_focus}

Given a prompt, suggest 3-5 outfit ideas. Return ONLY a valid JSON array (no markdown, no extra text) with:
- "name": outfit name
- "description": 2-sentence description with fabric and styling tips
- "occasion": when to wear
- "colors": array of color names
- "estimated_price": price range in PKR (e.g. "5,000 - 8,000")
- "brand_suggestion": a Pakistani brand name"""

    result = await call_together_chat(
        [{"role": "user", "content": f"Suggest outfits for: {request.prompt}"}],
        system_prompt,
    )
    if result.get("message"):
        try:
            json_match = re.search(r"\[.*\]", result["message"], re.DOTALL)
            if json_match:
                suggestions = json.loads(json_match.group())
                return OutfitGenerateResponse(success=True, suggestions=suggestions)
        except Exception:
            pass
        return OutfitGenerateResponse(success=True, suggestions=[{"name": "Outfit Idea", "description": result["message"]}])

    return OutfitGenerateResponse(success=False, error=result.get("error", "Failed to generate suggestions"))


@app.post("/api/ai/color-analysis", response_model=ColorAnalysisResponse)
async def analyze_color(request: ColorAnalysisRequest):
    system_prompt = """You are an expert color analyst specializing in South Asian skin tones.

Respond with ONLY valid JSON (no markdown) in this exact format:
{
  "undertone": "warm" or "cool" or "neutral",
  "season": "Spring" or "Summer" or "Autumn" or "Winter",
  "best_colors": [{"hex": "#RRGGBB", "name": "Color Name"}, ...],
  "avoid_colors": [{"hex": "#RRGGBB", "name": "Color Name"}, ...],
  "analysis": "Brief 1-2 sentence explanation"
}

Provide exactly 6 best colors and 3 avoid colors."""

    messages = request.messages or [
        {"role": "user", "content": "Analyze my color profile. What season am I? Respond with ONLY JSON."}
    ]
    result = await call_together_chat(messages, system_prompt)

    if result.get("message"):
        try:
            msg = result["message"].strip()
            if msg.startswith("```"):
                msg = re.sub(r"^```(?:json)?\n?", "", msg).rstrip("`").strip()
            profile = json.loads(msg)
            return ColorAnalysisResponse(success=True, color_profile=profile)
        except Exception:
            return ColorAnalysisResponse(success=True, color_profile={
                "undertone": "warm",
                "season": "Autumn",
                "best_colors": [
                    {"hex": "#B17457", "name": "Terracotta"},
                    {"hex": "#C9A96E", "name": "Warm Gold"},
                    {"hex": "#8B4513", "name": "Saddle Brown"},
                    {"hex": "#556B2F", "name": "Olive"},
                    {"hex": "#A0522D", "name": "Sienna"},
                    {"hex": "#D2691E", "name": "Chocolate"},
                ],
                "avoid_colors": [
                    {"hex": "#FF69B4", "name": "Hot Pink"},
                    {"hex": "#00FFFF", "name": "Cyan"},
                    {"hex": "#7B68EE", "name": "Slate Blue"},
                ],
                "analysis": "Based on typical South Asian warm undertones, autumn palette colors will complement your skin beautifully.",
            })

    return ColorAnalysisResponse(success=False, error=result.get("error", "Analysis failed"))


# ── Outfit Analysis ───────────────────────────────────────────────────────────

class OutfitAnalysisRequest(BaseModel):
    outfit_image_base64: str
    gender: Optional[str] = None

class OutfitAnalysisResponse(BaseModel):
    success: bool
    garment_type: str = ""
    style: str = ""
    colors: List[str] = []
    occasion: str = ""
    fabric_guess: str = ""
    enhancement_tip: str = ""
    similar_brands: List[str] = []
    error: Optional[str] = None

@app.post("/api/outfit/analyze", response_model=OutfitAnalysisResponse)
async def analyze_outfit(request: OutfitAnalysisRequest):
    """Analyze an outfit screenshot to detect garment type, color, style, occasion."""
    system_prompt = """You are a Pakistani fashion expert and stylist. Analyze the outfit in this image.
Respond with ONLY valid JSON in this exact format:
{
  "garment_type": "e.g. Kameez Shalwar, Lawn 3-Piece, Maxi Dress, etc.",
  "style": "e.g. Traditional, Western, Fusion, Casual, Formal",
  "colors": ["primary color", "secondary color"],
  "occasion": "e.g. Eid, Wedding, Casual, Office, Formal",
  "fabric_guess": "e.g. Lawn, Chiffon, Cotton, Silk, Organza",
  "enhancement_tip": "One specific styling tip to enhance this look",
  "similar_brands": ["brand1", "brand2"]
}
Keep all values concise. similar_brands should be Pakistani brands like Khaadi, Sapphire, Maria B, etc."""

    image_part = request.outfit_image_base64
    if "," in image_part:
        image_part = image_part.split(",")[1]

    messages = [
        {
            "role": "user",
            "content": [
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:image/jpeg;base64,{image_part}"}
                },
                {
                    "type": "text",
                    "text": "Analyze this outfit. Reply with ONLY JSON."
                }
            ]
        }
    ]

    result = await call_together_chat(messages, system_prompt)
    if result.get("message"):
        try:
            msg = result["message"].strip()
            if msg.startswith("```"):
                msg = re.sub(r"^```(?:json)?\n?", "", msg).rstrip("`").strip()
            data = json.loads(msg)
            gender = (request.gender or "").strip().lower()
            return OutfitAnalysisResponse(
                success=True,
                garment_type=data.get("garment_type", "Outfit"),
                style=data.get("style", "Stylish"),
                colors=data.get("colors", []),
                occasion=data.get("occasion", "Casual"),
                fabric_guess=data.get("fabric_guess", ""),
                enhancement_tip=data.get("enhancement_tip", "Pair with minimal jewellery for a polished look."),
                similar_brands=data.get("similar_brands", ["Khaadi", "Sapphire"]),
            )
        except Exception:
            pass

    # Fallback response if AI fails
    return OutfitAnalysisResponse(
        success=True,
        garment_type="Outfit Detected",
        style="Fashion Forward",
        colors=["Multicolour"],
        occasion="Versatile",
        fabric_guess="Mixed Fabric",
        enhancement_tip="Try pairing with neutral accessories for a balanced look.",
        similar_brands=["Khaadi", "Sapphire", "Limelight"],
    )


@app.get("/api/ai/explore-translations", response_model=ExploreTranslationsResponse)
async def get_explore_translations(gender: Optional[str] = None):
    rows = _db_get_random_products(gender=gender, count=12)
    if not rows:
        rows = DEMO_PRODUCTS[:]
        if gender:
            g = gender.strip().lower()
            filtered = [p for p in rows if p.get("category", "").lower() == g]
            rows = filtered or rows
        random.shuffle(rows)
        rows = rows[:12]

    translations = []
    for p in rows:
        images = p.get("images") or []
        source_image = images[0] if images else ""
        translations.append({
            "id": str(p.get("product_id", "")),
            "title": p.get("name", "Stylish Outfit"),
            "direction": "pakistani",
            "sourceImage": source_image,
            "vibes": p.get("occasion_tags") or ["Elegant"],
            "likes": 0,
            "brand": p.get("brand_name", ""),
            "price_pkr": p.get("price_pkr"),
            "price_gbp": p.get("price_gbp"),
            "shop_url": p.get("shop_url", ""),
        })
    return ExploreTranslationsResponse(translations=translations)


# ── User Preferences ──────────────────────────────────────────────────────────

_user_preferences: dict = {}

@app.post("/api/user/preferences", response_model=UserPreferencesResponse)
async def save_user_preferences(request: UserPreferencesRequest):
    user_id = request.user_id or "default"
    existing = _user_preferences.get(user_id, {})
    if request.gender:
        existing["gender"] = request.gender
    if request.occasions:
        existing["occasions"] = request.occasions
    if request.aesthetics:
        existing["aesthetics"] = request.aesthetics
    if request.budget:
        existing["budget"] = request.budget
    if request.color_profile:
        existing["color_profile"] = request.color_profile
    if request.saved_brands:
        existing["saved_brands"] = request.saved_brands
    existing["updated_at"] = datetime.now(timezone.utc).isoformat()
    _user_preferences[user_id] = existing

    # Persist preferences to Supabase profiles table if available
    if db and user_id != "default":
        try:
            update_data: dict = {}
            if request.gender:
                update_data["gender"] = request.gender
            if request.aesthetics or request.occasions:
                update_data["style_preferences"] = (request.aesthetics or []) + (request.occasions or [])
            if update_data:
                db.table("profiles").update(update_data).eq("id", user_id).execute()
        except Exception as e:
            print(f"[Preferences] Supabase update failed: {e}")

    gender = existing.get("gender", "").lower()
    occasions = existing.get("occasions", [])
    source = _db_get_random_products(gender=gender or None, count=20) or DEMO_PRODUCTS[:]
    if occasions:
        filtered = [p for p in source if any(o.lower() in [t.lower() for t in (p.get("occasion_tags") or [])] for o in occasions)]
        source = filtered or source
    random.shuffle(source)
    recommendations = [
        {
            "product_id": p.get("product_id"),
            "name": p.get("name"),
            "brand": p.get("brand_name"),
            "price_pkr": p.get("price_pkr"),
            "image": (p.get("images") or [""])[0],
            "occasion_tags": p.get("occasion_tags") or [],
            "match_reason": f"Matches your {', '.join(occasions[:2]) if occasions else 'style'} preference",
        }
        for p in source[:8]
    ]
    return UserPreferencesResponse(success=True, preferences=existing, recommendations=recommendations)


@app.get("/api/user/preferences/{user_id}", response_model=UserPreferencesResponse)
async def get_user_preferences(user_id: str):
    prefs = _user_preferences.get(user_id)
    if not prefs:
        return UserPreferencesResponse(success=False, preferences=None)
    return UserPreferencesResponse(success=True, preferences=prefs)


# ── Analytics Events ──────────────────────────────────────────────────────────

@app.post("/api/analytics/events")
async def ingest_analytics_events(payload: dict):
    """Accept batched analytics events from the app (fire-and-forget store)."""
    events = payload.get("events", [])
    if not events:
        return {"received": 0}
    # Persist to Supabase analytics table if available
    if db:
        try:
            rows = []
            for ev in events[:200]:  # cap at 200 per flush
                rows.append({
                    "event_name": ev.get("name", "unknown"),
                    "properties": ev.get("properties", {}),
                    "session_id": ev.get("session_id"),
                    "timestamp": ev.get("timestamp") or datetime.now(timezone.utc).isoformat(),
                })
            if rows:
                db.table("analytics_events").insert(rows).execute()
        except Exception as e:
            # Table may not exist — log and continue (non-fatal)
            print(f"[Analytics] Ingest warning: {e}")
    return {"received": len(events)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
