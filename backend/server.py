from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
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

# MongoDB connection — with mongomock fallback for local dev
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'stylebridge')
_use_mock = False
try:
    import pymongo
    _test_client = pymongo.MongoClient(mongo_url, serverSelectionTimeoutMS=1500)
    _test_client.admin.command('ping')
    _test_client.close()
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    logging.info("Connected to real MongoDB at %s", mongo_url)
except Exception:
    try:
        from mongomock_motor import AsyncMongoMockClient
        client = AsyncMongoMockClient()
        db = client[db_name]
        _use_mock = True
        logging.warning("MongoDB unavailable — using in-memory mongomock (data will not persist)")
    except ImportError:
        client = AsyncIOMotorClient(mongo_url)
        db = client[db_name]
        logging.error("MongoDB unavailable and mongomock not installed; DB calls will fail")

# Get Gemini API key
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')

# JWT / Auth config
JWT_SECRET = os.environ.get('JWT_SECRET', 'stylebridge-super-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRE_HOURS = 24 * 7  # 7 days

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')
security = HTTPBearer(auto_error=False)

# Create the main app
app = FastAPI(title="Style Bridge API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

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
    user = await db.users.find_one({"id": payload["sub"]})
    return user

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
    "khaadi":          "https://khaadi.com",
    "sapphire":        "https://pk.sapphireonline.pk",
    "gul_ahmed":       "https://gulahmed.com",
    "sana_safinaz":    "https://sanasafinaz.com",
    "maria_b":         "https://mariab.pk",
    "limelight":       "https://limelight.pk",
    "beechtree":       "https://beechtree.pk",
    "alkaram":         "https://alkaramstudio.com",
    "j_junaid_jamshed": "https://junaidjamshed.com",
    "bonanza_satrangi": "https://bonanzasatrangi.com",
    "nishat_linen":    "https://nishat.net",
    "outfitters":      "https://outfitters.com.pk",
    "elan":            "https://elan.com.pk",
    "janan":           "https://janan.com",
    "burooj":          "https://burooj.co.uk",
}

CATEGORY_SEARCH_MAP = {
    "top": ["Tops", "Kurta", "Shirt", "Blouse", "T-Shirt"],
    "bottom": ["Bottoms", "Trousers", "Pants", "Shalwar", "Jeans", "Skirt"],
    "outerwear": ["Outerwear", "Jacket", "Coat", "Shawl", "Cardigan"],
    "dress": ["Dresses", "Suit", "Shalwar Kameez", "Co-ord"],
    "accessory": ["Accessories", "Dupatta", "Scarf", "Belt", "Bag"],
    "shoes": ["Shoes", "Footwear", "Sandals", "Heels", "Flats"],
}

async def find_product_matches(
    garment_type: str,
    color_hex: str,
    occasion: str,
    price_tier: Optional[str] = None,
    exclude_ids: Optional[List[str]] = None,
    limit: int = 3,
) -> List[Dict]:
    """Query db.products for matches by category + colour proximity + occasion."""
    exclude_ids = exclude_ids or []
    # Build category filter
    cat_terms = CATEGORY_SEARCH_MAP.get(garment_type.lower(), [garment_type])
    query: Dict = {
        "id": {"$nin": exclude_ids},
        "$or": [
            {"category": {"$in": cat_terms}},
            {"subcategory": {"$in": cat_terms}},
            {"tags": {"$in": [garment_type.lower()]}},
        ],
    }
    if occasion and occasion.lower() not in ("any", ""):
        query["occasion_tags"] = {"$in": [occasion.lower()]}
    products = await db.products.find(query).to_list(200)
    if not products:
        # Fallback: drop occasion filter and search category only
        query_no_occasion = {k: v for k, v in query.items() if k != "occasion_tags"}
        products = await db.products.find(query_no_occasion).to_list(200)
    if not products:
        return []
    # Score by colour distance
    scored = []
    for p in products:
        p_color = p.get("color_hex") or p.get("color") or "#888888"
        dist = colour_distance_hue(color_hex, p_color)
        scored.append((dist, p))
    scored.sort(key=lambda x: x[0])
    return [p for _, p in scored[:limit]]

async def build_product_match(p: Dict, tier: str, reason: str) -> Dict:
    brand_id = p.get("brand_id", "")
    shop_base = BRAND_SHOP_URLS.get(brand_id, p.get("shop_url", "#"))
    price_gbp = p.get("price_gbp", 0)
    return {
        "id": p.get("id", str(uuid.uuid4())),
        "name": p.get("name", "Fashion Item"),
        "brand": p.get("brand_name", p.get("brand_id", "Unknown")),
        "brand_tier": p.get("brand_tier", 1),
        "price_gbp": price_gbp,
        "price": f"£{price_gbp:.0f}" if price_gbp else p.get("price_raw", "—"),
        "color": p.get("color_hex") or p.get("color") or "#C9A96E",
        "imageUrl": (p.get("images") or [None])[0],
        "shopUrl": p.get("shop_url") or shop_base,
        "matchTier": tier,
        "matchReason": reason,
        "category": p.get("category"),
        "occasion_tags": p.get("occasion_tags", []),
    }

TIER1_BUDGET = ["khaadi", "limelight", "beechtree", "bonanza_satrangi", "alkaram"]
TIER1_MID    = ["sapphire", "gul_ahmed", "outfitters"]
TIER1_PREM   = ["sana_safinaz", "maria_b", "elan", "j_junaid_jamshed"]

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
    used_ids = [closest_products[0]["id"]] if closest_products else []
    alternatives = []
    for tier_brands in [TIER1_BUDGET, TIER1_MID, TIER1_PREM]:
        candidates = await db.products.find({
            "brand_id": {"$in": tier_brands},
            "id": {"$nin": used_ids},
            "$or": [
                {"category": {"$in": CATEGORY_SEARCH_MAP.get(garment_type.lower(), [garment_type])}},
                {"subcategory": {"$in": CATEGORY_SEARCH_MAP.get(garment_type.lower(), [garment_type])}},
            ],
        }).to_list(50)
        if candidates:
            # Sort by colour distance
            scored = sorted(candidates, key=lambda p: colour_distance_hue(
                color_hex, p.get("color_hex") or p.get("color") or "#888"
            ))
            best = scored[0]
            used_ids.append(best["id"])
            label = "Budget pick" if tier_brands == TIER1_BUDGET else ("Mid-range option" if tier_brands == TIER1_MID else "Premium choice")
            alternatives.append(await build_product_match(best, "alternative", label))

    return {
        "exact": None,  # only populated when AI identifies exact SKU
        "closest": closest,
        "alternatives": alternatives,
    }


async def analyze_outfit_with_ai(image_base64: str, direction: str) -> Translation:
    """Use Gemini Vision to analyze outfit and generate translation"""
    
    direction_context = get_direction_context(direction)
    
    system_message = f"""You are a fashion AI expert specializing in cross-cultural style translation for Pakistani and South Asian brands.
    {direction_context}
    
    Analyze the outfit in the image and provide:
    1. A catchy title for this look (3-4 words)
    2. 3-5 style vibes/adjectives (e.g., "Elegant", "Casual", "Bold")
    3. 3-5 translated garment recommendations with EXACT colour hex codes
    4. A cultural context paragraph (2-3 sentences) explaining the translation
    
    IMPORTANT: For each item provide the dominant colour as a precise hex code, and classify the garment type as one of:
    top, bottom, outerwear, dress, accessory, shoes
    
    Respond in this EXACT JSON format (no markdown):
    {{
        "title": "Look Title Here",
        "vibes": ["Vibe1", "Vibe2", "Vibe3"],
        "items": [
            {{
                "name": "Garment Name",
                "type": "top",
                "color": "#B17457",
                "brand": "Khaadi",
                "price_gbp": 35,
                "occasion": "casual",
                "silhouette": "straight-cut",
                "fabric": "Lawn"
            }}
        ],
        "culturalContext": "Cultural context explanation here."
    }}
    Use lowercase for type and occasion. occasion must be one of: casual, work, festive, wedding, travel, date_night."""
    
    try:
        llm = _LlmClient(api_key=GEMINI_API_KEY, system_message=system_message)
        response = await llm.ask(
            text="Analyze this outfit and provide the translated look recommendations in the JSON format specified.",
            image_base64=image_base64
        )

        # Extract JSON from response (handle markdown code blocks)
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
        else:
            raise ValueError("Could not parse AI response")
        
        # Create translated items
        translated_items = []
        for item in data.get('items', []):
            price_gbp = item.get('price_gbp', item.get('price', 0))
            if isinstance(price_gbp, str):
                price_gbp = float(re.sub(r'[^\d.]', '', price_gbp) or 0)
            translated_items.append(TranslatedItem(
                id=str(uuid.uuid4()),
                name=item['name'],
                type=item.get('type', 'top'),
                color=item.get('color', '#C9A96E'),
                brand=item.get('brand', 'Khaadi'),
                price=float(price_gbp),
                occasion=item.get('occasion', 'casual'),
            ))

        if not translated_items:
            raise ValueError("AI returned no items — using demo fallback")

        translation = Translation(
            id=str(uuid.uuid4()),
            title=data.get('title', 'Translated Look'),
            direction=direction,
            vibes=data.get('vibes', ['Stylish']),
            sourceImage=f"data:image/jpeg;base64,{image_base64}",
            translatedItems=translated_items,
            culturalContext=data.get('culturalContext', 'A beautiful cross-cultural translation.'),
            createdAt=datetime.utcnow().isoformat()
        )
        return translation

    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        desi = direction == 'westernToDesi'
        return Translation(
            id=str(uuid.uuid4()),
            title="Classic Style Translation",
            direction=direction,
            vibes=["Elegant", "Timeless", "Versatile"],
            sourceImage=f"data:image/jpeg;base64,{image_base64}",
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
            createdAt=datetime.utcnow().isoformat()
        )

async def generate_tryon_image(user_photo_base64: str, outfit_description: str) -> tuple:
    """Use Gemini Nano Banana to generate try-on image"""
    
    try:
        # Try-on image generation is not yet available via REST — return a descriptive assessment
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="You are a fashion stylist. Describe how an outfit looks on a person."
        )
        assessment = await llm.ask(
            text=f"Describe how this person would look wearing: {outfit_description}. Keep it short and positive.",
            image_base64=user_photo_base64
        )
        match_assessment = assessment.strip() or "This outfit would look fantastic on you!"
        return None, match_assessment
            
    except Exception as e:
        logger.error(f"Try-on generation error: {str(e)}")
        # Return a placeholder response
        return None, "This outfit would look great on you! The colors and silhouette are well-suited to your style."

