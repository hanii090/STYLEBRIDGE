from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from supabase import create_client, Client as SupabaseClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import base64
import asyncio
import json
import re
import math
import httpx
from io import BytesIO
from PIL import Image as PILImage
import secrets
import string
from passlib.context import CryptContext
from jose import JWTError, jwt
# Thin LLM wrapper using httpx — direct Gemini REST, no third-party SDK
class _LlmClient:
    """Async Gemini REST client with retry + model fallback."""
    MODELS = ["gemini-2.5-flash", "gemini-1.5-flash"]

    def __init__(self, api_key: str, system_message: str):
        self._key = api_key
        self._system = system_message

    async def ask(self, text: str, image_base64: Optional[str] = None) -> str:
        if not self._key:
            return '{}'
        parts: list = [{"text": text}]
        if image_base64:
            parts.append({"inline_data": {"mime_type": "image/jpeg", "data": image_base64}})
        payload = {
            "system_instruction": {"parts": [{"text": self._system}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseMimeType": "text/plain"}
        }
        last_err: Exception | None = None
        for model in self.MODELS:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self._key}"
            for attempt in range(3):
                try:
                    async with httpx.AsyncClient(timeout=90) as c:
                        r = await c.post(url, json=payload)
                        r.raise_for_status()
                        candidates = r.json().get("candidates", [])
                        if candidates:
                            return candidates[0]["content"]["parts"][0].get("text", "{}")
                        return '{}'
                except (httpx.HTTPStatusError, httpx.TimeoutException) as e:
                    last_err = e
                    if isinstance(e, httpx.HTTPStatusError) and e.response.status_code in (400, 401, 403):
                        break  # unrecoverable for this model
                    wait = 2 ** attempt
                    await asyncio.sleep(wait)
                except Exception as e:
                    last_err = e
                    break
        logging.warning(f"_LlmClient: all models failed — {last_err}")
        return '{}'

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# ── Supabase client (service role key bypasses RLS) ──────────────────────────
SUPABASE_URL = os.environ.get('SUPABASE_URL', '')
SUPABASE_SERVICE_KEY = os.environ.get('SUPABASE_SERVICE_KEY', '')

_sb_client: Optional[SupabaseClient] = None

def get_supabase() -> SupabaseClient:
    global _sb_client
    if _sb_client is None:
        if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
            raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env")
        _sb_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    return _sb_client

async def _sb(fn):
    """Run a synchronous Supabase call in a thread pool."""
    return await asyncio.to_thread(fn)

async def upload_image_to_storage(image_base64: str, path: str) -> str:
    """
    Upload a base64 JPEG to Supabase Storage bucket 'outfit-images'.
    Returns the public URL, or falls back to data URI on error.
    """
    try:
        sb = get_supabase()
        img_bytes = base64.b64decode(image_base64)
        bucket = 'outfit-images'
        # Create bucket if it doesn't exist (idempotent)
        try:
            await _sb(lambda: sb.storage.create_bucket(bucket, options={'public': True}))
        except Exception:
            pass  # bucket already exists
        await _sb(lambda: sb.storage.from_(bucket).upload(
            path,
            img_bytes,
            {'content-type': 'image/jpeg', 'upsert': 'true'},
        ))
        public_url = await _sb(lambda: sb.storage.from_(bucket).get_public_url(path))
        return public_url
    except Exception as e:
        logger.warning(f"Image upload to storage failed ({e}), using data URI")
        return f"data:image/jpeg;base64,{image_base64}"

# Get API keys
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
TOGETHER_API_KEY = os.environ.get('TOGETHER_API_KEY', '')

# JWT / Auth config
_JWT_SECRET_DEFAULT = 'change-me-in-production-please'
JWT_SECRET = os.environ.get('JWT_SECRET', _JWT_SECRET_DEFAULT)
if JWT_SECRET == _JWT_SECRET_DEFAULT:
    logger.warning(
        'JWT_SECRET is using the default insecure value. '
        'Set JWT_SECRET in your .env before going to production.'
    )
JWT_ALGORITHM = 'HS256'
JWT_EXPIRE_HOURS = 24 * 7  # 7 days

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')
security = HTTPBearer(auto_error=False)

# ── Rate limiter ────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])

# Create the main app
app = FastAPI(title="Zeba API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ── Startup validation ────────────────────────────────────────────────────────
@app.on_event('startup')
async def _startup_checks():
    logger.info("Zeba API starting up...")
    if not TOGETHER_API_KEY:
        logger.warning('TOGETHER_API_KEY is not set — Together AI (primary) disabled.')
    if not GEMINI_API_KEY:
        logger.warning('GEMINI_API_KEY is not set — Gemini (fallback) disabled.')
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        logger.error('SUPABASE_URL / SUPABASE_SERVICE_KEY not set — database will be unavailable.')

# ==================== Models ====================

class TranslatedItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str
    color: str
    brand: str
    price: float
    occasion: str

class Translation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    direction: str  # 'westernToDesi', 'desiToWestern', 'fusion'
    vibes: List[str]
    sourceImage: str
    translatedItems: List[TranslatedItem]
    culturalContext: str
    createdAt: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class AnalyzeOutfitRequest(BaseModel):
    image_base64: str
    direction: str

class AnalyzeOutfitResponse(BaseModel):
    success: bool
    translation: Translation
    product_matches: List[Dict[str, Any]] = []

class GenerateTryOnRequest(BaseModel):
    user_photo_base64: str
    outfit_description: str
    outfit_items: List[str]

class GenerateTryOnResponse(BaseModel):
    success: bool
    generated_image_base64: str
    match_assessment: str

class WardrobeItem(BaseModel):
    id: str
    name: str
    category: str
    color: str
    image: Optional[str] = None

class MixMatchRequest(BaseModel):
    wardrobe_items: List[WardrobeItem]

class MixMatchResponse(BaseModel):
    success: bool
    suggestion: str
    match_score: int
    occasion: str
    missing_piece: Optional[dict] = None

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# ── Auth models ──────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    token: str
    user: Dict[str, Any]

# ── Product match model ───────────────────────────────────────────────────────
class ProductMatchModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    brand: str
    brand_tier: int = 1
    price_gbp: Optional[float] = None
    price: str  # formatted "£35"
    color: str  # hex
    imageUrl: Optional[str] = None
    shopUrl: str
    matchTier: str  # "exact" | "closest" | "alternative"
    matchReason: Optional[str] = None
    category: Optional[str] = None
    occasion_tags: Optional[List[str]] = None

# ==================== Helper Functions ====================

def get_direction_context(direction: str) -> str:
    """Get context based on translation direction"""
    if direction == 'westernToDesi':
        return """You are translating Western fashion to South Asian (Desi) fashion.
        Identify Western garments and suggest equivalent South Asian pieces like kurtas, lehengas, 
        sherwanis, churidars, dupattas, sarees, etc. Consider the silhouette, color palette, 
        and occasion when making recommendations."""
    elif direction == 'desiToWestern':
        return """You are translating South Asian (Desi) fashion to Western fashion.
        Identify South Asian garments and suggest equivalent Western pieces like blazers, 
        dresses, trousers, skirts, etc. Maintain the elegance and color story while 
        adapting to Western silhouettes."""
    else:  # fusion
        return """You are creating a fusion outfit that blends Western and South Asian elements.
        Mix pieces from both cultures to create a modern, cross-cultural look. Think crop tops 
        with lehenga skirts, blazers with kurtas, Western silhouettes with traditional embroidery."""

# ── JWT / Auth helpers ────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.utcnow() + timedelta(hours=JWT_EXPIRE_HOURS),
        "iat": datetime.utcnow(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        return None

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Optional[Dict[str, Any]]:
    """Returns current user dict or None (routes must raise 401 themselves if required)"""
    if not credentials:
        return None
    payload = decode_token(credentials.credentials)
    if not payload:
        return None
    sb = get_supabase()
    res = await _sb(lambda: sb.table('users').select('*').eq('id', payload['sub']).maybe_single().execute())
    return res.data

async def require_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Dict[str, Any]:
    """Strict dependency — raises 401 if not authenticated"""
    user = await get_current_user(credentials)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

# ── Colour distance helper (hue ±15%) ────────────────────────────────────────

def hex_to_hsl(hex_color: str) -> tuple:
    """Convert hex colour to HSL."""
    hex_color = hex_color.lstrip('#')
    if len(hex_color) == 3:
        hex_color = ''.join(c * 2 for c in hex_color)
    r, g, b = (int(hex_color[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    cmax = max(r, g, b)
    cmin = min(r, g, b)
    delta = cmax - cmin
    l = (cmax + cmin) / 2
    s = 0 if delta == 0 else delta / (1 - abs(2 * l - 1))
    if delta == 0:
        h = 0
    elif cmax == r:
        h = 60 * (((g - b) / delta) % 6)
    elif cmax == g:
        h = 60 * ((b - r) / delta + 2)
    else:
        h = 60 * ((r - g) / delta + 4)
    return h, s, l

def colour_distance_hue(hex1: str, hex2: str) -> float:
    """Return hue distance in degrees (0–180)."""
    try:
        h1, _, _ = hex_to_hsl(hex1)
        h2, _, _ = hex_to_hsl(hex2)
        diff = abs(h1 - h2)
        return min(diff, 360 - diff)
    except Exception:
        return 999.0

# ── 3-tier product matching ───────────────────────────────────────────────────

BRAND_SHOP_URLS = {
    # Tier 1 — exact brand_ids from scraper
    "khaadi":           "https://khaadi.co.uk",
    "maria_b":          "https://mariab.pk",
    "sana_safinaz":     "https://sanasafinaz.com",
    "janan":            "https://janan.com",
    "burooj":           "https://burooj.co.uk",
    # Tier 2
    "limelight":        "https://limelight.pk",
    "beechtree":        "https://beechtree.pk",
    "alkaram":          "https://alkaramstudio.com",
    "bonanza_satrangi": "https://bonanzasatrangi.com",
    "nishat_linen":     "https://nishat.net",
    "gul_ahmed":        "https://gulahmedtextile.com",
    "rangrasiya":       "https://rangrasiya.com",
    "edenrobe":         "https://edenrobe.com",
    "cs_couture":       "https://cs-couture.com",
    # Tier 3
    "outfitters":       "https://outfitters.com.pk",
    "zellbury":         "https://zellbury.com",
    "charizma":         "https://charizmaonline.com",
    # New additions
    "kayseria":              "https://kayseria.com",
    "saya":                  "https://shopsaya.pk",
    "asim_jofa":             "https://asimjofa.com",
    "republic_womenswear":   "https://republicwomenswear.com",
    "motifz":                "https://motifz.com",
    "baroque":               "https://baroque.pk",
    # Legacy / alternate keys
    "sapphire":              "https://pk.sapphireonline.pk",
    "elan":                  "https://elan.com.pk",
    "j_junaid_jamshed":      "https://junaidjamshed.com",
}

CATEGORY_SEARCH_MAP = {
    "top": ["Tops", "Kurta", "Shirt", "Blouse", "T-Shirt"],
    "bottom": ["Bottoms", "Trousers", "Pants", "Shalwar", "Jeans", "Skirt"],
    "outerwear": ["Outerwear", "Jacket", "Coat", "Shawl", "Cardigan"],
    "dress": ["Dresses", "Suit", "Shalwar Kameez", "Co-ord"],
    "accessory": ["Accessories", "Dupatta", "Scarf", "Belt", "Bag"],
    "shoes": ["Shoes", "Footwear", "Sandals", "Heels", "Flats"],
}

def _fetch_products_by_category(cat_terms: List[str], exclude_ids: List[str]) -> List[Dict]:
    """Synchronous Supabase fetch — called via asyncio.to_thread."""
    sb = get_supabase()
    seen: set = set(exclude_ids)
    products: List[Dict] = []

    quoted_terms = ",".join(f'"{term}"' for term in cat_terms)
    or_condition = f'category.in.({quoted_terms}),subcategory.in.({quoted_terms})'

    res = sb.table('products').select('*').or_(or_condition).limit(300).execute()
    for p in (res.data or []):
        if p['id'] not in seen:
            seen.add(p['id'])
            products.append(p)
    return products


async def find_product_matches(
    garment_type: str,
    color_hex: str,
    occasion: str,
    price_tier: Optional[str] = None,
    exclude_ids: Optional[List[str]] = None,
    limit: int = 3,
) -> List[Dict]:
    """Query Supabase products for matches by category + colour proximity + occasion."""
    exclude_ids = exclude_ids or []
    cat_terms = CATEGORY_SEARCH_MAP.get(garment_type.lower(), [garment_type])
    products = await _sb(lambda: _fetch_products_by_category(cat_terms, exclude_ids))
    # Filter by occasion (Python-side)
    if occasion and occasion.lower() not in ("any", ""):
        occ = occasion.lower()
        filtered = [p for p in products if occ in (p.get('occasion_tags') or [])]
        products = filtered if filtered else products  # fallback if no match
    if not products:
        return []
    # Score by colour distance
    scored = []
    for p in products:
        p_color = p.get('color_hex') or p.get('color') or '#888888'
        dist = colour_distance_hue(color_hex, p_color)
        scored.append((dist, p))
    scored.sort(key=lambda x: x[0])
    return [p for _, p in scored[:limit]]

async def build_product_match(p: Dict, tier: str, reason: str) -> Dict:
    brand_id = p.get("brand_id", "")
    brand_homepage = BRAND_SHOP_URLS.get(brand_id, "")
    scraped_url = p.get("shop_url", "")
    # Prefer the scraped product URL → brand homepage → never empty/invalid
    shop_url = scraped_url if (scraped_url and scraped_url.startswith("http")) else brand_homepage
    if not shop_url:
        # Last resort: construct a search URL from brand name
        brand_name = p.get("brand_name", p.get("brand_id", ""))
        shop_url = f"https://www.google.com/search?q={brand_name.replace(' ', '+')}+Pakistan+fashion"
    price_pkr = p.get("price_gbp", 0)  # stored as PKR
    price_raw = p.get("price_raw", "")
    if not price_raw and price_pkr:
        price_raw = f"Rs. {int(price_pkr):,}"
    return {
        "id": p.get("id", str(uuid.uuid4())),
        "name": p.get("name", "Fashion Item"),
        "brand": p.get("brand_name", p.get("brand_id", "Unknown")),
        "brand_tier": p.get("brand_tier", 1),
        "price_gbp": price_pkr,
        "price": price_raw or "—",
        "color": p.get("color_hex") or p.get("color") or "#C9A96E",
        "imageUrl": (p.get("images") or [None])[0],
        "shopUrl": shop_url,
        "matchTier": tier,
        "matchReason": reason,
        "category": p.get("category"),
        "occasion_tags": p.get("occasion_tags", []),
    }

TIER1_BUDGET = ["khaadi", "limelight", "beechtree", "bonanza_satrangi", "alkaram", "saya", "republic_womenswear"]
TIER1_MID    = ["sapphire", "gul_ahmed", "outfitters", "rang_rasiya", "edenrobe", "zellbury", "baroque"]
TIER1_PREM   = ["sana_safinaz", "maria_b", "elan", "j_junaid_jamshed", "kayseria", "asim_jofa", "motifz"]

async def get_three_tier_matches(
    garment_type: str,
    color_hex: str,
    occasion: str,
) -> Dict[str, Any]:
    """Return dict with exact/closest/alternatives product matches."""
    # Closest — best colour+category match overall
    closest_products = await find_product_matches(garment_type, color_hex, occasion, limit=1)
    closest = None
    if closest_products:
        closest = await build_product_match(
            closest_products[0], "closest",
            f"Best colour match for {garment_type} in your palette"
        )

    # Alternatives — one from each price tier, different from closest
    used_ids = [closest_products[0]['id']] if closest_products else []
    cat_terms = CATEGORY_SEARCH_MAP.get(garment_type.lower(), [garment_type])

    def _fetch_tier(tb, ct, ui):
        sb = get_supabase()
        seen = set(ui)
        quoted_terms = ",".join(f'"{term}"' for term in ct)
        or_condition = f'category.in.({quoted_terms}),subcategory.in.({quoted_terms})'

        res = sb.table('products').select('*').in_('brand_id', tb).or_(or_condition).limit(100).execute()

        results = []
        for p in (res.data or []):
            if p['id'] not in seen:
                seen.add(p['id'])
                results.append(p)
        return results

    async def fetch_tier_async(tb):
        return await _sb(lambda: _fetch_tier(tb, cat_terms, used_ids))

    tier_results = await asyncio.gather(
        fetch_tier_async(TIER1_BUDGET),
        fetch_tier_async(TIER1_MID),
        fetch_tier_async(TIER1_PREM)
    )

    alternatives = []
    tiers_info = [
        (TIER1_BUDGET, "Budget pick"),
        (TIER1_MID, "Mid-range option"),
        (TIER1_PREM, "Premium choice")
    ]

    for candidates, (tier_brands, label) in zip(tier_results, tiers_info):
        if candidates:
            # Sort by colour distance
            scored = sorted(candidates, key=lambda p: colour_distance_hue(
                color_hex, p.get("color_hex") or p.get("color") or "#888"
            ))
            best = scored[0]
            alternatives.append(await build_product_match(best, "alternative", label))

    return {
        "exact": None,  # only populated when AI identifies exact SKU
        "closest": closest,
        "alternatives": alternatives,
    }


async def analyze_outfit_with_ai(image_base64: str, direction: str) -> Translation:
    """Use Gemini Vision to analyze outfit and generate translation"""
    
    direction_context = get_direction_context(direction)
    
    system_message = f"""You are an expert Pakistani/South Asian fashion translator AI with deep knowledge of both Western and South Asian garments, fabrics, and styling.
    {direction_context}

    Study the outfit image carefully and produce:
    1. A memorable, creative look title (3-5 words — evocative, not generic)
    2. 4-6 style vibes/adjectives that precisely capture the mood (e.g. "Ethereal", "Power Dressing", "Street Luxe", "Festive Minimal")
    3. 3-5 garment translation recommendations — each with precise colour hex, garment type, and fabric
    4. A rich 2-3 sentence cultural context explaining WHY this translation works and what it culturally represents

    COLOUR ACCURACY: Extract the DOMINANT colour from each visible garment and provide the most accurate hex code possible. Do NOT default to generic colours.

    GARMENT TYPES (choose exactly one): top, bottom, outerwear, dress, accessory, shoes
    OCCASIONS (choose exactly one): casual, work, festive, wedding, mehndi, baraat, valima, travel, date_night
    - mehndi: vibrant, colourful, semi-formal; yellows/greens/oranges; lehengas, sharara, gharara
    - baraat: heavily embellished formal; reds/maroons/golds; bridal or guest lehenga, sherwani for men
    - valima: elegant reception wear; pastels/whites/blush; formal shalwar kameez, gowns, suits
    BRANDS (only use brands from this approved list): Khaadi, Maria B, Sana Safinaz, Limelight, Beechtree, Alkaram Studio, Bonanza Satrangi, Outfitters, Janan, Burooj, Nishat Linen, Kayseria, Asim Jofa, Republic Womenswear, Baroque, Saya, Rang Rasiya, Edenrobe, Gul Ahmed

    Respond ONLY in this exact JSON format (no markdown, no code blocks):
    {{
        "title": "Look Title Here",
        "vibes": ["Vibe1", "Vibe2", "Vibe3", "Vibe4"],
        "items": [
            {{
                "name": "Specific Garment Name (e.g. Embroidered Lawn Kurta, not just 'top')",
                "type": "top",
                "color": "#B17457",
                "color_family": "warm",
                "brand": "Khaadi",
                "price_pkr": 9500,
                "occasion": "casual",
                "silhouette": "straight-cut",
                "fabric": "Lawn",
                "search_keywords": ["kurta", "embroidered", "lawn"]
            }}
        ],
        "culturalContext": "Detailed 2-3 sentence cultural context here."
    }}"""
    
    try:
        llm = _LlmClient(api_key=GEMINI_API_KEY, system_message=system_message)
        response = await llm.ask(
            text="Analyze this outfit and provide the translated look recommendations in the JSON format specified.",
            image_base64=image_base64
        )

        # Extract JSON from response (handle markdown code blocks)
        # Use non-greedy match with balanced-brace heuristic
        cleaned = re.sub(r'^```(?:json)?\s*', '', response.strip())
        cleaned = re.sub(r'\s*```$', '', cleaned.strip())
        json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', cleaned)
        if not json_match:
            json_match = re.search(r'\{[\s\S]*\}', cleaned)
        if json_match:
            data = json.loads(json_match.group())
        else:
            raise ValueError("Could not parse AI response")
        
        # Create translated items
        translated_items = []
        for item in data.get('items', []):
            price_val = item.get('price_gbp', item.get('price', 0))
            if isinstance(price_val, str):
                price_val = float(re.sub(r'[^\d.]', '', price_val) or 0)
            translated_items.append(TranslatedItem(
                id=str(uuid.uuid4()),
                name=item['name'],
                type=item.get('type', 'top'),
                color=item.get('color', '#C9A96E'),
                brand=item.get('brand', 'Khaadi'),
                price=float(price_val),
                occasion=item.get('occasion', 'casual'),
            ))

        if not translated_items:
            raise ValueError("AI returned no items — using demo fallback")

        t_id = str(uuid.uuid4())
        image_path = f"translations/{t_id}.jpg"
        image_url = await upload_image_to_storage(image_base64, image_path)

        translation = Translation(
            id=t_id,
            title=data.get('title', 'Translated Look'),
            direction=direction,
            vibes=data.get('vibes', ['Stylish']),
            sourceImage=image_url,
            translatedItems=translated_items,
            culturalContext=data.get('culturalContext', 'A beautiful cross-cultural translation.'),
            createdAt=datetime.utcnow().isoformat()
        )
        return translation

    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        desi = direction == 'westernToDesi'
        fallback_id = str(uuid.uuid4())
        fallback_image_path = f"translations/{fallback_id}.jpg"
        fallback_image_url = await upload_image_to_storage(image_base64, fallback_image_path)
        return Translation(
            id=fallback_id,
            title="Classic Style Translation",
            direction=direction,
            vibes=["Elegant", "Timeless", "Versatile"],
            sourceImage=fallback_image_url,
            translatedItems=[
                TranslatedItem(
                    id=str(uuid.uuid4()),
                    name="Embroidered Lawn Kurta" if desi else "Tailored Blazer",
                    type="top",
                    color="#B17457" if desi else "#4A4947",
                    brand="Khaadi" if desi else "Sapphire",
                    price=35.0 if desi else 45.0,
                    occasion="casual",
                ),
                TranslatedItem(
                    id=str(uuid.uuid4()),
                    name="Straight Shalwar" if desi else "Wide-Leg Trousers",
                    type="bottom",
                    color="#D8D2C2",
                    brand="Sapphire" if desi else "Khaadi",
                    price=22.0,
                    occasion="casual",
                ),
            ],
            culturalContext="This translation captures the essence of cross-cultural fashion.",
            createdAt=datetime.utcnow().isoformat(),
        )

def _resize_base64_image(b64: str, max_dim: int = 1024, quality: int = 80) -> str:
    """Resize a base64 JPEG/PNG to max_dim on longest side, return base64 JPEG."""
    try:
        img_bytes = base64.b64decode(b64)
        img = PILImage.open(BytesIO(img_bytes))
        if img.mode == 'RGBA':
            img = img.convert('RGB')
        w, h = img.size
        if max(w, h) > max_dim:
            ratio = max_dim / max(w, h)
            img = img.resize((int(w * ratio), int(h * ratio)), PILImage.LANCZOS)
        buf = BytesIO()
        img.save(buf, format='JPEG', quality=quality)
        return base64.b64encode(buf.getvalue()).decode('utf-8')
    except Exception as e:
        logger.warning(f"Image resize failed: {e}, using original")
        return b64


async def _together_image_edit(
    parts: list,
    prompt: str,
    max_retries: int = 2,
) -> Optional[str]:
    """Call Together AI (google/gemini-3-pro-image) for image generation; return base64 or None."""
    if not TOGETHER_API_KEY:
        logger.warning("TOGETHER_API_KEY not set — skipping Together AI")
        return None

    # Build message content with text + images
    content: list = [{"type": "text", "text": prompt}]
    for p in parts:
        if "inline_data" in p:
            mime = p["inline_data"].get("mime_type", "image/jpeg")
            data = p["inline_data"]["data"]
            content.append({
                "type": "image_url",
                "image_url": {"url": f"data:{mime};base64,{data}"},
            })

    payload = {
        "model": "google/gemini-3-pro-image",
        "messages": [{"role": "user", "content": content}],
        "max_tokens": 4096,
    }
    headers = {
        "Authorization": f"Bearer {TOGETHER_API_KEY}",
        "Content-Type": "application/json",
    }

    for attempt in range(max_retries + 1):
        try:
            async with httpx.AsyncClient(timeout=180) as c:
                r = await c.post(
                    "https://api.together.xyz/v1/chat/completions",
                    json=payload,
                    headers=headers,
                )
                if r.status_code == 429:
                    logger.warning(f"Together AI rate limited, attempt {attempt + 1}")
                    await asyncio.sleep(3 * (attempt + 1))
                    continue
                r.raise_for_status()
                resp = r.json()
                choices = resp.get("choices", [])
                if not choices:
                    logger.warning("Together AI: no choices in response")
                    continue
                msg = choices[0].get("message", {})
                # Check for inline image data in content
                msg_content = msg.get("content", "")
                if isinstance(msg_content, list):
                    for block in msg_content:
                        if isinstance(block, dict):
                            if block.get("type") == "image_url":
                                url_data = block.get("image_url", {}).get("url", "")
                                if url_data.startswith("data:"):
                                    return url_data.split(",", 1)[1] if "," in url_data else None
                            elif "image" in block.get("type", ""):
                                b64 = block.get("data") or block.get("image", {}).get("data")
                                if b64:
                                    return b64
                # If content is a URL to a generated image
                if isinstance(msg_content, str) and msg_content.startswith("http"):
                    try:
                        async with httpx.AsyncClient(timeout=30) as dl:
                            img_r = await dl.get(msg_content)
                            img_r.raise_for_status()
                            return base64.b64encode(img_r.content).decode("utf-8")
                    except Exception as dl_e:
                        logger.warning(f"Together AI: could not download image: {dl_e}")
                logger.warning(f"Together AI: no image found in response")
        except httpx.TimeoutException:
            logger.warning(f"Together AI timeout attempt {attempt + 1}/{max_retries + 1}")
        except Exception as e:
            logger.warning(f"Together AI attempt {attempt + 1}/{max_retries + 1} error: {e}")
        if attempt < max_retries:
            await asyncio.sleep(2 * (attempt + 1))
    logger.warning("All Together AI attempts failed")
    return None


# Gemini models to try for image generation, in order of preference
_GEMINI_IMAGE_MODELS = [
    "gemini-2.0-flash-exp",
    "gemini-2.0-flash-preview-image-generation",
]

async def _gemini_image_edit(
    parts: list,
    prompt: str,
    max_retries: int = 2,
) -> Optional[str]:
    """Call Gemini image-generation model; return base64 PNG or None."""
    if not GEMINI_API_KEY:
        logger.error("GEMINI_API_KEY not set — cannot generate image")
        return None

    for model in _GEMINI_IMAGE_MODELS:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_API_KEY}"
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}] + parts}],
            "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]},
        }
        for attempt in range(max_retries + 1):
            try:
                async with httpx.AsyncClient(timeout=180) as c:
                    r = await c.post(url, json=payload)
                    if r.status_code == 429:
                        logger.warning(f"Gemini [{model}] rate limited, attempt {attempt + 1}")
                        await asyncio.sleep(3 * (attempt + 1))
                        continue
                    if r.status_code in (400, 404):
                        logger.warning(f"Gemini [{model}] returned {r.status_code}, trying next model")
                        break  # try next model
                    r.raise_for_status()
                    resp_json = r.json()
                    candidates = resp_json.get("candidates", [])
                    if not candidates:
                        logger.warning(f"Gemini [{model}] no candidates: {resp_json.get('error', resp_json.get('promptFeedback', 'unknown'))}")
                        continue
                    found_text = None
                    for part in candidates[0].get("content", {}).get("parts", []):
                        if "inline_data" in part:
                            logger.info(f"Gemini [{model}] returned image successfully")
                            return part["inline_data"]["data"]
                        if "text" in part:
                            found_text = part["text"][:200]
                    if found_text:
                        logger.warning(f"Gemini [{model}] returned text instead of image: {found_text}")
                    else:
                        logger.warning(f"Gemini [{model}] no image or text in response parts")
            except httpx.TimeoutException:
                logger.warning(f"Gemini [{model}] timeout attempt {attempt + 1}/{max_retries + 1}")
            except Exception as e:
                logger.warning(f"Gemini [{model}] attempt {attempt + 1}/{max_retries + 1} error: {e}")
            if attempt < max_retries:
                await asyncio.sleep(2 * (attempt + 1))
        logger.warning(f"Gemini [{model}] exhausted retries, trying next model...")
    logger.error("All Gemini image generation models/attempts failed")
    return None


