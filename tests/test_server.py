import pytest
from unittest.mock import patch
from backend.server import decode_token

@patch("backend.server.jwt.decode")
def test_decode_token_invalid(mock_jwt_decode):
    from jose import JWTError
    mock_jwt_decode.side_effect = JWTError("Invalid token")

    result = decode_token("invalid_token")
    assert result is None
    mock_jwt_decode.assert_called_once()

@patch("backend.server.jwt.decode")
def test_decode_token_valid(mock_jwt_decode):
    mock_jwt_decode.return_value = {"sub": "123", "email": "test@example.com"}

    result = decode_token("valid_token")
    assert result == {"sub": "123", "email": "test@example.com"}
    mock_jwt_decode.assert_called_once()
