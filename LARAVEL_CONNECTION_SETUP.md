# Yakan Mobile - Laravel Connection Setup

## 🚀 Quick Setup Guide

### 1. Install Dependencies
```bash
npm install
# or
yarn install
```

### 2. Laravel Backend Setup
Make sure your Laravel backend is running:
```bash
cd c:/xampp/htdocs/yakan-ecommerce
php artisan serve --host=192.168.254.108 --port=8000
```

### 3. API Configuration
The mobile app is configured to connect to:
- **API Base URL**: `http://192.168.254.108:8000/api/v1`
- **Authentication**: Bearer tokens (Sanctum)
- **Storage**: AsyncStorage for token persistence

### 4. Available API Endpoints

#### Public Routes
- `GET /api/v1/products` - Get all products
- `GET /api/v1/products/{id}` - Get single product
- `GET /api/v1/products/category/{category}` - Get products by category
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration

#### Protected Routes (Requires Auth Token)
- `GET /api/v1/auth/user` - Get current user
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/orders` - Get user orders
- `GET /api/v1/orders/{id}` - Get single order
- `GET /api/v1/custom-orders` - Get custom orders
- `GET /api/v1/custom-orders/{id}` - Get single custom order

## 🔧 API Test Feature

The app includes an **API Test Screen** to verify Laravel connection:

1. Open the app
2. Click **"API Test"** button in the top-right
3. Click **"Run All Tests"** to verify:
   - API connectivity
   - Products endpoint
   - Authentication flow
   - Token persistence

## 📱 Mobile App Features

### Authentication
- ✅ Login with email/password
- ✅ User registration
- ✅ Token persistence (AsyncStorage)
- ✅ Automatic token injection
- ✅ Logout functionality

### Product Management
- ✅ Fetch products from Laravel
- ✅ Display product grid
- ✅ Handle price formatting
- ✅ Error handling for missing data

### Data Flow
1. **Login/Register** → Get token from Laravel
2. **Token Storage** → AsyncStorage (persistent)
3. **API Calls** → Automatic token injection
4. **Logout** → Clear token from storage

## 🛠️ Configuration Files

### API Configuration (`src/services/api.ts`)
```typescript
const API_BASE_URL = 'http://192.168.254.108:8000/api/v1';
```

### API Types (`src/services/apiTypes.ts`)
```typescript
// Product, Order, User interfaces
// API endpoint definitions
// Type-safe API calls
```

## 🔍 Troubleshooting

### Common Issues

1. **"Network Request Failed"**
   - Check Laravel server is running
   - Verify IP address (192.168.254.108)
   - Check firewall settings

2. **"401 Unauthorized"**
   - Token expired or invalid
   - Try logging out and back in
   - Check AsyncStorage for token

3. **"Connection Refused"**
   - Laravel server not running
   - Wrong port (should be 8000)
   - Network configuration issues

### Debug Steps

1. Use the **API Test Screen** to diagnose issues
2. Check console logs in Expo CLI
3. Verify Laravel API routes in `routes/api.php`
4. Test API endpoints directly in browser

## 📋 Required Laravel Setup

### 1. API Routes (Already configured)
```php
// routes/api.php
Route::prefix('v1')->group(function () {
    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/register', [AuthController::class, 'register']);
});

Route::middleware('auth:sanctum')->prefix('v1')->group(function () {
    Route::get('/auth/user', [AuthController::class, 'user']);
    Route::get('/orders', [OrderController::class, 'index']);
});
```

### 2. CORS Configuration
```php
// config/cors.php
'paths' => ['api/*', 'sanctum/csrf-cookie'],
'allowed_origins' => ['*'],
'allowed_methods' => ['*'],
'allowed_headers' => ['*'],
```

### 3. Sanctum Setup
```bash
php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
php artisan migrate
```

## 🚀 Next Steps

1. Start Laravel server
2. Run mobile app with `expo start`
3. Test API connection with API Test Screen
4. Login/register functionality should work
5. Products should load from Laravel database

## 📞 Support

Check the console logs for detailed error messages. The API Test Screen provides comprehensive testing of all backend connections.
