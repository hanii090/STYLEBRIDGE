import pytest
from unittest.mock import patch, AsyncMock
import copy

import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

# Set env vars before importing server
os.environ.setdefault("SUPABASE_URL", "https://fake.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "fake-service-key")
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-testing")
os.environ.setdefault("GEMINI_API_KEY", "fake-gemini-key-12345")

from server import find_product_matches

pytestmark = pytest.mark.asyncio

# Mock data for our tests
MOCK_PRODUCTS = [
    {
        "id": "p1",
        "category": "Tops",
        "color_hex": "#FF0000",  # Red
        "occasion_tags": ["casual", "everyday"],
        "name": "Red Casual Top"
    },
    {
        "id": "p2",
        "category": "Tops",
        "color_hex": "#00FF00",  # Green
        "occasion_tags": ["formal", "evening"],
        "name": "Green Formal Top"
    },
    {
        "id": "p3",
        "category": "Tops",
        "color_hex": "#0000FF",  # Blue
        "occasion_tags": ["casual", "sport"],
        "name": "Blue Sporty Top"
    },
    {
        "id": "p4",
        "category": "Tops",
        "color_hex": "#FFFF00",  # Yellow
        "occasion_tags": ["party"],
        "name": "Yellow Party Top"
    }
]

@pytest.fixture
def mock_sb():
    """Patch _sb to run the lambda synchronously (bypass asyncio.to_thread)."""
    async def run_sync(fn):
        return fn()
    with patch('server._sb', side_effect=run_sync) as m:
        yield m

@pytest.fixture
def mock_fetch(mock_sb):
    """Patch _fetch_products_by_category to return MOCK_PRODUCTS."""
    with patch('server._fetch_products_by_category', return_value=copy.deepcopy(MOCK_PRODUCTS)) as m:
        yield m

@pytest.mark.asyncio
async def test_find_product_matches_filters_by_occasion(mock_fetch):
    """Test that products are correctly filtered by occasion when matches exist."""
    results = await find_product_matches(
        garment_type="top",
        color_hex="#FF0000",
        occasion="casual",
        limit=5
    )

    # p1 and p3 have "casual" in their occasion_tags
    assert len(results) == 2
    ids = [r["id"] for r in results]
    assert "p1" in ids
    assert "p3" in ids

@pytest.mark.asyncio
async def test_find_product_matches_any_occasion(mock_fetch):
    """Test that 'any' or empty occasion returns all products, sorted by color."""
    for occasion in ["any", "ANY", "", None]:
        results = await find_product_matches(
            garment_type="top",
            color_hex="#FF0000",
            occasion=occasion,
            limit=10
        )
        assert len(results) == 4
        # Since color is #FF0000 (Red), p1 should be first
        assert results[0]["id"] == "p1"

@pytest.mark.asyncio
async def test_find_product_matches_fallback_when_no_match(mock_fetch):
    """Test that it falls back to all products (sorted by color) if no occasion matches."""
    results = await find_product_matches(
        garment_type="top",
        color_hex="#0000FF", # Blue, so p3 is closest
        occasion="wedding", # No product has this occasion
        limit=10
    )

    # Should fallback to all 4 products
    assert len(results) == 4
    # Because color is #0000FF, p3 (Blue) should be sorted first
    assert results[0]["id"] == "p3"

@pytest.mark.asyncio
async def test_find_product_matches_color_sorting(mock_fetch):
    """Test that results are correctly sorted by color distance."""
    results = await find_product_matches(
        garment_type="top",
        color_hex="#00FF00", # Green
        occasion="any",
        limit=10
    )

    assert len(results) == 4
    assert results[0]["id"] == "p2" # p2 is Green

@pytest.mark.asyncio
async def test_find_product_matches_respects_limit(mock_fetch):
    """Test that the limit parameter restricts the number of returned items."""
    results = await find_product_matches(
        garment_type="top",
        color_hex="#FF0000",
        occasion="any",
        limit=2
    )

    assert len(results) == 2

@pytest.mark.asyncio
async def test_find_product_matches_empty_products(mock_fetch):
    """Test behavior when no products are found from DB."""
    mock_fetch.return_value = []
    results = await find_product_matches(
        garment_type="top",
        color_hex="#FF0000",
        occasion="casual"
    )
    assert results == []
