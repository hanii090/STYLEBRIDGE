from fastapi.testclient import TestClient
import sys
import os
from unittest.mock import MagicMock, patch

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

mock_supabase = MagicMock()
sys.modules['supabase'] = mock_supabase

from server import app

client = TestClient(app)

@patch('server.get_supabase')
def test_register_existing_user(mock_get_supabase):
    # Mock chain: sb.table('users').select('id').eq('email', email).limit(1).execute()
    mock_sb_instance = MagicMock()
    mock_execute = MagicMock()
    # Mocking existing user condition: existing and existing.data and len(existing.data) > 0
    mock_execute.execute.return_value.data = [{"id": "some_id"}]
    mock_sb_instance.table.return_value.select.return_value.eq.return_value.limit.return_value = mock_execute

    mock_get_supabase.return_value = mock_sb_instance

    response = client.post(
        "/api/auth/register",
        json={"email": "existing@example.com", "password": "password123", "name": "Test User"}
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"