async def _generate_image_with_fallback(parts: list, prompt: str) -> Optional[str]:
    """Try Gemini first (primary), then Together AI (fallback) for image generation."""
    # Primary: Gemini (reliable key)
    result = await _gemini_image_edit(parts, prompt)
    if result:
        logger.info("Image generated via Gemini (primary)")
        return result
    # Fallback: Together AI
    logger.info("Gemini failed, falling back to Together AI")
    result = await _together_image_edit(parts, prompt)
    if result:
        logger.info("Image generated via Together AI (fallback)")
    return result


async def generate_tryon_image(user_photo_base64: str, outfit_description: str) -> tuple:
    """Generate virtual try-on using Together AI (primary) + Gemini (fallback)."""
    try:
        prompt = (
            f"Show this exact person wearing the following outfit: {outfit_description}. "
            "IMPORTANT: Keep the person's face, hair, skin tone, body shape, and ALL physical features "
            "completely unchanged and identical to the original photo. "
            "Only replace the clothing with the described outfit. "
            "The result must look photorealistic and natural."
        )
        parts = [{"inline_data": {"mime_type": "image/jpeg", "data": user_photo_base64}}]
        generated = await _generate_image_with_fallback(parts, prompt)
        assessment = "This outfit complements you beautifully! The fit and colour work perfectly with your features."
        return generated, assessment
    except Exception as e:
        logger.error(f"Try-on generation error: {str(e)}")
        return None, "This outfit would look great on you! The colors and silhouette are well-suited to your style."


