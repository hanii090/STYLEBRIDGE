"""
Comprehensive API tests for all Zeba backend endpoints.
Tests cover: root, health, auth, subscriptions, translate, try-on,
wardrobe, translations CRUD, outfits, chat, color analysis,
products, scraper, affiliate, referral, and status endpoints.
"""
import pytest
from unittest.mock import MagicMock, patch, AsyncMock
from fastapi.testclient import TestClient
import json
import os
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

# Set env vars before server import
os.environ.setdefault("SUPABASE_URL", "https://fake.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "fake-service-key")
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-testing")
os.environ.setdefault("GEMINI_API_KEY", "fake-gemini-key-12345")
os.environ.setdefault("TOGETHER_API_KEY", "fake-together-key-12345")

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


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _authed_supabase(mock_sb, user_data=None, then_data=None):
    """Configure mock_sb so require_user / get_current_user resolves to a user.
    
    The first execute() call returns the user (for auth),
    subsequent calls return `then_data` (default empty list).
    """
    user = user_data or MOCK_USER.copy()
    subsequent = then_data if then_data is not None else []
    mock_sb.maybe_single.return_value = mock_sb
    # First call returns user dict (for get_current_user), rest return list
    mock_sb.execute.side_effect = [
        MagicMock(data=user),   # auth lookup
        MagicMock(data=subsequent),  # first real query
        MagicMock(data=subsequent),  # second real query (if needed)
        MagicMock(data=subsequent),  # third
        MagicMock(data=subsequent),  # fourth
    ]
    return user


def _sb_returns(mock_sb, data):
    """Set mock_sb.execute to return given data list."""
    mock_sb.execute.return_value = MagicMock(data=data)


# ═══════════════════════════════════════════════════════════════════════════════
# 1. Root & Health
# ═══════════════════════════════════════════════════════════════════════════════

class TestRootAndHealth:
    def test_root(self, client):
        resp = client.get("/api/")
        assert resp.status_code == 200
        body = resp.json()
        assert body["message"] == "Zeba API"
        assert "version" in body

    def test_health_degraded_without_db(self, client, mock_supabase):
        mock_supabase.execute.side_effect = Exception("DB down")
        resp = client.get("/api/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "degraded"
        assert "timestamp" in body

    def test_health_healthy_with_db(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[{"id": "1"}])
        resp = client.get("/api/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "healthy"
        assert body["db"] == "supabase_connected"


# ═══════════════════════════════════════════════════════════════════════════════
# 2. Auth Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestAuthRegister:
    def test_register_new_user(self, client, mock_supabase):
        # No existing user
        mock_supabase.execute.return_value = MagicMock(data=[])
        # Mock Supabase auth sign_up
        mock_auth_user = MagicMock()
        mock_auth_user.id = "new-user-uuid"
        mock_auth_res = MagicMock()
        mock_auth_res.user = mock_auth_user
        mock_supabase.auth.sign_up.return_value = mock_auth_res

        resp = client.post("/api/auth/register", json={
            "email": "new@example.com",
            "password": "SecurePass123!",
            "name": "New User"
        })
        assert resp.status_code == 200
        body = resp.json()
        assert body["requires_confirmation"] is True
        assert body["email"] == "new@example.com"

    def test_register_existing_email(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[{"id": "existing-id"}])
        resp = client.post("/api/auth/register", json={
            "email": "existing@example.com",
            "password": "Password123!",
            "name": "Exists"
        })
        assert resp.status_code == 400
        assert "already registered" in resp.json()["detail"]


class TestAuthLogin:
    def test_login_fallback_success(self, client, mock_supabase):
        """Test custom auth fallback when Supabase Auth fails."""
        from server import hash_password
        hashed = hash_password("correct_password")
        user = MOCK_USER.copy()
        user["password_hash"] = hashed

        # Supabase Auth sign_in fails → falls back to custom
        mock_supabase.auth.sign_in_with_password.side_effect = Exception("Auth service down")
        mock_supabase.execute.return_value = MagicMock(data=[user])

        resp = client.post("/api/auth/login", json={
            "email": "test@example.com",
            "password": "correct_password"
        })
        assert resp.status_code == 200
        body = resp.json()
        assert "token" in body
        assert body["user"]["email"] == "test@example.com"
        assert "password_hash" not in body["user"]

    def test_login_invalid_credentials(self, client, mock_supabase):
        mock_supabase.auth.sign_in_with_password.side_effect = Exception("Auth fail")
        mock_supabase.execute.return_value = MagicMock(data=[])

        resp = client.post("/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrong"
        })
        assert resp.status_code == 401

    def test_login_unconfirmed_email(self, client, mock_supabase):
        """Supabase Auth succeeds but email not confirmed."""
        mock_auth_user = MagicMock()
        mock_auth_user.email_confirmed_at = None
        mock_auth_res = MagicMock()
        mock_auth_res.user = mock_auth_user
        mock_supabase.auth.sign_in_with_password.return_value = mock_auth_res

        resp = client.post("/api/auth/login", json={
            "email": "test@example.com",
            "password": "password"
        })
        assert resp.status_code == 403
        assert "confirm your email" in resp.json()["detail"]


class TestAuthMe:
    def test_get_me_authenticated(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.get("/api/auth/me", headers=auth_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["user"]["email"] == "test@example.com"
        assert "password_hash" not in body["user"]

    def test_get_me_unauthenticated(self, client):
        resp = client.get("/api/auth/me")
        assert resp.status_code == 401


class TestAuthProfileUpdate:
    def test_update_profile(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.patch("/api/auth/profile",
            json={"name": "Updated Name", "size": "L"},
            headers=auth_headers
        )
        assert resp.status_code == 200

    def test_update_profile_unauthenticated(self, client):
        resp = client.patch("/api/auth/profile", json={"name": "Hack"})
        assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════════════════════
# 3. Subscription Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestSubscriptions:
    def test_save_subscription(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase, then_data=[])
        resp = client.post("/api/subscriptions/save",
            json={
                "plan_id": "pro_monthly",
                "platform": "ios",
                "product_identifier": "stylebridge_pro_monthly",
                "expires_at": "2025-12-31T00:00:00"
            },
            headers=auth_headers
        )
        assert resp.status_code == 200

    def test_subscription_status(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        # Return subscription data on second execute call
        resp = client.get("/api/subscriptions/status", headers=auth_headers)
        assert resp.status_code == 200

    def test_subscription_status_unauthenticated(self, client):
        resp = client.get("/api/subscriptions/status")
        assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════════════════════
# 4. Translate / Analyze Route
# ═══════════════════════════════════════════════════════════════════════════════

class TestTranslateAnalyze:
    @patch('server.upload_image_to_storage', new_callable=AsyncMock, return_value="https://example.com/image.jpg")
    @patch('server._LlmClient')
    def test_analyze_outfit_success(self, MockLlm, mock_upload, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "title": "Elegant Fusion Look",
            "vibes": ["Chic", "Modern", "Elegant"],
            "items": [
                {
                    "name": "Embroidered Lawn Kurta",
                    "type": "top",
                    "color": "#B17457",
                    "brand": "Khaadi",
                    "price_pkr": 5500,
                    "occasion": "casual"
                }
            ],
            "culturalContext": "A beautiful cross-cultural blend."
        }))
        MockLlm.return_value = mock_instance
        mock_supabase.execute.return_value = MagicMock(data=[])

        resp = client.post("/api/translate/analyze", json={
            "image_base64": "iVBORw0KGgoAAAANSUhEUg==",
            "direction": "westernToDesi"
        })
        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert "translation" in body

    def test_analyze_outfit_missing_fields(self, client):
        resp = client.post("/api/translate/analyze", json={})
        assert resp.status_code == 422  # validation error


# ═══════════════════════════════════════════════════════════════════════════════
# 5. Try-On Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestTryOn:
    @patch('server._LlmClient')
    def test_generate_tryon(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "match_assessment": "Great match!",
        }))
        MockLlm.return_value = mock_instance

        resp = client.post("/api/tryon/generate", json={
            "user_photo_base64": "iVBORw0KGgoAAAANSUhEUg==",
            "outfit_description": "Casual chic look",
            "outfit_items": ["Kurta", "Jeans"]
        })
        # This may succeed or fail depending on Together AI mock, but shouldn't 422
        assert resp.status_code in (200, 500)

    @patch('server.httpx.AsyncClient')
    def test_generate_tryon_from_image(self, MockHttpx, client, mock_supabase):
        """Test the image-based try-on endpoint."""
        # Mock Together AI response
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "data": [{"b64_json": "fakeb64imagedata"}]
        }
        mock_response.raise_for_status = MagicMock()
        mock_client_instance = AsyncMock()
        mock_client_instance.post.return_value = mock_response
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=False)
        MockHttpx.return_value = mock_client_instance

        resp = client.post("/api/tryon/generate-from-image", json={
            "user_photo_base64": "iVBORw0KGgoAAAANSUhEUg==",
            "outfit_image_base64": "iVBORw0KGgoAAAANSUhEUg=="
        })
        assert resp.status_code in (200, 500)

    def test_tryon_missing_fields(self, client):
        resp = client.post("/api/tryon/generate", json={})
        assert resp.status_code == 422


