from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import base64
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'stylebridge')]

# Get LLM key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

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

async def analyze_outfit_with_ai(image_base64: str, direction: str) -> Translation:
    """Use Gemini Vision to analyze outfit and generate translation"""
    
    direction_context = get_direction_context(direction)
    
    system_message = f"""You are a fashion AI expert specializing in cross-cultural style translation.
    {direction_context}
    
    Analyze the outfit in the image and provide:
    1. A catchy title for this look (3-4 words)
    2. 3-5 style vibes/adjectives (e.g., "Elegant", "Casual", "Bold")
    3. 3-5 translated garment recommendations with:
       - Name of the garment
       - Type (Top, Bottom, Outerwear, Accessory, etc.)
       - Suggested color (hex code)
       - Recommended brand (use real South Asian or Western brands)
       - Estimated price in INR
       - Occasion (Casual, Work, Festive, Wedding, etc.)
    4. A cultural context paragraph (2-3 sentences) explaining the translation
    
    Respond in this exact JSON format:
    {{
        "title": "Look Title Here",
        "vibes": ["Vibe1", "Vibe2", "Vibe3"],
        "items": [
            {{
                "name": "Garment Name",
                "type": "Top/Bottom/etc",
                "color": "#HEXCODE",
                "brand": "Brand Name",
                "price": 2999,
                "occasion": "Occasion"
            }}
        ],
        "culturalContext": "Cultural context explanation here."
    }}"""
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"analyze-{uuid.uuid4()}",
            system_message=system_message
        )
        chat.with_model("gemini", "gemini-2.5-flash")
        
        # Create image content
        image_content = ImageContent(image_base64=image_base64)
        
        user_message = UserMessage(
            text="Analyze this outfit and provide the translated look recommendations in the JSON format specified.",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse the JSON response
        import json
        import re
        
        # Extract JSON from response (handle markdown code blocks)
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
        else:
            raise ValueError("Could not parse AI response")
        
        # Create translated items
        translated_items = [
            TranslatedItem(
                id=str(uuid.uuid4()),
                name=item['name'],
                type=item['type'],
                color=item['color'],
                brand=item['brand'],
                price=item['price'],
                occasion=item['occasion']
            )
            for item in data.get('items', [])
        ]
        
        # Create translation object
        translation = Translation(
            id=str(uuid.uuid4()),
            title=data.get('title', 'Translated Look'),
            direction=direction,
            vibes=data.get('vibes', ['Stylish']),
            sourceImage=image_base64[:100] + '...',  # Store truncated for reference
            translatedItems=translated_items,
            culturalContext=data.get('culturalContext', 'A beautiful cross-cultural translation.'),
            createdAt=datetime.utcnow().isoformat()
        )
        
        return translation
        
    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        # Return a fallback translation
        return Translation(
            id=str(uuid.uuid4()),
            title="Classic Style Translation",
            direction=direction,
            vibes=["Elegant", "Timeless", "Versatile"],
            sourceImage=image_base64[:100] + '...',
            translatedItems=[
                TranslatedItem(
                    id=str(uuid.uuid4()),
                    name="Embroidered Kurta" if direction == 'westernToDesi' else "Tailored Blazer",
                    type="Top",
                    color="#8B4513" if direction == 'westernToDesi' else "#191970",
                    brand="FabIndia" if direction == 'westernToDesi' else "Zara",
                    price=2999,
                    occasion="Casual"
                ),
                TranslatedItem(
                    id=str(uuid.uuid4()),
                    name="Churidar Pants" if direction == 'westernToDesi' else "Wide-Leg Trousers",
                    type="Bottom",
                    color="#2F4F4F",
                    brand="Biba" if direction == 'westernToDesi' else "Mango",
                    price=1599,
                    occasion="Daily Wear"
                )
            ],
            culturalContext="This translation captures the essence of cross-cultural fashion, blending styles while maintaining elegance and wearability.",
            createdAt=datetime.utcnow().isoformat()
        )

async def generate_tryon_image(user_photo_base64: str, outfit_description: str) -> tuple:
    """Use Gemini Nano Banana to generate try-on image"""
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"tryon-{uuid.uuid4()}",
            system_message="You are a fashion AI that generates realistic try-on images."
        )
        chat.with_model("gemini", "gemini-3-pro-image-preview").with_params(modalities=["image", "text"])
        
        # Create image content from user photo
        image_content = ImageContent(image_base64=user_photo_base64)
        
        user_message = UserMessage(
            text=f"""Generate a realistic fashion try-on image. Take the person in this photo and 
            visualize them wearing the following outfit: {outfit_description}
            
            Make it look natural and stylish. Maintain the person's body type and features 
            while showing them in the new outfit.""",
            file_contents=[image_content]
        )
        
        text, images = await chat.send_message_multimodal_response(user_message)
        
        if images and len(images) > 0:
            generated_image = images[0]['data']
            match_assessment = text or "Great match! This outfit complements your style beautifully."
            return generated_image, match_assessment
        else:
            raise ValueError("No image generated")
            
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
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Translate endpoints
@api_router.post("/translate/analyze", response_model=AnalyzeOutfitResponse)
async def analyze_outfit(request: AnalyzeOutfitRequest):
    """Analyze an outfit image and generate a cross-cultural translation"""
    try:
        logger.info(f"Analyzing outfit with direction: {request.direction}")
        
        translation = await analyze_outfit_with_ai(
            request.image_base64,
            request.direction
        )
        
        # Save to database
        await db.translations.insert_one(translation.dict())
        
        return AnalyzeOutfitResponse(success=True, translation=translation)
        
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
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"mixmatch-{uuid.uuid4()}",
            system_message="""You are a fashion stylist AI. Analyze wardrobe items and suggest how to combine them into an outfit.
            Respond in JSON format:
            {
                "suggestion": "Styling suggestion text",
                "match_score": 85,
                "occasion": "Occasion name",
                "missing_piece": {"name": "item name", "type": "type", "color": "#hexcode"} or null
            }"""
        )
        chat.with_model("gemini", "gemini-2.5-flash")
        
        response = await chat.send_message(UserMessage(
            text=f"Analyze these wardrobe items and suggest an outfit combination: {items_desc}"
        ))
        
        import json
        import re
        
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

# Translations CRUD
@api_router.post("/translations/save")
async def save_translation(translation: Translation):
    """Save a translation to user's collection"""
    await db.saved_translations.insert_one(translation.dict())
    return {"success": True, "id": translation.id}

@api_router.get("/translations/saved")
async def get_saved_translations():
    """Get user's saved translations"""
    translations = await db.saved_translations.find().to_list(100)
    return {"translations": translations}

@api_router.get("/translations/explore")
async def get_explore_translations(category: Optional[str] = None):
    """Get translations for explore feed"""
    query = {}
    if category and category != 'All':
        query['vibes'] = {'$in': [category]}
    
    translations = await db.translations.find(query).sort('createdAt', -1).to_list(50)
    return {"translations": translations}

@api_router.delete("/translations/{translation_id}")
async def delete_translation(translation_id: str):
    """Delete a saved translation"""
    await db.saved_translations.delete_one({"id": translation_id})
    return {"success": True}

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