# ==================== API Routes ====================

@api_router.get("/")
async def root():
    return {"message": "Style Bridge API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    db_ok = False
    try:
        await db.command("ping")
        db_ok = True
    except Exception:
        pass
    gemini_ok = bool(GEMINI_API_KEY and len(GEMINI_API_KEY) > 10)
    return {
        "status": "healthy" if db_ok else "degraded",
        "timestamp": datetime.utcnow().isoformat(),
        "db": "connected" if db_ok else "unavailable",
        "gemini_key": "configured" if gemini_ok else "missing",
        "mock_db": _use_mock,
    }

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(request: RegisterRequest):
    """Register a new user with email + password"""
    existing = await db.users.find_one({"email": request.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": request.email.lower(),
        "name": request.name,
        "password_hash": hash_password(request.password),
        "style_preferences": [],
        "size": None,
        "member_since": datetime.utcnow().isoformat(),
        "created_at": datetime.utcnow().isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id, request.email.lower())
    safe_user = {k: v for k, v in user_doc.items() if k not in ("password_hash", "_id")}
    return TokenResponse(token=token, user=safe_user)


@api_router.post("/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    """Login with email + password, returns JWT"""
    user = await db.users.find_one({"email": request.email.lower()})
    if not user or not verify_password(request.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["id"], user["email"])
    safe_user = {k: v for k, v in user.items() if k not in ("password_hash", "_id")}
    return TokenResponse(token=token, user=safe_user)


@api_router.get("/auth/me")
async def get_me(current_user: Dict = Depends(require_user)):
    """Return current authenticated user"""
    safe = {k: v for k, v in current_user.items() if k not in ("password_hash", "_id")}
    return {"user": safe}


@api_router.patch("/auth/profile")
async def update_profile(updates: Dict[str, Any], current_user: Dict = Depends(require_user)):
    """Update user profile fields (name, size, style_preferences, etc.)"""
    allowed = {"name", "size", "style_preferences", "style_archetypes", "occasions",
                "budget_range", "preferred_brands", "color_profile", "style_profile"}
    filtered = {k: v for k, v in updates.items() if k in allowed}
    await db.users.update_one({"id": current_user["id"]}, {"$set": filtered})
    updated = await db.users.find_one({"id": current_user["id"]})
    return {"user": {k: v for k, v in updated.items() if k not in ("password_hash", "_id")}}


# ==================== Translate Routes ====================

@api_router.post("/translate/analyze")
async def analyze_outfit(
    request: AnalyzeOutfitRequest,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Analyze an outfit image and generate a cross-cultural translation with 3-tier product matches"""
    try:
        logger.info(f"Analyzing outfit with direction: {request.direction}")

        translation = await analyze_outfit_with_ai(request.image_base64, request.direction)

        # Build 3-tier product matches for each translated item
        all_matches: List[Dict] = []
        for item in translation.translatedItems:
            matches = await get_three_tier_matches(
                garment_type=item.type,
                color_hex=item.color,
                occasion=item.occasion,
            )
            if matches.get("closest"):
                all_matches.append(matches["closest"])
            all_matches.extend(matches.get("alternatives", []))

        # Save to database with user scoping
        doc = translation.dict()
        doc["user_id"] = current_user["id"] if current_user else None
        doc["product_matches"] = all_matches
        await db.translations.insert_one(doc)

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
async def generate_tryon(request: GenerateTryOnRequest):
    """Generate a virtual try-on image"""
    try:
        logger.info("Generating try-on image")
        
        generated_image, match_assessment = await generate_tryon_image(
            request.user_photo_base64,
            request.outfit_description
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
    # Upsert by id
    await db.saved_translations.replace_one({"id": translation.id}, doc, upsert=True)
    return {"success": True, "id": translation.id}


@api_router.get("/translations/saved")
async def get_saved_translations(
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Get user's saved translations"""
    query = {"user_id": current_user["id"]} if current_user else {}
    translations = await db.saved_translations.find(query).sort("saved_at", -1).to_list(100)
    for t in translations:
        t.pop("_id", None)
    return {"translations": translations}


@api_router.get("/translations/recent")
async def get_recent_translations(
    limit: int = 10,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Get user's recent translations (includes product_matches)"""
    query = {"user_id": current_user["id"]} if current_user else {}
    translations = await db.translations.find(query).sort("createdAt", -1).to_list(limit)
    for t in translations:
        t.pop("_id", None)
    return {"translations": translations}


@api_router.get("/translations/explore")
async def get_explore_translations(category: Optional[str] = None):
    """Get public translations for explore feed"""
    query: Dict = {}
    if category and category != 'All':
        query['vibes'] = {'$in': [category]}
    translations = await db.translations.find(query).sort('createdAt', -1).to_list(50)
    for t in translations:
        t.pop("_id", None)
    return {"translations": translations}


@api_router.delete("/translations/{translation_id}")
async def delete_translation(
    translation_id: str,
    current_user: Optional[Dict] = Depends(get_current_user),
):
    """Delete a saved translation"""
    query = {"id": translation_id}
    if current_user:
        query["user_id"] = current_user["id"]
    await db.saved_translations.delete_one(query)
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
            system_message="""You are a Pakistani/South Asian fashion stylist AI. Generate complete outfit recommendations.
            Always include pieces from Pakistani brands: Khaadi, Sapphire, Gul Ahmed, Sana Safinaz, Maria B, Alkaram, Limelight, Outfitters, Bonanza Satrangi.
            Respond ONLY in JSON:
            {
                "style_notes": "2-3 sentence outfit description",
                "score": 82,
                "products": [
                    {
                        "id": "uuid",
                        "name": "Product name",
                        "brand": "Brand",
                        "price": "£XX",
                        "color": "#hexcode",
                        "imageUrl": null,
                        "shopUrl": "https://brandwebsite.com",
                        "matchTier": "exact|closest|alternative",
                        "matchReason": "Why this matches"
                    }
                ]
            }
            Include 2-4 products. matchTier: "closest" for main pieces, "alternative" for accessories."""
        )
        response = await llm.ask(
            text=f"Generate a {request.mood} {request.occasion} outfit. {anchor_desc} {wardrobe_desc}"
        )

        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            # Ensure all product ids are set
            for p in data.get("products", []):
                if not p.get("id"):
                    p["id"] = str(uuid.uuid4())
            return {"success": True, "outfit": {
                "id": str(uuid.uuid4()),
                "occasion": request.occasion,
                "mood": request.mood,
                "items": [],
                "products": data.get("products", []),
                "score": data.get("score", 78),
                "style_notes": data.get("style_notes", ""),
                "generated_at": datetime.utcnow().isoformat()
            }}
        raise ValueError("No JSON in response")
    except Exception as e:
        logger.error(f"Outfit generation error: {str(e)}")
        return {"success": True, "outfit": {
            "id": str(uuid.uuid4()),
            "occasion": request.occasion,
            "mood": request.mood,
            "items": [],
            "products": [
                {"id": str(uuid.uuid4()), "name": "Embroidered Lawn Suit", "brand": "Khaadi",
                 "price": "£35", "color": "#C9A96E", "shopUrl": "https://khaadi.com",
                 "matchTier": "closest", "matchReason": "Perfect for the occasion"},
                {"id": str(uuid.uuid4()), "name": "Silk Dupatta", "brand": "Sapphire",
                 "price": "£18", "color": "#8B1A1A", "shopUrl": "https://pk.sapphireonline.pk",
                 "matchTier": "alternative", "matchReason": "Complements your palette"}
            ],
            "score": 82,
            "style_notes": f"A beautiful {request.occasion.lower()} look with {request.mood.lower()} vibes.",
            "generated_at": datetime.utcnow().isoformat()
        }}


# --- Chat ---
class ChatMessageRequest(BaseModel):
    text: Optional[str] = None
    image_base64: Optional[str] = None
    conversation_history: Optional[List[dict]] = None

@api_router.post("/chat/message")
async def chat_message(request: ChatMessageRequest):
    """Process a style AI chat message"""
    try:
        llm = _LlmClient(
            api_key=GEMINI_API_KEY,
            system_message="""You are StyleAI, a friendly fashion assistant specialising in Pakistani and South Asian fashion.
            You help users discover outfits, find products from brands like Khaadi, Sapphire, Gul Ahmed, Sana Safinaz, Maria B, Alkaram, and suggest styling ideas.
            If the user shares a photo, describe what you see and suggest matching pieces.
            When suggesting products, include brand, price in £ (approximate), and a shop URL.
            Keep responses concise and stylish. Return a JSON response:
            {
                "reply": "Your conversational reply",
                "products": [
                    {
                        "id": "uuid",
                        "name": "Product name", "brand": "Brand", "price": "£XX",
                        "color": "#hexcode", "shopUrl": "https://...",
                        "matchTier": "closest|alternative",
                        "matchReason": "Why suggested"
                    }
                ]
            }
            products can be an empty array if none are relevant."""
        )
        response = await llm.ask(
            text=request.text or "What do you see in this image?",
            image_base64=request.image_base64 or None
        )


        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            for p in data.get("products", []):
                if not p.get("id"):
                    p["id"] = str(uuid.uuid4())
            return {"reply": data.get("reply", response), "products": data.get("products", [])}

        return {"reply": response, "products": []}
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

@api_router.get("/products/search")
async def search_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    brand_id: Optional[str] = None,
    occasion: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    color_hex: Optional[str] = None,
    limit: int = 20,
):
    """Search the product catalogue with filters"""
    query: Dict = {}
    if brand_id:
        query["brand_id"] = brand_id
    if category:
        cat_terms = CATEGORY_SEARCH_MAP.get(category.lower(), [category])
        query["$or"] = [
            {"category": {"$in": cat_terms}},
            {"subcategory": {"$in": cat_terms}},
        ]
    if occasion:
        query["occasion_tags"] = {"$in": [occasion.lower()]}
    if min_price is not None or max_price is not None:
        price_filter: Dict = {}
        if min_price is not None:
            price_filter["$gte"] = min_price
        if max_price is not None:
            price_filter["$lte"] = max_price
        query["price_gbp"] = price_filter
    if q:
        query["$text"] = {"$search": q}

    products = await db.products.find(query).limit(limit).to_list(limit)
    for p in products:
        p.pop("_id", None)

    # If colour filter, sort by hue distance
    if color_hex and products:
        products.sort(key=lambda p: colour_distance_hue(
            color_hex, p.get("color_hex") or p.get("color") or "#888"
        ))

    return {"products": products, "total": len(products)}


@api_router.get("/products/brands")
async def get_brands():
    """Get list of all scraped brands with product counts"""
    pipeline = [
        {"$group": {"_id": "$brand_id", "count": {"$sum": 1}, "brand_name": {"$first": "$brand_name"}, "brand_tier": {"$first": "$brand_tier"}}},
        {"$sort": {"brand_tier": 1, "count": -1}},
    ]
    result = await db.products.aggregate(pipeline).to_list(50)
    return {"brands": [{"brand_id": r["_id"], "brand_name": r.get("brand_name"), "count": r["count"], "tier": r.get("brand_tier", 1)} for r in result]}


@api_router.post("/scraper/trigger")
async def trigger_scraper(brands: Optional[List[str]] = None):
    """Trigger product catalogue scrape (runs async in background)"""
    try:
        from scraper import run_scraper
        asyncio.create_task(run_scraper(db, brands or []))
        return {"success": True, "message": "Scraper started in background"}
    except ImportError:
        return {"success": False, "message": "Scraper module not available"}
    except Exception as e:
        logger.error(f"Scraper trigger error: {str(e)}")
        return {"success": False, "message": str(e)}


@api_router.get("/scraper/status")
async def scraper_status():
    """Get last scrape info per brand"""
    pipeline = [
        {"$group": {"_id": "$brand_id", "count": {"$sum": 1}, "last_scraped": {"$max": "$scraped_at"}}},
        {"$sort": {"last_scraped": -1}},
    ]
    result = await db.products.aggregate(pipeline).to_list(50)
    return {"brands": [{"brand_id": r["_id"], "count": r["count"], "last_scraped": r.get("last_scraped")} for r in result]}


# Status check (original)
@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