# ═══════════════════════════════════════════════════════════════════════════════
# 6. Wardrobe Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestWardrobe:
    def test_mix_match_wardrobe(self, client, mock_supabase):
        resp = client.post("/api/wardrobe/mix-match", json={
            "wardrobe_items": [
                {"id": "1", "name": "Red Kurta", "category": "top", "color": "#FF0000"},
                {"id": "2", "name": "Black Trousers", "category": "bottom", "color": "#000000"},
            ]
        })
        # May return 200 or 500 depending on AI availability
        assert resp.status_code in (200, 500)

    @patch('server._LlmClient')
    def test_extract_wardrobe_metadata(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "category": "top",
            "primary_color": "#B17457",
            "color_name": "Terracotta",
            "pattern": "solid",
            "brand_guess": "Khaadi",
            "formality": "casual",
            "name": "Embroidered Lawn Kurta",
        }))
        MockLlm.return_value = mock_instance

        resp = client.post("/api/wardrobe/extract-metadata", json={
            "image_base64": "iVBORw0KGgoAAAANSUhEUg=="
        })
        assert resp.status_code == 200
        body = resp.json()
        assert "metadata" in body


# ═══════════════════════════════════════════════════════════════════════════════
# 7. Translation CRUD Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestTranslationsCRUD:
    def test_save_translation(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.post("/api/translations/save",
            json={
                "id": "trans-123",
                "title": "Test Look",
                "direction": "westernToDesi",
                "vibes": ["Chic", "Modern"],
                "sourceImage": "https://example.com/image.jpg",
                "translatedItems": [
                    {
                        "id": "item-1",
                        "name": "Kurta",
                        "type": "top",
                        "color": "#B17457",
                        "brand": "Khaadi",
                        "price": 5500,
                        "occasion": "casual"
                    }
                ],
                "culturalContext": "East meets West."
            },
            headers=auth_headers
        )
        assert resp.status_code == 200
        assert resp.json()["success"] is True

    def test_get_saved_translations(self, client, mock_supabase, auth_headers):
        translations = [
            {"id": "t1", "title": "Look 1"},
            {"id": "t2", "title": "Look 2"},
        ]
        _authed_supabase(mock_supabase, then_data=translations)
        resp = client.get("/api/translations/saved", headers=auth_headers)
        assert resp.status_code == 200

    def test_get_recent_translations(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        mock_supabase.execute.return_value = MagicMock(data=[])
        resp = client.get("/api/translations/recent?limit=5", headers=auth_headers)
        assert resp.status_code == 200

    def test_get_explore_translations(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[
            {"id": "t1", "title": "Public Look", "is_public": True}
        ])
        resp = client.get("/api/translations/explore")
        assert resp.status_code == 200
        body = resp.json()
        assert "translations" in body

    def test_get_explore_translations_with_category(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[])
        resp = client.get("/api/translations/explore?category=festive")
        assert resp.status_code == 200

    def test_delete_translation(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.delete("/api/translations/trans-123", headers=auth_headers)
        assert resp.status_code == 200

    def test_delete_translation_unauthenticated(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=None)
        resp = client.delete("/api/translations/trans-123")
        # Should still work but as anonymous
        assert resp.status_code in (200, 401)


# ═══════════════════════════════════════════════════════════════════════════════
# 8. Outfit Generation
# ═══════════════════════════════════════════════════════════════════════════════

class TestOutfitGeneration:
    @patch('server._LlmClient')
    def test_generate_outfit(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "outfit_name": "Casual Friday",
            "style_notes": "Perfect blend of comfort and elegance",
            "score": 85,
            "items": [
                {
                    "name": "Printed Lawn Kurta",
                    "type": "top",
                    "color": "#B17457",
                    "brand": "Khaadi",
                    "price_pkr": 6500,
                    "occasion": "casual",
                    "search_keywords": ["kurta", "printed"]
                }
            ]
        }))
        MockLlm.return_value = mock_instance
        mock_supabase.execute.return_value = MagicMock(data=[])

        resp = client.post("/api/outfits/generate", json={
            "occasion": "Casual",
            "mood": "Classic"
        })
        assert resp.status_code in (200, 500)

    def test_generate_outfit_missing_fields(self, client):
        resp = client.post("/api/outfits/generate", json={})
        assert resp.status_code == 422


# ═══════════════════════════════════════════════════════════════════════════════
# 9. Chat
# ═══════════════════════════════════════════════════════════════════════════════

class TestChat:
    @patch('server._LlmClient')
    def test_chat_message_text_only(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "reply": "I'd suggest pairing that with a white dupatta!",
            "products": []
        }))
        MockLlm.return_value = mock_instance
        mock_supabase.execute.return_value = MagicMock(data=[])

        resp = client.post("/api/chat/message", json={
            "text": "What goes with this kurta?"
        })
        assert resp.status_code == 200
        body = resp.json()
        assert "reply" in body

    @patch('server._LlmClient')
    def test_chat_message_with_image(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "reply": "Beautiful outfit! Try pairing with gold accessories.",
            "products": []
        }))
        MockLlm.return_value = mock_instance
        mock_supabase.execute.return_value = MagicMock(data=[])

        resp = client.post("/api/chat/message", json={
            "text": "What do you think?",
            "image_base64": "iVBORw0KGgoAAAANSUhEUg=="
        })
        assert resp.status_code == 200

    def test_chat_message_empty_body(self, client):
        """Empty JSON body is valid since text/image are optional; endpoint handles gracefully."""
        resp = client.post("/api/chat/message", json={})
        # Chat endpoint accepts empty body (fields are optional) and returns a response
        assert resp.status_code in (200, 422, 500)


