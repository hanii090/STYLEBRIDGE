import sys
from unittest.mock import MagicMock, AsyncMock

def mock_decorator(*args, **kwargs):
    def decorator(func):
        return func
    return decorator

fastapi_mock = MagicMock()
fastapi_mock.APIRouter = MagicMock()
fastapi_mock.APIRouter.return_value.get = mock_decorator
fastapi_mock.APIRouter.return_value.post = mock_decorator
fastapi_mock.APIRouter.return_value.patch = mock_decorator
fastapi_mock.APIRouter.return_value.delete = mock_decorator
sys.modules['fastapi'] = fastapi_mock
sys.modules['fastapi.security'] = MagicMock()
sys.modules['fastapi.responses'] = MagicMock()
sys.modules['dotenv'] = MagicMock()
sys.modules['starlette.middleware.cors'] = MagicMock()
slowapi_mock = MagicMock()
slowapi_mock.Limiter.return_value.limit = mock_decorator
sys.modules['slowapi'] = slowapi_mock
sys.modules['slowapi.util'] = MagicMock()
sys.modules['slowapi.errors'] = MagicMock()
sys.modules['supabase'] = MagicMock()
sys.modules['pydantic'] = MagicMock()
sys.modules['pydantic'].BaseModel = type('BaseModel', (object,), {})
def Field(*args, **kwargs): return None
sys.modules['pydantic'].Field = Field
sys.modules['pydantic'].EmailStr = str
sys.modules['passlib.context'] = MagicMock()
sys.modules['jose'] = MagicMock()
sys.modules['httpx'] = MagicMock()

import asyncio
import time
from backend.server import generate_outfit, get_supabase
import backend.server

class DummyLlmClient:
    def __init__(self, api_key, system_message):
        self.api_key = api_key
        self.system_message = system_message
    async def ask(self, text, image_base64=None):
        return """
        {
            "style_notes": "A beautiful outfit",
            "score": 90,
            "products": [
                {"brand": "Maria B", "category": "Dress", "color": "#ff0000"},
                {"brand": "Khaadi", "category": "Shoes", "color": "#000000"},
                {"brand": "Sana Safinaz", "category": "Accessory", "color": "#ffffff"}
            ]
        }
        """
backend.server._LlmClient = DummyLlmClient

mock_sb = MagicMock()
backend.server._sb_client = mock_sb

async def mock_sb_fn(fn):
    return fn()
backend.server._sb = mock_sb_fn

class MockTable:
    def __init__(self, name):
        self.name = name
    def select(self, *args, **kwargs): return self
    def ilike(self, *args, **kwargs): return self
    def limit(self, *args, **kwargs): return self
    def execute(self, *args, **kwargs):
        class Result:
            data = [{"images": ["http://example.com/image.jpg"]}]
        return Result()

mock_sb.table.return_value = MockTable('products')

async def run_baseline():
    req = MagicMock()
    req.occasion = "wedding"
    req.mood = "festive"
    req.anchor_item = None
    req.wardrobe_summary = None

    mock_sb.table.reset_mock()
    start = time.time()
    res = await generate_outfit(req)
    end = time.time()

    print(f"Time taken: {end - start:.4f}s")
    print(f"Table called {mock_sb.table.call_count} times")
    if res.get('success'):
        print(f"Products: {len(res['outfit']['products'])}")

if __name__ == "__main__":
    asyncio.run(run_baseline())
