import pytest
import os
import sys
from unittest.mock import MagicMock, patch, AsyncMock
from datetime import datetime

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

# Set minimal env vars before importing server
os.environ.setdefault("SUPABASE_URL", "https://fake.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "fake-service-key")
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-testing")
os.environ.setdefault("GEMINI_API_KEY", "fake-gemini-key-12345")
os.environ.setdefault("TOGETHER_API_KEY", "fake-together-key-12345")


@pytest.fixture
def mock_supabase():
    """Create a fully-chained mock Supabase client."""
    mock_sb = MagicMock()
    # Make all chained calls return themselves for fluent API
    for method in ['table', 'select', 'insert', 'update', 'delete',
                   'eq', 'in_', 'or_', 'limit', 'order', 'maybe_single',
                   'upsert', 'neq']:
        getattr(mock_sb, method, MagicMock()).return_value = mock_sb
        mock_sb.table.return_value = mock_sb
        mock_sb.select.return_value = mock_sb
        mock_sb.insert.return_value = mock_sb
        mock_sb.update.return_value = mock_sb
        mock_sb.delete.return_value = mock_sb
        mock_sb.eq.return_value = mock_sb
        mock_sb.in_.return_value = mock_sb
        mock_sb.or_.return_value = mock_sb
        mock_sb.limit.return_value = mock_sb
        mock_sb.order.return_value = mock_sb
        mock_sb.maybe_single.return_value = mock_sb
        mock_sb.upsert.return_value = mock_sb
        mock_sb.neq.return_value = mock_sb
    # Default execute returns empty data
    mock_sb.execute.return_value = MagicMock(data=[])
    return mock_sb


MOCK_USER = {
    "id": "test-user-id-123",
    "email": "test@example.com",
    "name": "Test User",
    "password_hash": "$2b$12$fakehash",
    "style_preferences": [],
    "size": "M",
    "member_since": "2024-01-01T00:00:00",
    "email_confirmed": True,
}


@pytest.fixture
def mock_user():
    return MOCK_USER.copy()


@pytest.fixture
def auth_token():
    """Generate a real JWT token for test user."""
    from server import create_token
    return create_token(MOCK_USER["id"], MOCK_USER["email"])


@pytest.fixture
def auth_headers(auth_token):
    """Authorization headers with Bearer token."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.fixture
def client(mock_supabase):
    """FastAPI TestClient with mocked Supabase."""
    with patch('server.get_supabase', return_value=mock_supabase), \
         patch('server._sb_client', mock_supabase):
        from server import app
        from fastapi.testclient import TestClient
        # Disable rate limiting in tests
        with TestClient(app) as c:
            yield c
