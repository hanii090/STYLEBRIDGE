import sys
from unittest.mock import MagicMock, patch
import pytest

# Mock external modules safely using patch.dict to avoid poisoning the global test cache
mock_modules = {
    'fastapi': MagicMock(),
    'fastapi.security': MagicMock(),
    'fastapi.responses': MagicMock(),
    'dotenv': MagicMock(),
    'starlette.middleware.cors': MagicMock(),
    'slowapi': MagicMock(),
    'slowapi.util': MagicMock(),
    'slowapi.errors': MagicMock(),
    'supabase': MagicMock(),
    'pydantic': MagicMock(),
    'jose': MagicMock(),
    'passlib.context': MagicMock()
}

class MockBaseModel:
    pass

def mock_field(*args, **kwargs):
    return MagicMock()

mock_modules['pydantic'].BaseModel = MockBaseModel
mock_modules['pydantic'].Field = mock_field
mock_modules['pydantic'].EmailStr = str

sys.path.append('.')

with patch.dict('sys.modules', mock_modules):
    from backend.server import build_product_match

@pytest.mark.asyncio
async def test_build_product_match_basic():
    p = {
        "id": "123",
        "name": "Test Shirt",
        "brand_id": "khaadi",
        "brand_name": "Khaadi",
        "brand_tier": 2,
        "price_gbp": 1500,
        "color_hex": "#FFFFFF",
        "images": ["url1"],
        "shop_url": "https://khaadi.co.uk/product1",
        "category": "Tops",
        "occasion_tags": ["casual"]
    }

    res = await build_product_match(p, "exact", "Reason test")

    assert res["id"] == "123"
    assert res["name"] == "Test Shirt"
    assert res["brand"] == "Khaadi"
    assert res["brand_tier"] == 2
    assert res["price_gbp"] == 1500
    assert res["price"] == "Rs. 1,500"
    assert res["color"] == "#FFFFFF"
    assert res["imageUrl"] == "url1"
    assert res["shopUrl"] == "https://khaadi.co.uk/product1"
    assert res["matchTier"] == "exact"
    assert res["matchReason"] == "Reason test"
    assert res["category"] == "Tops"
    assert res["occasion_tags"] == ["casual"]


@pytest.mark.asyncio
async def test_build_product_match_missing_fields():
    # Test handling of missing fields (using fallbacks)
    p = {}

    res = await build_product_match(p, "alternative", "Fallback reason")

    assert res["id"] is not None
    assert res["name"] == "Fashion Item"
    assert res["brand"] == "Unknown"
    assert res["brand_tier"] == 1
    assert res["price_gbp"] == 0
    assert res["price"] == "—"
    assert res["color"] == "#C9A96E"
    assert res["imageUrl"] is None
    assert res["shopUrl"] == "https://www.google.com/search?q=+Pakistan+fashion"
    assert res["matchTier"] == "alternative"
    assert res["matchReason"] == "Fallback reason"
    assert res["category"] is None
    assert res["occasion_tags"] == []

@pytest.mark.asyncio
async def test_build_product_match_price_raw():
    # Test that price_raw takes precedence over price_gbp
    p = {
        "price_gbp": 1000,
        "price_raw": "Rs. 999",
    }

    res = await build_product_match(p, "exact", "")
    assert res["price"] == "Rs. 999"
    assert res["price_gbp"] == 1000

@pytest.mark.asyncio
async def test_build_product_match_shop_url_fallback():
    # Test fallback to brand URL if shop_url is missing
    p = {
        "brand_id": "maria_b",
        "shop_url": ""  # Should fall back to https://mariab.pk from BRAND_SHOP_URLS
    }
    res = await build_product_match(p, "exact", "")
    assert res["shopUrl"] == "https://mariab.pk"

@pytest.mark.asyncio
async def test_build_product_match_shop_url_search_fallback():
    # Test fallback to search URL if brand URL and shop_url are missing
    p = {
        "brand_id": "unknown_brand",
        "brand_name": "My Brand",
        "shop_url": ""
    }
    res = await build_product_match(p, "exact", "")
    assert res["shopUrl"] == "https://www.google.com/search?q=My+Brand+Pakistan+fashion"

@pytest.mark.asyncio
async def test_build_product_match_invalid_scraped_url():
    # Test fallback if scraped url doesn't start with http
    p = {
        "brand_id": "khaadi",
        "shop_url": "invalid_url"
    }
    res = await build_product_match(p, "exact", "")
    assert res["shopUrl"] == "https://khaadi.co.uk"


@pytest.mark.asyncio
async def test_build_product_match_price_gbp_formats():
    # Test that price_gbp formats cleanly when no price_raw exists
    p = {
        "price_gbp": 15000,
    }
    res = await build_product_match(p, "exact", "")
    assert res["price"] == "Rs. 15,000"

@pytest.mark.asyncio
async def test_build_product_match_color_fallbacks():
    # 1. color_hex is primary
    p1 = { "color_hex": "#111111", "color": "#222222" }
    res1 = await build_product_match(p1, "exact", "")
    assert res1["color"] == "#111111"

    # 2. color is secondary
    p2 = { "color": "#222222" }
    res2 = await build_product_match(p2, "exact", "")
    assert res2["color"] == "#222222"

    # 3. fallback #C9A96E
    p3 = {}
    res3 = await build_product_match(p3, "exact", "")
    assert res3["color"] == "#C9A96E"

@pytest.mark.asyncio
async def test_build_product_match_images_list():
    # Ensure it extracts the first item, or None
    p1 = { "images": ["image1.jpg", "image2.jpg"] }
    res1 = await build_product_match(p1, "exact", "")
    assert res1["imageUrl"] == "image1.jpg"

    p2 = { "images": [] }
    res2 = await build_product_match(p2, "exact", "")
    assert res2["imageUrl"] is None
