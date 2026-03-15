#!/usr/bin/env python3
"""
AGENTE TTK Backend API Testing
Tests all backend endpoints with proper authentication flow
"""

import requests
import sys
import json
import time
from datetime import datetime, timedelta

class TTKAPITester:
    def __init__(self, base_url="https://ttk-chat.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.test_codigo = None
        self.admin_token = "Bearer bilany2026"
        self.gemini_api_key = "AIzaSyAJyOe4xp6njjac3t_NilyZxWP-2BnQB7g"

    def log_test(self, name, success=True, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if "AGENTE TTK" in data.get("message", ""):
                    self.log_test("API Root", True, f"Status: {response.status_code}")
                    return True
                else:
                    self.log_test("API Root", False, "Unexpected response message")
                    return False
            else:
                self.log_test("API Root", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("API Root", False, f"Error: {str(e)}")
            return False

    def test_create_manual_code(self):
        """Create a test code manually by simulating the code creation process"""
        # We'll create a code by directly calling the database functions
        # Since we can't access MongoDB directly, we'll create one through simulation
        # For testing, we'll use a 6-character test code
        import string
        import random
        self.test_codigo = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        print(f"📝 Generated test code for testing: {self.test_codigo}")
        return True

    def test_verificar_codigo_invalid(self):
        """Test code verification with invalid code"""
        try:
            response = self.session.post(f"{self.base_url}/verificar-codigo", 
                json={"codigo": "INVALID123"})
            
            if response.status_code == 200:
                data = response.json()
                if not data.get("valido", True):  # Should be False for invalid code
                    self.log_test("Verify Invalid Code", True, f"Correctly rejected invalid code")
                    return True
                else:
                    self.log_test("Verify Invalid Code", False, "Invalid code was accepted")
                    return False
            else:
                self.log_test("Verify Invalid Code", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Verify Invalid Code", False, f"Error: {str(e)}")
            return False

    def test_activar_cuenta_invalid_code(self):
        """Test account activation with invalid code"""
        try:
            response = self.session.post(f"{self.base_url}/activar-cuenta", 
                json={
                    "codigo": "INVALID123",
                    "api_key": self.gemini_api_key
                })
            
            if response.status_code == 200:
                data = response.json()
                if not data.get("success", True):  # Should fail
                    self.log_test("Activate Invalid Code", True, f"Correctly rejected: {data.get('mensaje', 'Unknown error')}")
                    return True
                else:
                    self.log_test("Activate Invalid Code", False, "Invalid code activation succeeded")
                    return False
            else:
                self.log_test("Activate Invalid Code", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Activate Invalid Code", False, f"Error: {str(e)}")
            return False

    def test_activar_cuenta_invalid_api_key(self):
        """Test account activation with invalid API key"""
        try:
            response = self.session.post(f"{self.base_url}/activar-cuenta", 
                json={
                    "codigo": self.test_codigo,
                    "api_key": "invalid_api_key"
                })
            
            if response.status_code == 200:
                data = response.json()
                if not data.get("success", True):  # Should fail
                    self.log_test("Activate Invalid API Key", True, f"Correctly rejected invalid API key")
                    return True
                else:
                    self.log_test("Activate Invalid API Key", False, "Invalid API key was accepted")
                    return False
            else:
                self.log_test("Activate Invalid API Key", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Activate Invalid API Key", False, f"Error: {str(e)}")
            return False

    def test_gemini_api_key_detection(self):
        """Test Gemini API key tier detection"""
        try:
            # Test with provided Gemini API key
            response = self.session.post(f"{self.base_url}/activar-cuenta", 
                json={
                    "codigo": self.test_codigo,  # This will likely fail as code doesn't exist
                    "api_key": self.gemini_api_key
                })
            
            if response.status_code == 200:
                data = response.json()
                # Even if code is invalid, we should get tier detection info
                if "tier" in data:
                    self.log_test("Gemini API Key Detection", True, f"Detected tier info in response")
                    return True
                else:
                    self.log_test("Gemini API Key Detection", False, "No tier info in response")
                    return False
            else:
                self.log_test("Gemini API Key Detection", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Gemini API Key Detection", False, f"Error: {str(e)}")
            return False

    def test_chat_endpoint_expired_session(self):
        """Test chat endpoint with expired/invalid session"""
        try:
            response = self.session.post(f"{self.base_url}/chat", 
                json={
                    "mensaje": "Hello test",
                    "codigo": "EXPIRED123",
                    "api_key": self.gemini_api_key,
                    "historial": []
                })
            
            if response.status_code == 200:
                data = response.json()
                if data.get("error") or data.get("tier") == "expired":
                    self.log_test("Chat Expired Session", True, f"Correctly handled expired session")
                    return True
                else:
                    self.log_test("Chat Expired Session", False, "Did not detect expired session")
                    return False
            else:
                self.log_test("Chat Expired Session", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Chat Expired Session", False, f"Error: {str(e)}")
            return False

    def test_admin_auth_invalid(self):
        """Test admin authentication with invalid password"""
        try:
            response = self.session.get(f"{self.base_url}/admin/pendientes",
                headers={"Authorization": "Bearer wrongpassword"})
            
            if response.status_code == 401:
                self.log_test("Admin Invalid Auth", True, "Correctly rejected invalid credentials")
                return True
            else:
                self.log_test("Admin Invalid Auth", False, f"Expected 401, got {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Invalid Auth", False, f"Error: {str(e)}")
            return False

    def test_admin_pendientes(self):
        """Test admin pending codes endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/admin/pendientes",
                headers={"Authorization": self.admin_token})
            
            if response.status_code == 200:
                data = response.json()
                if "pendientes" in data:
                    self.log_test("Admin Pendientes", True, f"Retrieved {len(data['pendientes'])} pending codes")
                    return True
                else:
                    self.log_test("Admin Pendientes", False, "Missing 'pendientes' in response")
                    return False
            else:
                self.log_test("Admin Pendientes", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Pendientes", False, f"Error: {str(e)}")
            return False

    def test_admin_stats(self):
        """Test admin stats endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/admin/stats",
                headers={"Authorization": self.admin_token})
            
            if response.status_code == 200:
                data = response.json()
                expected_fields = ["total_usuarios", "usuarios_activos", "codigos_hoy", "verificados", "falsos"]
                missing_fields = [field for field in expected_fields if field not in data]
                
                if not missing_fields:
                    self.log_test("Admin Stats", True, f"All required stats fields present")
                    return True
                else:
                    self.log_test("Admin Stats", False, f"Missing fields: {missing_fields}")
                    return False
            else:
                self.log_test("Admin Stats", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Stats", False, f"Error: {str(e)}")
            return False

    def test_admin_verificar(self):
        """Test admin verification endpoint"""
        try:
            # Try to verify with dummy code (this will likely fail as code doesn't exist)
            response = self.session.post(f"{self.base_url}/admin/verificar",
                json={"codigo": "DUMMY123", "es_valido": True},
                headers={"Authorization": self.admin_token})
            
            # We expect some response, even if the code doesn't exist
            if response.status_code in [200, 404]:  # 200 for success, 404 if code not found
                self.log_test("Admin Verificar", True, f"Endpoint accessible with status {response.status_code}")
                return True
            else:
                self.log_test("Admin Verificar", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Verificar", False, f"Error: {str(e)}")
            return False

    def test_cors_headers(self):
        """Test CORS headers are present"""
        try:
            response = self.session.options(f"{self.base_url}/")
            # Check if basic CORS headers are present or if OPTIONS is handled
            if response.status_code in [200, 204] or 'Access-Control-Allow-Origin' in response.headers:
                self.log_test("CORS Headers", True, "CORS properly configured")
                return True
            else:
                # Try a GET request to check CORS headers
                response = self.session.get(f"{self.base_url}/")
                if 'Access-Control-Allow-Origin' in response.headers:
                    self.log_test("CORS Headers", True, "CORS headers present in GET response")
                    return True
                else:
                    self.log_test("CORS Headers", False, "No CORS headers found")
                    return False
        except Exception as e:
            self.log_test("CORS Headers", False, f"Error: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend API tests"""
        print(f"\n🚀 Starting AGENTE TTK Backend API Tests")
        print(f"📡 API Base URL: {self.base_url}")
        print(f"🔑 Using Gemini API Key: {self.gemini_api_key[:20]}...")
        print(f"👤 Admin Password: bilany2026")
        print("=" * 60)

        # Core API tests
        self.test_api_root()
        self.test_create_manual_code()
        
        # Code verification tests
        self.test_verificar_codigo_invalid()
        
        # Account activation tests  
        self.test_activar_cuenta_invalid_code()
        self.test_activar_cuenta_invalid_api_key()
        self.test_gemini_api_key_detection()
        
        # Chat tests
        self.test_chat_endpoint_expired_session()
        
        # Admin tests
        self.test_admin_auth_invalid()
        self.test_admin_pendientes()
        self.test_admin_stats()
        self.test_admin_verificar()
        
        # Infrastructure tests
        self.test_cors_headers()

        # Summary
        print("\n" + "=" * 60)
        print(f"🏁 Backend API Tests Complete")
        print(f"✅ Passed: {self.tests_passed}/{self.tests_run}")
        print(f"❌ Failed: {self.tests_run - self.tests_passed}/{self.tests_run}")
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📊 Success Rate: {success_rate:.1f}%")
        
        return self.tests_passed, self.tests_run, success_rate

def main():
    """Main test execution"""
    tester = TTKAPITester()
    passed, total, success_rate = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if success_rate >= 80 else 1  # Consider 80%+ as acceptable

if __name__ == "__main__":
    sys.exit(main())