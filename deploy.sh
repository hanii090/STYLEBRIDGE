#!/bin/bash

# Production Deployment Script for STYLEBRIDGE
# Usage: ./deploy.sh [ios|android|backend|all]

set -e

echo "🚀 STYLEBRIDGE Production Deployment"
echo "=================================="

# Function to deploy backend
deploy_backend() {
    echo "📦 Deploying Backend..."
    
    # Check if backend is running
    if curl -s http://localhost:8001/api/health > /dev/null 2>&1; then
        echo "⚠️  Backend already running on port 8001"
    else
        echo "🔄 Starting backend server..."
        cd backend
        python3 -m uvicorn server:app --host 0.0.0.0 --port 8001 --workers 4 &
        BACKEND_PID=$!
        cd ..
        
        # Wait for backend to start
        sleep 3
        if curl -s http://localhost:8001/api/health > /dev/null 2>&1; then
            echo "✅ Backend started successfully (PID: $BACKEND_PID)"
        else
            echo "❌ Backend failed to start"
            exit 1
        fi
    fi
    
    # Test key endpoints
    echo "🧪 Testing backend endpoints..."
    curl -s http://localhost:8001/api/health | grep -q "ok" && echo "✅ Health check OK"
    curl -s http://localhost:8001/api/products/featured | grep -q "product_id" && echo "✅ Products API OK"
    curl -s -X POST http://localhost:8001/api/ai/chat -H "Content-Type: application/json" -d '{"messages":[{"role":"user","content":"test"}],"gender":"women"}' | grep -q "reply" && echo "✅ Chat API OK"
    
    echo "✅ Backend deployment complete"
}

# Function to build and deploy iOS
deploy_ios() {
    echo "🍏 Building iOS App..."
    cd frontend
    
    # Check if we're logged into EAS
    if ! npx eas whoami > /dev/null 2>&1; then
        echo "🔐 Logging into EAS..."
        npx eas login
    fi
    
    # Build iOS
    echo "📱 Building iOS production app..."
    CI=1 npx eas build --platform ios --profile production
    
    echo "✅ iOS build complete"
    cd ..
}

# Function to build and deploy Android
deploy_android() {
    echo "🤖 Building Android App..."
    cd frontend
    
    # Check if we're logged into EAS
    if ! npx eas whoami > /dev/null 2>&1; then
        echo "🔐 Logging into EAS..."
        npx eas login
    fi
    
    # Build Android
    echo "📱 Building Android production app..."
    CI=1 npx eas build --platform android --profile production
    
    echo "✅ Android build complete"
    cd ..
}

# Function to submit to app stores
submit_to_stores() {
    echo "📤 Submitting to App Stores..."
    cd frontend
    
    # Submit to App Store
    echo "🍏 Submitting to Apple App Store..."
    npx eas submit --platform ios --profile production
    
    # Submit to Google Play
    echo "🤖 Submitting to Google Play Store..."
    npx eas submit --platform android --profile production
    
    echo "✅ Submitted to both app stores"
    cd ..
}

# Main deployment logic
case "${1:-all}" in
    "backend")
        deploy_backend
        ;;
    "ios")
        deploy_ios
        ;;
    "android")
        deploy_android
        ;;
    "build")
        deploy_ios
        deploy_android
        ;;
    "submit")
        submit_to_stores
        ;;
    "all")
        deploy_backend
        deploy_ios
        deploy_android
        echo ""
        echo "🎉 Full deployment complete!"
        echo ""
        echo "📱 iOS Build: Available at https://expo.dev/accounts/rehan9/projects/zeba/builds"
        echo "🤖 Android Build: Available at https://expo.dev/accounts/rehan9/projects/zeba/builds"
        echo "🔧 Backend API: Running on http://localhost:8001"
        echo ""
        echo "📤 To submit to app stores, run: ./deploy.sh submit"
        ;;
    *)
        echo "Usage: $0 [backend|ios|android|build|submit|all]"
        echo ""
        echo "Commands:"
        echo "  backend  - Deploy backend server only"
        echo "  ios      - Build iOS app only"
        echo "  android  - Build Android app only"
        echo "  build    - Build both iOS and Android apps"
        echo "  submit   - Submit to app stores"
        echo "  all      - Full deployment (default)"
        exit 1
        ;;
esac