async def generate_tryon_from_outfit_image(
    user_photo_base64: str,
    outfit_image_base64: str,
) -> tuple:
    """Generate virtual try-on from a reference outfit image using Together AI (primary) + Gemini (fallback)."""
    try:
        # Resize images — 1024px for quality, 80% JPEG for payload size
        user_b64 = await asyncio.to_thread(_resize_base64_image, user_photo_base64, 1024, 80)
        outfit_b64 = await asyncio.to_thread(_resize_base64_image, outfit_image_base64, 1024, 80)
        user_kb = len(user_b64) // 1024
        outfit_kb = len(outfit_b64) // 1024
        logger.info(f"Try-on images resized: user={user_kb}KB, outfit={outfit_kb}KB")

        # Warn if images are very large (>2MB each) — may cause API timeouts
        if user_kb > 2048 or outfit_kb > 2048:
            logger.warning(f"Large images detected — user={user_kb}KB, outfit={outfit_kb}KB. May cause timeouts.")

        prompt = (
            "Generate a photorealistic image of the person from IMAGE 1 wearing the exact "
            "clothing from IMAGE 2. Keep the person's face, hair, skin tone, body shape, "
            "and pose identical. Only replace the clothes. Keep the same background. "
            "The result must look like a real photograph with natural lighting and shadows. "
            "Output a single high-quality image only — no text, no watermarks, no side-by-side."
        )
        parts = [
            {"inline_data": {"mime_type": "image/jpeg", "data": user_b64}},
            {"inline_data": {"mime_type": "image/jpeg", "data": outfit_b64}},
        ]
        logger.info("Starting image generation with primary (Gemini) + fallback (Together AI)...")
        generated = await _generate_image_with_fallback(parts, prompt)
        if generated:
            logger.info(f"Try-on image generated successfully ({len(generated)//1024}KB)")
            assessment = "Here's how you'd look in that outfit! Your features are preserved perfectly."
        else:
            logger.error("Both Together AI and Gemini failed to generate try-on image")
            assessment = "We couldn't generate the try-on image this time. Please try again with clearer photos."
        return generated, assessment
    except Exception as e:
        logger.error(f"Outfit-image try-on error: {type(e).__name__}: {str(e)}", exc_info=True)
        return None, "Try-on generation encountered an error. Please try again."