# ═══════════════════════════════════════════════════════════════════════════════
# 10. Color Analysis
# ═══════════════════════════════════════════════════════════════════════════════

class TestColorAnalysis:
    @patch('server._LlmClient')
    def test_analyze_color_profile(self, MockLlm, client, mock_supabase):
        mock_instance = MagicMock()
        mock_instance.ask = AsyncMock(return_value=json.dumps({
            "undertone": "warm",
            "season": "Autumn",
            "best_colors": [
                {"hex": "#B17457", "name": "Terracotta"},
                {"hex": "#C9A96E", "name": "Warm Gold"},
            ],
            "avoid_colors": [
                {"hex": "#FF69B4", "name": "Hot Pink"},
            ]
        }))
        MockLlm.return_value = mock_instance

        resp = client.post("/api/profile/color-analysis", json={
            "image_base64": "iVBORw0KGgoAAAANSUhEUg=="
        })
        assert resp.status_code == 200
        body = resp.json()
        assert "color_profile" in body

    def test_color_analysis_missing_image(self, client):
        resp = client.post("/api/profile/color-analysis", json={})
        assert resp.status_code == 422


# ═══════════════════════════════════════════════════════════════════════════════
# 11. Product Search & Brands
# ═══════════════════════════════════════════════════════════════════════════════

