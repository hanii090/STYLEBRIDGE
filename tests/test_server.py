import sys
from unittest.mock import MagicMock

# Mock pydantic before importing server
class MockBaseModel:
    def __init__(self, **kwargs):
        for k, v in kwargs.items():
            setattr(self, k, v)

    def dict(self):
        return {k: v for k, v in self.__dict__.items()}

mock_pydantic = MagicMock()
mock_pydantic.BaseModel = MockBaseModel
mock_pydantic.Field = MagicMock(return_value=None)
mock_pydantic.EmailStr = str

sys.modules["pydantic"] = mock_pydantic

# Mock other dependencies
mock_modules = [
    "fastapi",
    "fastapi.security",
    "starlette.middleware.cors",
    "supabase",
    "passlib.context",
    "jose",
    "httpx",
    "dotenv"
]

for module_name in mock_modules:
    sys.modules[module_name] = MagicMock()

# Now we can import the function to test
from server import get_direction_context

def test_get_direction_context_western_to_desi():
    context = get_direction_context('westernToDesi')
    assert "translating Western fashion to South Asian (Desi) fashion" in context
    assert "kurtas, lehengas" in context
    assert "sherwanis, churidars" in context

def test_get_direction_context_desi_to_western():
    context = get_direction_context('desiToWestern')
    assert "translating South Asian (Desi) fashion to Western fashion" in context
    assert "blazers" in context
    assert "dresses, trousers, skirts" in context

def test_get_direction_context_fusion_default():
    context = get_direction_context('fusion')
    assert "creating a fusion outfit" in context
    assert "Western and South Asian elements" in context
    assert "crop tops" in context

def test_get_direction_context_other_default():
    context = get_direction_context('unknown')
    assert "creating a fusion outfit" in context
    assert "Western and South Asian elements" in context