# ==================== API Routes ====================

@api_router.get("/")
async def root():
    return {"message": "Zeba API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    db_ok = False
    try:
        sb = get_supabase()
        await _sb(lambda: sb.table('users').select('id').limit(1).execute())
        db_ok = True
    except Exception:
        pass
    gemini_ok = bool(GEMINI_API_KEY and len(GEMINI_API_KEY) > 10)
    together_ok = bool(TOGETHER_API_KEY and len(TOGETHER_API_KEY) > 10)
    return {
        "status": "healthy" if db_ok else "degraded",
        "timestamp": datetime.utcnow().isoformat(),
        "db": "supabase_connected" if db_ok else "unavailable",
        "together_key": "configured" if together_ok else "missing",
        "gemini_key": "configured" if gemini_ok else "missing",
    }

# ==================== Auth Routes ====================

@api_router.post("/auth/register")
@limiter.limit("5/minute")
async def register(request: Request, body: RegisterRequest):
    """Register a new user via Supabase Auth (sends confirmation email automatically)"""
    sb = get_supabase()
    # Check if user already exists in our users table
    existing = await _sb(lambda: sb.table('users').select('id').eq('email', body.email.lower()).limit(1).execute())
    if existing and existing.data and len(existing.data) > 0:
        raise HTTPException(status_code=400, detail="Email already registered")
    try:
        # Sign up via Supabase Auth — sends confirmation email automatically
        auth_res = await _sb(lambda: sb.auth.sign_up({
            "email": body.email.lower(),
            "password": body.password,
            "options": {"data": {"name": body.name}}
        }))
        if hasattr(auth_res, 'user') and auth_res.user:
            auth_user = auth_res.user
            user_id = str(auth_user.id)
        else:
            # Fallback: generate our own ID if Supabase Auth response is unexpected
            user_id = str(uuid.uuid4())
    except Exception as e:
        logger.error(f"Supabase Auth sign_up failed: {e}")
        # Fallback to custom registration if Supabase Auth is not configured
        user_id = str(uuid.uuid4())

    now = datetime.utcnow().isoformat()
    user_doc = {
        "id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "password_hash": hash_password(body.password),
        "style_preferences": [],
        "size": None,
        "member_since": now,
        "email_confirmed": False,
    }
    await _sb(lambda: sb.table('users').insert(user_doc).execute())
    # Return a response indicating email confirmation is needed
    return {
        "requires_confirmation": True,
        "email": body.email.lower(),
        "message": "Please check your email to confirm your account before logging in.",
        "user_id": user_id,
    }


@api_router.post("/auth/login", response_model=TokenResponse)
@limiter.limit("10/minute")
async def login(request: Request, body: LoginRequest):
    """Login with email + password — verifies via Supabase Auth or custom fallback"""
    sb = get_supabase()
    # Try Supabase Auth sign_in first (validates email confirmation)
    try:
        auth_res = await _sb(lambda: sb.auth.sign_in_with_password({
            "email": body.email.lower(),
            "password": body.password,
        }))
        if hasattr(auth_res, 'user') and auth_res.user:
            auth_user = auth_res.user
            if auth_user.email_confirmed_at is None:
                raise HTTPException(status_code=403, detail="Please confirm your email before logging in. Check your inbox for a verification link.")
            # Mark email as confirmed in our users table
            await _sb(lambda: sb.table('users').update({"email_confirmed": True}).eq('email', body.email.lower()).execute())
    except HTTPException:
        raise
    except Exception as e:
        logger.warning(f"Supabase Auth sign_in failed ({e}), falling back to custom auth")
        # Fallback: verify password against our users table
        res = await _sb(lambda: sb.table('users').select('*').eq('email', body.email.lower()).limit(1).execute())
        user = res.data[0] if res and res.data and len(res.data) > 0 else None
        if not user or not verify_password(body.password, user.get("password_hash", "")):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = create_token(user["id"], user["email"])
        safe_user = {k: v for k, v in user.items() if k != "password_hash"}
        return TokenResponse(token=token, user=safe_user)

    # Supabase Auth succeeded — get user from our table
    res = await _sb(lambda: sb.table('users').select('*').eq('email', body.email.lower()).limit(1).execute())
    user = res.data[0] if res and res.data and len(res.data) > 0 else None
    if not user:
        raise HTTPException(status_code=401, detail="Account not found. Please register first.")
    token = create_token(user["id"], user["email"])
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return TokenResponse(token=token, user=safe_user)


@api_router.get("/auth/me")
async def get_me(current_user: Dict = Depends(require_user)):
    """Return current authenticated user"""
    safe = {k: v for k, v in current_user.items() if k != "password_hash"}
    return {"user": safe}


@api_router.patch("/auth/profile")
async def update_profile(updates: Dict[str, Any], current_user: Dict = Depends(require_user)):
    """Update user profile fields (name, size, style_preferences, etc.)"""
    allowed = {"name", "size", "style_preferences", "style_archetypes", "occasions",
                "budget_range", "preferred_brands", "color_profile", "style_profile"}
    filtered = {k: v for k, v in updates.items() if k in allowed}
    sb = get_supabase()
    uid = current_user["id"]
    await _sb(lambda: sb.table('users').update(filtered).eq('id', uid).execute())
    res = await _sb(lambda: sb.table('users').select('*').eq('id', uid).maybe_single().execute())
    updated = res.data or {}
    return {"user": {k: v for k, v in updated.items() if k != "password_hash"}}


# ==================== Subscription Routes ====================

class SaveSubscriptionRequest(BaseModel):
    plan_id: str
    status: str = "active"
    platform: str = "ios"
    product_identifier: Optional[str] = None
    expires_at: Optional[str] = None

@api_router.post("/subscriptions/save")
async def save_subscription(
    request: Request,
    body: SaveSubscriptionRequest,
    current_user: Dict = Depends(require_user),
):
    """Save or update subscription status in Supabase"""
    try:
        sb = get_supabase()
        uid = current_user["id"]
        now = datetime.utcnow().isoformat()
        doc = {
            "user_id": uid,
            "plan_id": body.plan_id,
            "status": body.status,
            "platform": body.platform,
            "product_identifier": body.product_identifier,
            "purchased_at": now,
            "expires_at": body.expires_at,
            "updated_at": now,
        }
        # Upsert: if user already has a subscription row, update it
        existing = await _sb(lambda: sb.table('subscriptions').select('id').eq('user_id', uid).limit(1).execute())
        if existing and existing.data and len(existing.data) > 0:
            await _sb(lambda: sb.table('subscriptions').update(doc).eq('user_id', uid).execute())
        else:
            doc["id"] = str(uuid.uuid4())
            await _sb(lambda: sb.table('subscriptions').insert(doc).execute())

        # Also update user record with is_pro flag
        await _sb(lambda: sb.table('users').update({"is_pro": True, "subscription_plan": body.plan_id}).eq('id', uid).execute())

        return {"success": True, "subscription": doc}
    except Exception as e:
        logger.error(f"Save subscription error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/subscriptions/status")
async def get_subscription_status(
    request: Request,
    current_user: Dict = Depends(require_user),
):
    """Get current user subscription status"""
    try:
        sb = get_supabase()
        uid = current_user["id"]
        res = await _sb(lambda: sb.table('subscriptions').select('*').eq('user_id', uid).limit(1).execute())
        sub = res.data[0] if res and res.data and len(res.data) > 0 else None
        return {"success": True, "subscription": sub, "is_pro": sub is not None and sub.get("status") == "active"}
    except Exception as e:
        logger.error(f"Get subscription error: {e}")
        return {"success": True, "subscription": None, "is_pro": False}


# ==================== Credits & Usage Routes ====================

FREE_MONTHLY_LIMIT = 5  # free tier: 5 try-ons per calendar month

@api_router.get("/credits/balance")
async def get_credits_balance(
    request: Request,
    current_user: Dict = Depends(require_user),
):
    """Get current user's credit balance and monthly usage."""
    try:
        sb = get_supabase()
        uid = current_user["id"]
        # Get credit balance from users table (default 0)
        user_res = await _sb(lambda: sb.table('users').select('tryon_credits').eq('id', uid).limit(1).execute())
        credits = 0
        if user_res and user_res.data and len(user_res.data) > 0:
            credits = user_res.data[0].get('tryon_credits', 0) or 0
        # Count this month's usage
        month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
        usage_res = await _sb(lambda: sb.table('tryon_usage').select('id', count='exact').eq('user_id', uid).gte('created_at', month_start).execute())
        monthly_used = usage_res.count if usage_res and hasattr(usage_res, 'count') and usage_res.count is not None else (len(usage_res.data) if usage_res and usage_res.data else 0)
        return {"success": True, "credits": credits, "monthly_used": monthly_used, "free_limit": FREE_MONTHLY_LIMIT}
    except Exception as e:
        logger.error(f"Get credits balance error: {e}")
        return {"success": True, "credits": 0, "monthly_used": 0, "free_limit": FREE_MONTHLY_LIMIT}


class AddCreditsRequest(BaseModel):
    amount: int = Field(ge=1, le=1000)
    source: str = "iap"  # iap, promo, admin

@api_router.post("/credits/add")
async def add_credits(
    request: Request,
    body: AddCreditsRequest,
    current_user: Dict = Depends(require_user),
):
    """Add credits to user's balance (after IAP purchase)."""
    try:
        sb = get_supabase()
        uid = current_user["id"]
        # Get current balance
        user_res = await _sb(lambda: sb.table('users').select('tryon_credits').eq('id', uid).limit(1).execute())
        current = 0
        if user_res and user_res.data and len(user_res.data) > 0:
            current = user_res.data[0].get('tryon_credits', 0) or 0
        new_balance = current + body.amount
        await _sb(lambda: sb.table('users').update({'tryon_credits': new_balance}).eq('id', uid).execute())
        logger.info(f"Credits added: user={uid}, amount={body.amount}, source={body.source}, new_balance={new_balance}")
        return {"success": True, "credits": new_balance}
    except Exception as e:
        logger.error(f"Add credits error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/credits/use")
async def use_credit(
    request: Request,
    current_user: Dict = Depends(require_user),
):
    """Record a try-on usage. Deducts from free monthly allowance first, then credits."""
    try:
        sb = get_supabase()
        uid = current_user["id"]
        now = datetime.utcnow()

        # Check if user is pro (unlimited)
        sub_res = await _sb(lambda: sb.table('subscriptions').select('status').eq('user_id', uid).limit(1).execute())
        is_pro = sub_res and sub_res.data and len(sub_res.data) > 0 and sub_res.data[0].get('status') == 'active'

        if not is_pro:
            # Count this month's usage
            month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
            usage_res = await _sb(lambda: sb.table('tryon_usage').select('id', count='exact').eq('user_id', uid).gte('created_at', month_start).execute())
            monthly_used = usage_res.count if usage_res and hasattr(usage_res, 'count') and usage_res.count is not None else (len(usage_res.data) if usage_res and usage_res.data else 0)

            if monthly_used >= FREE_MONTHLY_LIMIT:
                # Check credits
                user_res = await _sb(lambda: sb.table('users').select('tryon_credits').eq('id', uid).limit(1).execute())
                credits = 0
                if user_res and user_res.data and len(user_res.data) > 0:
                    credits = user_res.data[0].get('tryon_credits', 0) or 0
                if credits <= 0:
                    raise HTTPException(status_code=403, detail="No try-ons remaining. Upgrade to Pro or buy a credits pack.")
                # Deduct credit
                await _sb(lambda: sb.table('users').update({'tryon_credits': credits - 1}).eq('id', uid).execute())

        # Record usage
        usage_doc = {
            "id": str(uuid.uuid4()),
            "user_id": uid,
            "created_at": now.isoformat(),
        }
        await _sb(lambda: sb.table('tryon_usage').insert(usage_doc).execute())
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Use credit error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Translate Routes ====================

@api_router.post("/translate/analyze")
@limiter.limit("10/minute")
async def analyze_outfit(
    request: Request,
    body: AnalyzeOutfitRequest,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Analyze an outfit image and generate a cross-cultural translation with 3-tier product matches"""
    try:
        logger.info(f"Analyzing outfit with direction: {body.direction}")

        translation = await analyze_outfit_with_ai(body.image_base64, body.direction)

        # Build 3-tier product matches for each translated item concurrently
        match_tasks = []
        for item in translation.translatedItems:
            match_tasks.append(get_three_tier_matches(
                garment_type=item.type,
                color_hex=item.color,
                occasion=item.occasion,
            ))

        results = await asyncio.gather(*match_tasks)

        all_matches: List[Dict] = []
        for matches in results:
            if matches.get("closest"):
                all_matches.append(matches["closest"])
            all_matches.extend(matches.get("alternatives", []))

        # Save to database — map camelCase model fields → snake_case column names
        t = translation.dict()
        db_doc = {
            "id":               t["id"],
            "user_id":          current_user["id"] if current_user else None,  # type: ignore[index]
            "title":            t["title"],
            "direction":        t["direction"],
            "vibes":            t["vibes"],
            "source_image":     t["sourceImage"],
            "translated_items": [i for i in t["translatedItems"]],
            "cultural_context": t["culturalContext"],
            "created_at":       t["createdAt"],
            "product_matches":  all_matches,
        }
        sb = get_supabase()
        await _sb(lambda: sb.table('translations').insert(db_doc).execute())

        return {
            "success": True,
            "translation": translation.dict(),
            "product_matches": all_matches,
        }

    except Exception as e:
        logger.error(f"Analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Try-on endpoints
@api_router.post("/tryon/generate", response_model=GenerateTryOnResponse)
@limiter.limit("5/minute")
async def generate_tryon(request: Request, body: GenerateTryOnRequest):
    """Generate a virtual try-on image"""
    try:
        logger.info("Generating try-on image")

        generated_image, match_assessment = await generate_tryon_image(
            body.user_photo_base64,
            body.outfit_description
        )
        
        if generated_image:
            return GenerateTryOnResponse(
                success=True,
                generated_image_base64=generated_image,
                match_assessment=match_assessment
            )
        else:
            return GenerateTryOnResponse(
                success=True,
                generated_image_base64="",  # Empty means use placeholder in frontend
                match_assessment=match_assessment
            )
            
    except Exception as e:
        logger.error(f"Try-on error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


MAX_BASE64_SIZE = 10 * 1024 * 1024  # 10 MB limit per image

class GenerateTryOnFromImageRequest(BaseModel):
    user_photo_base64: str
    outfit_image_base64: str


@api_router.post("/tryon/generate-from-image")
@limiter.limit("5/minute")
async def generate_tryon_from_image_endpoint(
    request: Request,
    body: GenerateTryOnFromImageRequest,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Generate virtual try-on from a reference outfit photo (e.g. social media screenshot)."""
    try:
        # Validate payload size
        if len(body.user_photo_base64) > MAX_BASE64_SIZE:
            raise HTTPException(status_code=413, detail="User photo too large (max 10 MB)")
        if len(body.outfit_image_base64) > MAX_BASE64_SIZE:
            raise HTTPException(status_code=413, detail="Outfit photo too large (max 10 MB)")
        # Strip data URI prefix if present
        user_b64 = body.user_photo_base64
        if "," in user_b64:
            user_b64 = user_b64.split(",", 1)[1]
        outfit_b64 = body.outfit_image_base64
        if "," in outfit_b64:
            outfit_b64 = outfit_b64.split(",", 1)[1]

        generated_image, match_assessment = await generate_tryon_from_outfit_image(
            user_b64, outfit_b64
        )
        return {
            "success": True,
            "generated_image_base64": generated_image or "",
            "match_assessment": match_assessment,
        }
    except Exception as e:
        logger.error(f"Generate-from-image try-on error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# Wardrobe endpoints
@api_router.post("/wardrobe/mix-match", response_model=MixMatchResponse)
async def mix_match_wardrobe(request: MixMatchRequest):
    """Get AI suggestions for mixing wardrobe items"""
    try:
        items_desc = ", ".join([f"{item.name} ({item.category}, {item.color})" for item in request.wardrobe_items])
        
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are a fashion stylist AI. Analyze wardrobe items and suggest how to combine them into an outfit.
            Respond in JSON format:
            {
                "suggestion": "Styling suggestion text",
                "match_score": 85,
                "occasion": "Occasion name",
                "missing_piece": {"name": "item name", "type": "type", "color": "#hexcode"} or null
            }"""
        )
        response = await llm.ask(
            text=f"Analyze these wardrobe items and suggest an outfit combination: {items_desc}"
        )

        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            return MixMatchResponse(
                success=True,
                suggestion=data.get('suggestion', 'These items work well together!'),
                match_score=data.get('match_score', 75),
                occasion=data.get('occasion', 'Casual'),
                missing_piece=data.get('missing_piece')
            )
        
        return MixMatchResponse(
            success=True,
            suggestion="These items create a balanced, stylish look!",
            match_score=78,
            occasion="Casual Chic",
            missing_piece=None
        )
        
    except Exception as e:
        logger.error(f"Mix-match error: {str(e)}")
        return MixMatchResponse(
            success=True,
            suggestion="These items can be combined for a stylish look!",
            match_score=75,
            occasion="Versatile",
            missing_piece=None
        )

# ==================== Translation CRUD ====================

@api_router.post("/translations/save")
async def save_translation(
    translation: Translation,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Save a translation to user's collection"""
    doc = translation.dict()
    doc["user_id"] = current_user["id"] if current_user else None
    doc["saved_at"] = datetime.utcnow().isoformat()
    sb = get_supabase()
    await _sb(lambda: sb.table('saved_translations').upsert(doc).execute())
    return {"success": True, "id": translation.id}


@api_router.get("/translations/saved")
async def get_saved_translations(
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Get user's saved translations"""
    sb = get_supabase()
    if current_user:
        uid = current_user["id"]
        res = await _sb(lambda: sb.table('saved_translations').select('*').eq('user_id', uid).order('saved_at', desc=True).limit(100).execute())
    else:
        res = await _sb(lambda: sb.table('saved_translations').select('*').order('saved_at', desc=True).limit(100).execute())
    return {"translations": res.data or []}


@api_router.get("/translations/recent")
async def get_recent_translations(
    limit: int = 10,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Get user's recent translations (includes product_matches)"""
    sb = get_supabase()
    if current_user:
        uid = current_user["id"]
        res = await _sb(lambda: sb.table('translations').select('*').eq('user_id', uid).order('created_at', desc=True).limit(limit).execute())
    else:
        res = await _sb(lambda: sb.table('translations').select('*').order('created_at', desc=True).limit(limit).execute())
    return {"translations": res.data or []}


@api_router.get("/translations/explore")
async def get_explore_translations(category: Optional[str] = None):
    """Get public translations for explore feed"""
    sb = get_supabase()
    res = await _sb(lambda: sb.table('translations').select('*').order('created_at', desc=True).limit(50).execute())
    translations = res.data or []
    # Python-side category filter on JSONB vibes array
    if category and category != 'All':
        translations = [t for t in translations if category in (t.get('vibes') or [])]
    return {"translations": translations}


@api_router.delete("/translations/{translation_id}")
async def delete_translation(
    translation_id: str,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Delete a saved translation"""
    sb = get_supabase()
    tid = translation_id
    if current_user:
        uid = current_user["id"]
        await _sb(lambda: sb.table('saved_translations').delete().eq('id', tid).eq('user_id', uid).execute())
    else:
        await _sb(lambda: sb.table('saved_translations').delete().eq('id', tid).execute())
    return {"success": True}

# ==================== New Feature Routes ====================

# --- Wardrobe metadata extraction ---
class WardrobeMetadataRequest(BaseModel):
    image_base64: str

@api_router.post("/wardrobe/extract-metadata")
async def extract_wardrobe_metadata(request: WardrobeMetadataRequest):
    """AI extracts garment metadata from photo for AddItemFlow"""
    try:
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are a garment recognition AI. Analyse the clothing item in the image and return JSON metadata.
            Respond ONLY in this JSON format:
            {
                "name": "Item name",
                "category": "Tops|Bottoms|Outerwear|Shoes|Accessories",
                "subcategory": "e.g. Kurta, T-Shirt, Jeans",
                "primary_color": "#hexcode",
                "color_name": "Colour name",
                "pattern": "Solid|Striped|Floral|Geometric|Embroidered|Printed|Checkered",
                "fabric": "Cotton|Silk|Lawn|Chiffon|Linen|Denim|Wool|Synthetic",
                "formality": 3,
                "brand": "Brand name or empty string",
                "tags": ["tag1", "tag2"]
            }
            formality is 1-5 where 1=very casual, 5=very formal."""
        )
        response = await llm.ask(
            text="Analyse this garment and return its metadata as JSON.",
            image_base64=request.image_base64
        )

        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            metadata = json.loads(json_match.group())
            return {"success": True, "metadata": metadata}
        raise ValueError("No JSON in response")
    except Exception as e:
        logger.error(f"Wardrobe metadata error: {str(e)}")
        return {"success": True, "metadata": {
            "name": "Garment", "category": "Tops", "subcategory": "Kurta",
            "primary_color": "#C9A96E", "color_name": "Warm Gold", "pattern": "Solid",
            "fabric": "Cotton", "formality": 2, "brand": "", "tags": ["casual", "everyday"]
        }}


# --- Outfit generation ---
class OutfitAnchorItem(BaseModel):
    category: str
    color: str
    pattern: Optional[str] = None
    formality: Optional[int] = None

class WardrobeSummaryItem(BaseModel):
    category: str
    color: str
    brand: Optional[str] = None

class GenerateOutfitRequest(BaseModel):
    occasion: str
    mood: str
    anchor_item: Optional[OutfitAnchorItem] = None
    wardrobe_summary: Optional[List[WardrobeSummaryItem]] = None

@api_router.post("/outfits/generate")
async def generate_outfit(request: GenerateOutfitRequest):
    """Generate a complete outfit with product recommendations"""
    try:
        anchor_desc = ""
        if request.anchor_item:
            anchor_desc = f"Build around: {request.anchor_item.category} in {request.anchor_item.color}."
        wardrobe_desc = ""
        if request.wardrobe_summary:
            pieces = [f"{i.category}({i.color})" for i in request.wardrobe_summary[:10]]
            wardrobe_desc = f"User owns: {', '.join(pieces)}."

        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are a world-class Pakistani/South Asian fashion stylist AI.
            Generate complete, cohesive outfit recommendations that feel curated and editorial.

            AVAILABLE BRANDS (ONLY use brands from this list):
            - Luxury: Asim Jofa, Kayseria, Baroque
            - Premium: Maria B, Sana Safinaz, Janan, Burooj
            - Mid-range: Khaadi, Limelight, Alkaram Studio, Nishat Linen, Republic Womenswear, Saya
            - Budget: Beechtree, Bonanza Satrangi, Outfitters, Rang Rasiya, Edenrobe, Gul Ahmed
            - Men's brands: Outfitters, Bonanza Satrangi, Gul Ahmed, Khaadi (for men's kurta), J. (Junaid Jamshed)

            SHOP URLS (use these exact base URLs):
            Maria B: https://mariab.pk
            Sana Safinaz: https://sanasafinaz.com
            Janan: https://janan.com
            Burooj: https://burooj.co.uk
            Kayseria: https://kayseria.com
            Asim Jofa: https://asimjofa.com
            Baroque: https://baroque.pk
            Limelight: https://limelight.pk
            Alkaram Studio: https://alkaramstudio.com
            Nishat Linen: https://nishat.net
            Beechtree: https://beechtree.pk
            Bonanza Satrangi: https://bonanzasatrangi.com
            Republic Womenswear: https://republicwomenswear.com
            Saya: https://shopsaya.pk
            Outfitters: https://outfitters.com.pk

            RULES:
            - Recommend 3-4 products that form a COMPLETE, wearable outfit together
            - Colours must be harmonious — provide exact hex codes
            - Prices must be realistic for the brand tier IN PKR: budget Rs. 2,000-8,000, mid Rs. 8,000-20,000, premium Rs. 20,000-60,000
            - matchTier: "closest" for statement pieces, "alternative" for supporting items
            - Write style_notes as an editorial stylist would — evocative and specific

            Respond ONLY in this exact JSON (no markdown):
            {
                "style_notes": "2-3 sentence editorial description of the complete look",
                "score": 85,
                "products": [
                    {
                        "id": "",
                        "name": "Specific product name (e.g. 'Embroidered Chiffon Kurta' not just 'kurta')",
                        "brand": "Brand Name",
                        "price": "Rs. X,XXX",
                        "color": "#hexcode",
                        "imageUrl": null,
                        "shopUrl": "https://exact-brand-url.com",
                        "matchTier": "closest",
                        "matchReason": "Specific reason this piece works for the occasion and mood",
                        "category": "Tops|Bottoms|Dresses|Accessories|Shoes"
                    }
                ]
            }"""
        )
        response = await llm.ask(
            text=f"Generate a {request.mood} {request.occasion} outfit. {anchor_desc} {wardrobe_desc} Focus on a coherent, complete look with pieces that work together harmoniously."
        )

        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            products = data.get("products", [])
            # Ensure all product ids are set
            for p in products:
                if not p.get("id"):
                    p["id"] = str(uuid.uuid4())

            # Gather products that need an image
            needs_image = [p for p in products if not p.get("imageUrl")]
            if needs_image:
                sb = get_supabase()

                async def fetch_image_for_product(prod):
                    bg = prod.get("brand", "").lower().replace(" ", "_").replace(".", "")
                    if bg:
                        bres = await _sb(lambda: sb.table('products').select('images').ilike('brand_id', f'%{bg}%').limit(1).execute())
                        if bres.data and bres.data[0].get('images'):
                            imgs = bres.data[0]['images']
                            prod['imageUrl'] = imgs[0] if isinstance(imgs, list) else imgs

                # Execute all image fetches concurrently to eliminate N+1 latency
                await asyncio.gather(*(fetch_image_for_product(p) for p in needs_image))

            return {"success": True, "outfit": {
                "id": str(uuid.uuid4()),
                "occasion": request.occasion,
                "mood": request.mood,
                "items": [],
                "products": products,
                "score": data.get("score", 78),
                "style_notes": data.get("style_notes", ""),
                "generated_at": datetime.utcnow().isoformat()
            }}
        raise ValueError("No JSON in response")
    except Exception as e:
        logger.error(f"Outfit generation error: {str(e)}")
        # Return minimal error-state — no fake demo products
        return {"success": False, "error": str(e), "outfit": None}


# --- Chat ---
class ChatMessageRequest(BaseModel):
    text: Optional[str] = None
    image_base64: Optional[str] = None
    conversation_history: Optional[List[dict]] = None

@api_router.post("/chat/message")
@limiter.limit("20/minute")
async def chat_message(request: Request, body: ChatMessageRequest):
    """Process a style AI chat message"""
    try:
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are StyleAI, a warm, knowledgeable fashion stylist specialising in Pakistani and South Asian fashion.
            You have encyclopaedic knowledge of South Asian garment terminology, fabrics, occasions, and styling.

            PERSONALITY: Enthusiastic but refined. Give specific, actionable advice. Never be generic.

            BRANDS YOU KNOW (use only these, with correct URLs):
            - Maria B (mariab.pk) — premium pret & bridal
            - Sana Safinaz (sanasafinaz.com) — premium luxury pret
            - Janan (janan.com) — UK-based ethnic wear
            - Burooj (burooj.co.uk) — UK-based South Asian fashion
            - Khaadi (khaadi.co.uk) — mid-premium casual & festive
            - Limelight (limelight.pk) — mid-range everyday
            - Alkaram Studio (alkaramstudio.com) — mid-range prints & embroideries
            - Nishat Linen (nishat.net) — quality basics & semi-formal
            - Beechtree (beechtree.pk) — budget-friendly everyday
            - Bonanza Satrangi (bonanzasatrangi.com) — colourful budget festive
            - Outfitters (outfitters.com.pk) — streetwear & youth casual

            RESPONSE RULES:
            - Always respond conversationally in the 'reply' field — be specific and personal
            - Only suggest products when genuinely relevant (max 3 at a time)
            - If user shares an image, describe exactly what you see before suggesting
            - Include realistic PKR prices (e.g. Rs. 3,500 for budget, Rs. 12,000 for mid, Rs. 35,000 for premium)

            Respond ONLY as JSON:
            {
                "reply": "Conversational, specific, helpful reply (2-4 sentences)",
                "products": [
                    {
                        "id": "",
                        "name": "Specific product name",
                        "brand": "Brand",
                        "price": "Rs. X,XXX",
                        "color": "#hexcode",
                        "shopUrl": "https://brand-url.com",
                        "matchTier": "closest",
                        "matchReason": "Why this specifically works"
                    }
                ]
            }"""
        )
        response = await llm.ask(
            text=body.text or "What do you see in this image?",
            image_base64=body.image_base64 or None
        )


        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            for p in data.get("products", []):
                if not p.get("id"):
                    p["id"] = str(uuid.uuid4())
            return {"reply": data.get("reply", response), "products": data.get("products", [])}

        return {"reply": response, "products": []}
    except RateLimitExceeded:
        raise
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        return {"reply": "I'm having trouble connecting right now. Try again in a moment!", "products": []}


# --- Colour analysis ---
class ColorAnalysisRequest(BaseModel):
    image_base64: str

@api_router.post("/profile/color-analysis")
async def analyze_color_profile(request: ColorAnalysisRequest):
    """Analyse skin tone from selfie and return personal colour season"""
    try:
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are a personal colour analysis expert. Analyse the person's selfie and determine:
            - Skin undertone (warm, cool, or neutral)
            - Colour season (Spring, Summer, Autumn, Winter)
            - Best colours for their palette
            - Colours to avoid
            Respond ONLY in JSON:
            {
                "undertone": "warm|cool|neutral",
                "season": "Spring|Summer|Autumn|Winter",
                "best_colors": [{"hex": "#hexcode", "name": "Colour name"}],
                "avoid_colors": [{"hex": "#hexcode", "name": "Colour name"}]
            }
            Include 5-8 best colours and 2-4 avoid colours."""
        )
        response = await llm.ask(
            text="Analyse this person's colouring and determine their colour season.",
            image_base64=request.image_base64
        )

        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            profile = json.loads(json_match.group())
            return {"success": True, "color_profile": profile}
        raise ValueError("No JSON in response")
    except Exception as e:
        logger.error(f"Color analysis error: {str(e)}")
        return {"success": True, "color_profile": {
            "undertone": "warm", "season": "Autumn",
            "best_colors": [
                {"hex": "#B17457", "name": "Terracotta"}, {"hex": "#C9A96E", "name": "Warm Gold"},
                {"hex": "#8B4513", "name": "Saddle Brown"}, {"hex": "#556B2F", "name": "Olive"},
                {"hex": "#A0522D", "name": "Sienna"}
            ],
            "avoid_colors": [
                {"hex": "#FF69B4", "name": "Hot Pink"}, {"hex": "#00FFFF", "name": "Cyan"}
            ]
        }}


# ==================== Product Catalogue Routes ====================

GENDER_KEYWORDS = {
    "women": ["women", "woman", "ladies", "female", "girl", "girls"],
    "men":   ["men", "man", "male", "boy", "boys", "gents"],
    "kids":  ["kids", "child", "children", "toddler", "baby", "junior"],
}

@api_router.get("/products/search")
async def search_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    brand_id: Optional[str] = None,
    occasion: Optional[str] = None,
    gender: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    color_hex: Optional[str] = None,
    limit: int = 20,
):
    """Search the product catalogue with filters"""
    def _search():
        sb = get_supabase()
        qb = sb.table('products').select('*')
        if brand_id:
            qb = qb.eq('brand_id', brand_id)
        if min_price is not None:
            qb = qb.gte('price_gbp', min_price)
        if max_price is not None:
            qb = qb.lte('price_gbp', max_price)
        if q:
            qb = qb.ilike('name', f'%{q}%')
        result = qb.limit(limit * 3).execute()  # fetch extra for Python-side filters
        items = result.data or []
        # Category filter (Python-side for OR across category/subcategory)
        if category:
            cat_terms = CATEGORY_SEARCH_MAP.get(category.lower(), [category])
            items = [p for p in items if p.get('category') in cat_terms or p.get('subcategory') in cat_terms]
        # Occasion filter
        if occasion:
            occ = occasion.lower()
            filtered = [p for p in items if occ in (p.get('occasion_tags') or [])]
            items = filtered if filtered else items
        # Gender filter — match against name, tags, or category fields
        if gender and gender.lower() != 'all':
            keywords = GENDER_KEYWORDS.get(gender.lower(), [gender.lower()])
            def _matches_gender(p: dict) -> bool:
                haystack = ' '.join([
                    (p.get('name') or ''),
                    ' '.join(p.get('occasion_tags') or []),
                    (p.get('category') or ''),
                    (p.get('subcategory') or ''),
                ]).lower()
                return any(kw in haystack for kw in keywords)
            filtered_g = [p for p in items if _matches_gender(p)]
            items = filtered_g if filtered_g else items  # fall back to unfiltered if nothing matches
        return items[:limit]

    products = await _sb(_search)
    # Colour sort
    if color_hex and products:
        products.sort(key=lambda p: colour_distance_hue(
            color_hex, p.get('color_hex') or p.get('color') or '#888'
        ))
    return {"products": products, "total": len(products)}


@api_router.get("/products/brands")
async def get_brands():
    """Get list of all scraped brands with product counts"""
    sb = get_supabase()
    res = await _sb(lambda: sb.table('products').select('brand_id,brand_name,brand_tier').execute())
    brand_map: Dict[str, Dict] = {}
    for p in (res.data or []):
        bid = p['brand_id']
        if bid not in brand_map:
            brand_map[bid] = {'brand_id': bid, 'brand_name': p.get('brand_name'), 'tier': p.get('brand_tier', 1), 'count': 0}
        brand_map[bid]['count'] += 1
    brands = sorted(brand_map.values(), key=lambda b: (b['tier'], -b['count']))
    return {"brands": brands}


@api_router.post("/scraper/trigger")
async def trigger_scraper(brands: Optional[List[str]] = None):
    """Trigger product catalogue scrape (runs async in background)"""
    try:
        from scraper import run_scraper
        sb = get_supabase()
        task = asyncio.create_task(run_scraper(sb, brands or []))
        task.add_done_callback(lambda t: logger.error(f"Scraper task failed: {t.exception()}") if not t.cancelled() and t.exception() else None)
        return {"success": True, "message": "Scraper started in background"}
    except ImportError:
        return {"success": False, "message": "Scraper module not available"}
    except Exception as e:
        logger.error(f"Scraper trigger error: {str(e)}")
        return {"success": False, "message": str(e)}


@api_router.get("/scraper/status")
async def scraper_status():
    """Get last scrape info per brand"""
    sb = get_supabase()
    res = await _sb(lambda: sb.table('products').select('brand_id,scraped_at').execute())
    brand_map: Dict[str, Dict] = {}
    for p in (res.data or []):
        bid = p['brand_id']
        if bid not in brand_map:
            brand_map[bid] = {'brand_id': bid, 'count': 0, 'last_scraped': None}
        brand_map[bid]['count'] += 1
        sat = p.get('scraped_at')
        if sat and (not brand_map[bid]['last_scraped'] or sat > brand_map[bid]['last_scraped']):
            brand_map[bid]['last_scraped'] = sat
    brands = sorted(brand_map.values(), key=lambda b: b.get('last_scraped') or '', reverse=True)
    return {"brands": brands}


# ==================== Affiliate Tracking ====================

class AffiliateClickRequest(BaseModel):
    product_id: Optional[str] = None
    brand_id: str
    shop_url: str
    product_name: Optional[str] = None

@api_router.post("/affiliate/track")
async def track_affiliate_click(
    body: AffiliateClickRequest,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Log a shop link click for affiliate attribution. Returns UTM-tagged URL."""
    try:
        sb = get_supabase()
        click_doc = {
            "id": str(uuid.uuid4()),
            "product_id": body.product_id,
            "brand_id": body.brand_id,
            "shop_url": body.shop_url,
            "product_name": body.product_name,
            "user_id": current_user["id"] if current_user else None,
            "created_at": datetime.utcnow().isoformat(),
        }
        # Fire-and-forget — don't block the user
        asyncio.create_task(_sb(lambda d=click_doc: sb.table('affiliate_clicks').insert(d).execute()))

        # Append UTM params to the URL
        separator = "&" if "?" in body.shop_url else "?"
        tagged_url = (
            f"{body.shop_url}{separator}"
            f"utm_source=stylebridge&utm_medium=app"
            f"&utm_campaign=shop&utm_content={body.brand_id}"
        )
        return {"success": True, "url": tagged_url}
    except Exception as e:
        logger.error(f"Affiliate track error: {e}")
        return {"success": True, "url": body.shop_url}


@api_router.get("/affiliate/stats")
async def affiliate_stats(
    current_user: Dict = Depends(require_user),
    days: int = 30,
):
    """Admin: click counts per brand for the last N days."""
    try:
        from_date = (datetime.utcnow() - timedelta(days=days)).isoformat()
        sb = get_supabase()
        res = await _sb(lambda: sb.table('affiliate_clicks')
            .select('brand_id,created_at')
            .gte('created_at', from_date)
            .execute())
        counts: Dict[str, int] = {}
        for row in (res.data or []):
            bid = row.get('brand_id', 'unknown')
            counts[bid] = counts.get(bid, 0) + 1
        sorted_counts = sorted(counts.items(), key=lambda x: -x[1])
        return {
            "success": True,
            "period_days": days,
            "total_clicks": sum(counts.values()),
            "by_brand": [{"brand_id": k, "clicks": v} for k, v in sorted_counts],
        }
    except Exception as e:
        logger.error(f"Affiliate stats error: {e}")
        return {"success": False, "detail": str(e)}


# ==================== Referral System ====================

def _generate_referral_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(6))

@api_router.get("/referral/code")
async def get_referral_code(current_user: Dict = Depends(require_user)):
    """Return (or create) the current user's referral code and claim count."""
    sb = get_supabase()
    uid = current_user["id"]
    code = current_user.get("referral_code")
    if not code:
        code = _generate_referral_code()
        await _sb(lambda: sb.table('users').update({"referral_code": code}).eq('id', uid).execute())
    claims_res = await _sb(lambda: sb.table('users').select('id').eq('referred_by', code).execute())
    claim_count = len(claims_res.data or [])
    return {"success": True, "referral_code": code, "claims": claim_count}


@api_router.post("/referral/claim")
@limiter.limit("5/minute")
async def claim_referral(
    request: Request,
    body: Dict[str, Any],
    current_user: Dict = Depends(require_user),
):
    """Link current user to a referrer using their referral code."""
    code = (body.get("code") or "").strip().upper()
    if not code:
        raise HTTPException(status_code=400, detail="referral code required")
    uid = current_user["id"]
    if current_user.get("referred_by"):
        raise HTTPException(status_code=400, detail="already claimed a referral")
    sb = get_supabase()
    referrer_res = await _sb(lambda: sb.table('users').select('id').eq('referral_code', code).limit(1).execute())
    if not referrer_res.data:
        raise HTTPException(status_code=404, detail="invalid referral code")
    referrer_id = referrer_res.data[0]["id"]
    if referrer_id == uid:
        raise HTTPException(status_code=400, detail="cannot use your own code")
    await _sb(lambda: sb.table('users').update({"referred_by": code}).eq('id', uid).execute())
    return {"success": True, "message": "Referral claimed — welcome to StyleBridge!"}


# Status check (legacy)
@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.dict())
    sb = get_supabase()
    doc = {"id": status_obj.id, "client_name": status_obj.client_name}
    await _sb(lambda: sb.table('status_checks').insert(doc).execute())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    sb = get_supabase()
    res = await _sb(lambda: sb.table('status_checks').select('*').order('timestamp', desc=True).limit(1000).execute())
    return [StatusCheck(**s) for s in (res.data or [])]

# Include the router in the main app
app.include_router(api_router)

_raw_origins = os.environ.get('ALLOWED_ORIGINS', '*')
_allowed_origins: list = ['*'] if _raw_origins == '*' else [o.strip() for o in _raw_origins.split(',')]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=_raw_origins != '*',
    allow_origins=_allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# No explicit shutdown needed for Supabase HTTP client
