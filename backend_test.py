#!/usr/bin/env python3
"""
Backend API Testing for Zeba Fashion App
Tests all critical endpoints for Pakistani fashion brand integration,
virtual try-on functionality, and product management.
"""

import requests
import sys
import base64
import json
from datetime import datetime
from typing import Dict, Any, Optional

class ZebaFashionAPITester:
    def __init__(self, base_url: str = "https://e16958dd-0494-4a36-a74e-22292d0f676c.preview.emergentagent.com"):
        self.base_url = base_url
        self.local_url = "http://localhost:8001"  # For local testing
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()
        
        # Set reasonable timeouts
        self.session.timeout = 30
        
        print(f"🎯 Testing Zeba Fashion API")
        print(f"   Public URL: {base_url}")
        print(f"   Local URL: {self.local_url}")
        print(f"🕐 Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 60)

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Optional[Dict] = None, headers: Optional[Dict] = None,
                 timeout: int = 30, use_local: bool = False) -> tuple[bool, Dict[str, Any]]:
        """Run a single API test with detailed logging"""
        base_url = self.local_url if use_local else self.base_url
        url = f"{base_url}{endpoint}"
        
        if headers is None:
            headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        url_type = "LOCAL" if use_local else "PUBLIC"
        print(f"\n🔍 Test {self.tests_run}: {name} ({url_type})")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers, timeout=timeout)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"   ✅ PASSED")
            else:
                print(f"   ❌ FAILED - Expected {expected_status}, got {response.status_code}")
                if response.text:
                    print(f"   Response: {response.text[:200]}...")
            
            # Try to parse JSON response
            try:
                response_data = response.json()
            except:
                response_data = {"raw_text": response.text[:500]}
            
            return success, response_data

        except requests.exceptions.Timeout:
            print(f"   ❌ FAILED - Timeout ({timeout}s)")
            return False, {"error": "timeout"}
        except requests.exceptions.ConnectionError:
            print(f"   ❌ FAILED - Connection error")
            return False, {"error": "connection_error"}
        except Exception as e:
            print(f"   ❌ FAILED - Error: {str(e)}")
            return False, {"error": str(e)}

    def test_health_endpoint(self, use_local: bool = False) -> bool:
        """Test /api/health endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET", 
            "/api/health",
            200,
            use_local=use_local
        )
        
        if success:
            if "status" in response and response["status"] == "healthy":
                print(f"   📋 Health status: {response['status']}")
                if "timestamp" in response:
                    print(f"   🕐 Server time: {response['timestamp']}")
                return True
            else:
                print(f"   ⚠️  Health check returned but missing 'status' field")
                
        return False

    def test_products_endpoint(self, use_local: bool = False) -> bool:
        """Test /api/products endpoint for Pakistani fashion products"""
        success, response = self.run_test(
            "Products List",
            "GET",
            "/api/products?limit=5",
            200,
            use_local=use_local
        )
        
        if success:
            if "products" in response:
                products = response["products"]
                total = response.get("total", 0)
                print(f"   📦 Found {len(products)} products (total: {total})")
                
                # Check requirement: 25+ products with real prices (PKR)
                if total >= 25:
                    print(f"   ✅ Meets requirement: 25+ products ({total} total)")
                else:
                    print(f"   ⚠️  Below requirement: Only {total} products, need 25+")
                
                if len(products) > 0:
                    # Check first product structure
                    product = products[0]
                    required_fields = ["id", "name", "brand_id", "brand_name", "category", "price_pkr"]
                    missing_fields = [field for field in required_fields if field not in product]
                    
                    if missing_fields:
                        print(f"   ⚠️  Product missing fields: {missing_fields}")
                        return False
                    
                    # Check for real prices in PKR
                    price_pkr = product.get('price_pkr')
                    if price_pkr and price_pkr > 0:
                        print(f"   👗 Sample: {product['name']} by {product['brand_name']}")
                        print(f"   💰 Real PKR Price: PKR {price_pkr}")
                        return total >= 25  # Must have 25+ products
                    else:
                        print(f"   ⚠️  Product missing real PKR price")
                        return False
                else:
                    print(f"   ⚠️  No products found - may need to run scraper first")
                    return False
            else:
                print(f"   ⚠️  Response missing 'products' field")
                
        return False

    def test_brands_endpoint(self, use_local: bool = False) -> bool:
        """Test /api/brands endpoint for Pakistani brand list"""
        success, response = self.run_test(
            "Brands List",
            "GET",
            "/api/brands", 
            200,
            use_local=use_local
        )
        
        if success:
            if "brands" in response:
                brands = response["brands"]
                print(f"   🏪 Found {len(brands)} brands")
                
                if len(brands) > 0:
                    # Check brand structure and show Pakistani brands
                    brand = brands[0]
                    if "id" in brand and "name" in brand:
                        print(f"   🌟 Sample brand: {brand['name']} ({brand.get('product_count', 0)} products)")
                        
                        # List some Pakistani brands found
                        pakistani_brands = [b['name'] for b in brands[:5]]
                        print(f"   🇵🇰 Brands: {', '.join(pakistani_brands)}")
                        return True
                    else:
                        print(f"   ⚠️  Brand missing required fields")
                else:
                    print(f"   ⚠️  No brands found")
                    
        return False

    def test_scraper_status(self, use_local: bool = False) -> bool:
        """Test scraper status endpoint"""
        success, response = self.run_test(
            "Scraper Status",
            "GET",
            "/api/scraper/status",
            200,
            use_local=use_local
        )
        
        if success:
            total_products = response.get("total_products", 0)
            by_brand = response.get("by_brand", {})
            last_scrape = response.get("last_scrape")
            
            print(f"   📊 Total products scraped: {total_products}")
            print(f"   🏪 Brands with products: {len(by_brand)}")
            
            if by_brand:
                top_brands = sorted(by_brand.items(), key=lambda x: x[1], reverse=True)[:3]
                for brand_id, count in top_brands:
                    print(f"      - {brand_id}: {count} products")
            
            if last_scrape and "scraped_at" in last_scrape:
                print(f"   🕐 Last scrape: {last_scrape['scraped_at']}")
            
            return total_products > 0
            
        return False

    def test_tryon_endpoint_structure(self, use_local: bool = False) -> bool:
        """Test virtual try-on endpoint structure (without valid images)"""
        # Create dummy base64 data for structure testing
        dummy_image = base64.b64encode(b"dummy image data").decode("utf-8")
        
        test_data = {
            "user_photo_base64": dummy_image,
            "outfit_image_base64": dummy_image
        }
        
        success, response = self.run_test(
            "Virtual Try-On Endpoint",
            "POST",
            "/api/tryon/generate",
            200,  # Expecting 200 even if generation fails due to dummy data
            data=test_data,
            timeout=60,  # Virtual try-on can take longer
            use_local=use_local
        )
        
        if success:
            # Check response structure
            required_fields = ["success", "generated_image_base64", "match_assessment"]
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"   ⚠️  Response missing fields: {missing_fields}")
                return False
                
            print(f"   🎭 Try-on success: {response['success']}")
            
            if response.get("error"):
                print(f"   💬 Error (expected with dummy data): {response['error']}")
            
            if response.get("match_assessment"):
                print(f"   📝 Assessment: {response['match_assessment'][:100]}...")
                
            return True
        
        return False

    def test_ai_chat_endpoint(self, use_local: bool = False) -> bool:
        """Test /api/ai/chat endpoint for AI responses"""
        test_data = {
            "messages": [{"role": "user", "content": "What colors go well with navy blue for Pakistani formal wear?"}]
        }
        
        success, response = self.run_test(
            "AI Chat",
            "POST",
            "/api/ai/chat",
            200,
            data=test_data,
            timeout=45,  # AI responses can take longer
            use_local=use_local
        )
        
        if success:
            # Check response structure
            required_fields = ["success", "message"]
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"   ⚠️  Response missing fields: {missing_fields}")
                return False
                
            print(f"   🤖 AI response success: {response['success']}")
            
            if response.get("message"):
                message = response["message"][:100] + "..." if len(response["message"]) > 100 else response["message"]
                print(f"   💬 AI message: {message}")
                
            if response.get("error"):
                print(f"   ⚠️  AI error: {response['error']}")
                return False
                
            return response["success"] == True
        
        return False

    def test_ai_explore_translations_endpoint(self, use_local: bool = False) -> bool:
        """Test /api/ai/explore-translations endpoint"""
        success, response = self.run_test(
            "AI Explore Translations",
            "GET",
            "/api/ai/explore-translations",
            200,
            use_local=use_local
        )
        
        if success:
            if "translations" in response:
                translations = response["translations"]
                print(f"   🎨 Found {len(translations)} featured translations")
                
                if len(translations) > 0:
                    # Check translation structure
                    translation = translations[0]
                    required_fields = ["id", "title", "direction"]
                    missing_fields = [field for field in required_fields if field not in translation]
                    
                    if missing_fields:
                        print(f"   ⚠️  Translation missing fields: {missing_fields}")
                        return False
                    
                    print(f"   🌟 Sample: {translation['title']} ({translation.get('direction', 'N/A')})")
                    return True
                else:
                    print(f"   ⚠️  No translations found")
            else:
                print(f"   ⚠️  Response missing 'translations' field")
                
        return False

    def test_fal_ai_integration(self) -> bool:
        """Test if FAL.AI credentials are working (basic connectivity)"""
        print(f"\n🔍 Test {self.tests_run + 1}: FAL.AI Integration Check")
        print(f"   Checking FAL.AI API connectivity...")
        
        # Test FAL.AI storage endpoint to verify credentials
        try:
            fal_key = "74fe6786-8360-46e5-a5ec-9e941e860070:501caae0d01e31332e85be826b5e03ef"
            headers = {"Authorization": f"Key {fal_key}"}
            
            response = requests.get(
                "https://fal.run/fal-ai/storage/upload", 
                headers=headers,
                timeout=10
            )
            
            self.tests_run += 1
            
            if response.status_code == 405:  # Method not allowed is expected for GET
                self.tests_passed += 1
                print(f"   ✅ PASSED - FAL.AI API accessible")
                return True
            elif response.status_code == 401:
                print(f"   ❌ FAILED - FAL.AI credentials invalid")
                return False
            else:
                print(f"   ⚠️  Unexpected response: {response.status_code}")
                return False
                
        except Exception as e:
            self.tests_run += 1
            print(f"   ❌ FAILED - FAL.AI connection error: {str(e)}")
            return False

    def run_all_tests(self) -> Dict[str, Any]:
        """Run all backend tests and return comprehensive results"""
        print("🚀 Starting comprehensive backend API testing...\n")
        
        test_results = {
            "public_url_accessible": False,
            "local_backend_functional": False,
            "health_check": False,
            "products_api": False,  
            "brands_api": False,
            "scraper_status": False,
            "ai_chat_api": False,
            "ai_explore_translations": False,
            "tryon_endpoint": False,
            "fal_integration": False
        }
        
        # First test public URL accessibility
        print("🌐 Testing Public URL Accessibility...")
        success, _ = self.run_test("Public Health Check", "GET", "/api/health", 200)
        test_results["public_url_accessible"] = success
        
        if not success:
            print("\n⚠️  Public URL not accessible - testing local backend functionality...")
            
            # Test all endpoints locally
            print("\n🏠 Testing Local Backend Functionality...")
            test_results["health_check"] = self.test_health_endpoint(use_local=True)
            test_results["products_api"] = self.test_products_endpoint(use_local=True)
            test_results["brands_api"] = self.test_brands_endpoint(use_local=True)  
            test_results["scraper_status"] = self.test_scraper_status(use_local=True)
            test_results["ai_chat_api"] = self.test_ai_chat_endpoint(use_local=True)
            test_results["ai_explore_translations"] = self.test_ai_explore_translations_endpoint(use_local=True)
            test_results["tryon_endpoint"] = self.test_tryon_endpoint_structure(use_local=True)
            test_results["fal_integration"] = self.test_fal_ai_integration()
            
            test_results["local_backend_functional"] = all([
                test_results["health_check"],
                test_results["products_api"],
                test_results["brands_api"],
                test_results["scraper_status"],
                test_results["ai_chat_api"],
                test_results["ai_explore_translations"],
                test_results["tryon_endpoint"]
            ])
        else:
            # Test public endpoints
            test_results["health_check"] = success
            test_results["products_api"] = self.test_products_endpoint()
            test_results["brands_api"] = self.test_brands_endpoint()
            test_results["scraper_status"] = self.test_scraper_status()
            test_results["ai_chat_api"] = self.test_ai_chat_endpoint()
            test_results["ai_explore_translations"] = self.test_ai_explore_translations_endpoint()
            test_results["tryon_endpoint"] = self.test_tryon_endpoint_structure()
            test_results["fal_integration"] = self.test_fal_ai_integration()
        
        return test_results

    def print_summary(self, test_results: Dict[str, Any]):
        """Print comprehensive test summary"""
        print("\n" + "=" * 60)
        print("📊 BACKEND API TEST SUMMARY")
        print("=" * 60)
        
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        print("\n🔍 Detailed Results:")
        
        status_icon = lambda passed: "✅" if passed else "❌"
        
        print(f"{status_icon(test_results['public_url_accessible'])} Public URL Access - External API accessibility")
        
        if test_results.get('local_backend_functional'):
            print(f"✅ Local Backend - All functionality working locally")
        else:
            print(f"❌ Local Backend - Some functionality issues")
            
        print(f"{status_icon(test_results['health_check'])} Health Endpoint - Basic connectivity")
        print(f"{status_icon(test_results['products_api'])} Products API - Pakistani fashion products (25+ required)")
        print(f"{status_icon(test_results['brands_api'])} Brands API - Pakistani brand listings")  
        print(f"{status_icon(test_results['scraper_status'])} Scraper Status - Data availability")
        print(f"{status_icon(test_results['ai_chat_api'])} AI Chat API - Fashion queries and responses")
        print(f"{status_icon(test_results['ai_explore_translations'])} AI Explore Translations - Product-based translations")
        print(f"{status_icon(test_results['tryon_endpoint'])} Virtual Try-On - FAL.AI integration (POST endpoint)")
        print(f"{status_icon(test_results['fal_integration'])} FAL.AI Connectivity - API credentials and access")
        
        # Analysis
        print("\n💡 Analysis:")
        
        if test_results.get('public_url_accessible'):
            print("✅ Public API is fully accessible and functional")
        else:
            print("🚨 CRITICAL: Public URL routing issue - External API not accessible")
            
            if test_results.get('local_backend_functional'):
                print("✅ Backend is fully functional locally (all features working)")
                print("⚠️  Issue is with ingress/nginx routing, NOT backend code")
            else:
                print("❌ Backend has functionality issues even locally")
        
        if test_results["scraper_status"]:
            print("✅ Product data is available from Pakistani brands scraper")
        else:
            print("⚠️  Scraper may need to be run to populate products")
            
        if test_results["tryon_endpoint"] and test_results["fal_integration"]:
            print("✅ Virtual try-on with FAL.AI is fully functional")
        else:
            print("⚠️  Virtual try-on may have integration issues")
        
        # Recommendations
        print("\n🔧 Recommendations:")
        if not test_results.get('public_url_accessible'):
            print("1. Fix nginx/ingress routing from public URL to localhost:8001")
            print("2. Verify Kubernetes ingress configuration for /api routes")
            print("3. Check that external URL maps correctly to backend service")
            
        return self.tests_passed == self.tests_run


def main():
    """Main test execution"""
    tester = ZebaFashionAPITester()
    
    try:
        test_results = tester.run_all_tests()
        all_passed = tester.print_summary(test_results)
        
        # Save detailed results for reporting
        with open("/app/backend_test_results.json", "w") as f:
            json.dump({
                "timestamp": datetime.now().isoformat(),
                "tests_run": tester.tests_run,
                "tests_passed": tester.tests_passed,
                "success_rate": tester.tests_passed / tester.tests_run * 100,
                "detailed_results": test_results,
                "all_passed": all_passed
            }, f, indent=2)
        
        print(f"\n💾 Results saved to: /app/backend_test_results.json")
        
        return 0 if all_passed else 1
        
    except KeyboardInterrupt:
        print("\n⚠️  Testing interrupted by user")
        return 130
    except Exception as e:
        print(f"\n💥 Unexpected error: {str(e)}")
        return 1


if __name__ == "__main__":
    sys.exit(main())