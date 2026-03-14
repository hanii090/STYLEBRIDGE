from unittest.mock import patch
from backend.server import hash_password, verify_password

@patch("backend.server.pwd_context")
def test_hash_password(mock_pwd_context):
    mock_pwd_context.hash.return_value = "mock_hashed_password"

    password = "my_secure_password"
    hashed = hash_password(password)

    assert hashed == "mock_hashed_password"
    mock_pwd_context.hash.assert_called_once_with(password)

@patch("backend.server.pwd_context")
def test_verify_password(mock_pwd_context):
    mock_pwd_context.verify.return_value = True

    assert verify_password("my_secure_password", "mock_hashed_password") is True
    mock_pwd_context.verify.assert_called_once_with("my_secure_password", "mock_hashed_password")

    mock_pwd_context.verify.return_value = False

    assert verify_password("wrong_password", "mock_hashed_password") is False
    mock_pwd_context.verify.assert_called_with("wrong_password", "mock_hashed_password")