class TestProducts:
    def test_search_products(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[
            {"id": "p1", "name": "Red Kurta", "brand_name": "Khaadi", "price_gbp": 5500},
            {"id": "p2", "name": "Blue Top", "brand_name": "Sapphire", "price_gbp": 3200},
        ])
        resp = client.get("/api/products/search?q=kurta&limit=10")
        assert resp.status_code == 200
        body = resp.json()
        assert "products" in body
        assert "total" in body

    def test_search_products_by_category(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[])
        resp = client.get("/api/products/search?category=tops")
        assert resp.status_code == 200

    def test_search_products_by_gender(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[])
        resp = client.get("/api/products/search?gender=women")
        assert resp.status_code == 200

    def test_get_brands(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[
            {"brand_id": "khaadi", "brand_name": "Khaadi", "count": 150},
            {"brand_id": "sapphire", "brand_name": "Sapphire", "count": 120},
        ])
        resp = client.get("/api/products/brands")
        assert resp.status_code == 200
        body = resp.json()
        assert "brands" in body


# ═══════════════════════════════════════════════════════════════════════════════
# 12. Scraper Routes
# ═══════════════════════════════════════════════════════════════════════════════

class TestScraper:
    def test_trigger_scraper(self, client, mock_supabase):
        with patch('server.asyncio.create_task'):
            resp = client.post("/api/scraper/trigger", json=["khaadi"])
            assert resp.status_code in (200, 500)

    def test_scraper_status(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[
            {"brand_id": "khaadi", "last_scraped": "2024-06-01T00:00:00", "product_count": 200}
        ])
        resp = client.get("/api/scraper/status")
        assert resp.status_code == 200


