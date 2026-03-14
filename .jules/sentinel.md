## 2025-02-27 - [Hardcoded JWT Secret and Permissive CORS]
**Vulnerability:** A hardcoded `JWT_SECRET` fallback and `allow_origins=["*"]` with `allow_credentials=True` were present in the backend.
**Learning:** Default development fallbacks were pushed to production-ready code, allowing auth bypass if the environment wasn't configured, and exposing the API to CSRF risks.
**Prevention:** Always fail securely by raising an error on missing critical secrets instead of providing a fallback. Configure CORS using environment variables for specific domains.