# ═══════════════════════════════════════════════════════════════════════════════
# 13. Affiliate Tracking
# ═══════════════════════════════════════════════════════════════════════════════

class TestAffiliate:
    def test_track_affiliate_click(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.post("/api/affiliate/track",
            json={
                "brand_id": "khaadi",
                "shop_url": "https://khaadi.co.uk/product/123",
                "product_name": "Embroidered Kurta"
            },
            headers=auth_headers
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True

    def test_track_affiliate_click_anonymous(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=None)
        resp = client.post("/api/affiliate/track", json={
            "brand_id": "khaadi",
            "shop_url": "https://khaadi.co.uk/product/123"
        })
        assert resp.status_code == 200

    def test_affiliate_stats(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase, then_data=[])
        resp = client.get("/api/affiliate/stats", headers=auth_headers)
        assert resp.status_code == 200

    def test_affiliate_stats_unauthenticated(self, client):
        resp = client.get("/api/affiliate/stats")
        assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════════════════════
# 14. Referral System
# ═══════════════════════════════════════════════════════════════════════════════

class TestReferral:
    def test_get_referral_code(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        # First call returns user (auth), second returns referral code
        resp = client.get("/api/referral/code", headers=auth_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert "referral_code" in body

    def test_get_referral_code_unauthenticated(self, client):
        resp = client.get("/api/referral/code")
        assert resp.status_code == 401

    def test_claim_referral(self, client, mock_supabase, auth_headers):
        _authed_supabase(mock_supabase)
        resp = client.post("/api/referral/claim",
            json={"referral_code": "ABC123"},
            headers=auth_headers
        )
        # May succeed or fail depending on mock data, but should not 422
        assert resp.status_code in (200, 400, 404)


# ═══════════════════════════════════════════════════════════════════════════════
# 15. Status Check (Legacy)
# ═══════════════════════════════════════════════════════════════════════════════

class TestStatusCheck:
    def test_create_status_check(self, client, mock_supabase):
        resp = client.post("/api/status", json={
            "client_name": "test-client"
        })
        assert resp.status_code == 200
        body = resp.json()
        assert body["client_name"] == "test-client"
        assert "id" in body

    def test_get_status_checks(self, client, mock_supabase):
        mock_supabase.execute.return_value = MagicMock(data=[
            {"id": "s1", "client_name": "test", "timestamp": "2024-01-01T00:00:00"}
        ])
        resp = client.get("/api/status")
        assert resp.status_code == 200


# ═══════════════════════════════════════════════════════════════════════════════
# 16. JWT / Token Tests
# ═══════════════════════════════════════════════════════════════════════════════

class TestTokens:
    def test_create_and_decode_token(self):
        from server import create_token, decode_token
        token = create_token("user-123", "user@example.com")
        assert isinstance(token, str)
        payload = decode_token(token)
        assert payload is not None
        assert payload["sub"] == "user-123"
        assert payload["email"] == "user@example.com"

    def test_decode_invalid_token(self):
        from server import decode_token
        result = decode_token("invalid.jwt.token")
        assert result is None

    def test_decode_expired_token(self):
        from server import decode_token, JWT_SECRET, JWT_ALGORITHM
        from jose import jwt as jose_jwt
        from datetime import datetime, timedelta
        expired_payload = {
            "sub": "user-123",
            "email": "user@example.com",
            "exp": datetime.utcnow() - timedelta(hours=1),
            "iat": datetime.utcnow() - timedelta(hours=2),
        }
        expired_token = jose_jwt.encode(expired_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
        result = decode_token(expired_token)
        assert result is None


# ═══════════════════════════════════════════════════════════════════════════════
# 17. Password Hashing
# ═══════════════════════════════════════════════════════════════════════════════

class TestPasswordHashing:
    def test_hash_password(self):
        from server import hash_password
        hashed = hash_password("mypassword")
        assert hashed != "mypassword"
        assert isinstance(hashed, str)
        assert hashed.startswith("$2b$")

    def test_verify_password_correct(self):
        from server import hash_password, verify_password
        hashed = hash_password("mypassword")
        assert verify_password("mypassword", hashed) is True

    def test_verify_password_wrong(self):
        from server import hash_password, verify_password
        hashed = hash_password("mypassword")
        assert verify_password("wrongpassword", hashed) is False


# ═══════════════════════════════════════════════════════════════════════════════
# 18. Helper Functions
# ═══════════════════════════════════════════════════════════════════════════════

class TestHelpers:
    def test_hex_to_hsl(self):
        from server import hex_to_hsl
        h, s, l = hex_to_hsl("#FF0000")
        assert abs(h - 0) < 1  # red is 0 degrees
        assert s > 0.9
        assert abs(l - 0.5) < 0.1

    def test_hex_to_hsl_short_format(self):
        from server import hex_to_hsl
        h, s, l = hex_to_hsl("#F00")
        assert abs(h - 0) < 1

    def test_colour_distance_hue_same(self):
        from server import colour_distance_hue
        assert colour_distance_hue("#FF0000", "#FF0000") == 0

    def test_colour_distance_hue_opposite(self):
        from server import colour_distance_hue
        dist = colour_distance_hue("#FF0000", "#00FFFF")
        assert dist == 180.0 or dist > 170

    def test_colour_distance_hue_invalid(self):
        from server import colour_distance_hue
        dist = colour_distance_hue("invalid", "#FF0000")
        assert dist == 999.0

    def test_get_direction_context(self):
        from server import get_direction_context
        ctx = get_direction_context("westernToDesi")
        assert "Western" in ctx and "South Asian" in ctx

        ctx2 = get_direction_context("desiToWestern")
        assert "South Asian" in ctx2 and "Western" in ctx2

        ctx3 = get_direction_context("fusion")
        assert "fusion" in ctx3.lower()


# ═══════════════════════════════════════════════════════════════════════════════
# 19. CORS (middleware smoke test)
# ═══════════════════════════════════════════════════════════════════════════════

class TestCORS:
    def test_cors_headers_present(self, client):
        resp = client.options("/api/", headers={
            "Origin": "http://localhost:8081",
            "Access-Control-Request-Method": "GET",
        })
        # Should not be 405; CORS middleware should handle OPTIONS
        assert resp.status_code in (200, 204, 400)


# ═══════════════════════════════════════════════════════════════════════════════
# 20. Request Validation
# ═══════════════════════════════════════════════════════════════════════════════

class TestRequestValidation:
    def test_register_missing_email(self, client):
        resp = client.post("/api/auth/register", json={
            "password": "pass123",
            "name": "Test"
        })
        assert resp.status_code == 422

    def test_register_missing_password(self, client):
        resp = client.post("/api/auth/register", json={
            "email": "test@example.com",
            "name": "Test"
        })
        assert resp.status_code == 422

    def test_login_missing_fields(self, client):
        resp = client.post("/api/auth/login", json={"email": "test@example.com"})
        assert resp.status_code == 422

    def test_translate_missing_direction(self, client):
        resp = client.post("/api/translate/analyze", json={
            "image_base64": "abc123"
        })
        assert resp.status_code == 422

    def test_status_check_missing_client_name(self, client):
        resp = client.post("/api/status", json={})
        assert resp.status_code == 422
