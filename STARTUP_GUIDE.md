# Yakan Mobile App - Startup Guide

## Quick Start (Every Time You Develop)

### 1. Start Laravel Backend
```powershell
cd c:\xampp\htdocs\yakan-ecommerce
php artisan serve
```
✅ Server will run at: `http://127.0.0.1:8000`

### 2. Start Expo Dev Server
```powershell
cd c:\xampp\htdocs\yakan-mobile
npx expo start --clear
```
✅ Server will run at: `http://localhost:8081` (or another port if 8081 is busy)

### 3. Open App in Expo Go
- Scan the QR code with Expo Go app
- Or press `a` for Android emulator
- Or press `i` for iOS simulator

## Important Notes

### Environment Variables
- The `.env` file contains: `EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1`
- This is loaded automatically when Expo starts
- **You must restart Expo** if you change the `.env` file

### Common Issues

#### "Network Error" or "Backend not accessible"
**Cause**: Laravel backend is not running
**Fix**: Start Laravel with `php artisan serve` in the `yakan-ecommerce` folder

#### "EXPO_PUBLIC_API_URL environment variable" error
**Cause**: Expo was started before Laravel, showing cached error
**Fix**: Reload the app in Expo Go (shake device → Reload)

#### Port already in use
**Cause**: Previous Expo instance still running
**Fix**: 
```powershell
taskkill /F /IM node.exe
npx expo start --clear
```

### Folder Structure
```
c:\xampp\htdocs\
├── yakan-ecommerce/     ← Laravel Backend (API)
└── yakan-mobile/        ← React Native Mobile App
```

## Development Workflow

1. **Start both servers** (Laravel + Expo)
2. **Make changes** to your code
3. **Reload app** in Expo Go to see changes
4. **Check console** for errors in terminal and Expo Go app

## Troubleshooting

### Check if servers are running:
- Laravel: Visit `http://127.0.0.1:8000` in browser
- Expo: Look for Metro Bundler output in terminal

### Clear all caches:
```powershell
# Kill all Node processes
taskkill /F /IM node.exe

# Clear Expo cache and restart
npx expo start --clear
```

### Test API connection:
Visit in browser: `http://127.0.0.1:8000/api/v1/health`

## Recent Fixes Applied

✅ Removed `newArchEnabled: false` from `app.json`
✅ Fixed ProductCatalogScreen React Hook dependencies
✅ Fixed animation values to use `useRef`
✅ Environment variables properly configured
✅ Both servers running correctly

## Need Help?

Check these files for more details:
- `ENV_TROUBLESHOOTING.md` - Environment variable issues
- `PRODUCT_CATALOG_ERROR_FIX.md` - ProductCatalog component fixes
- `README.md` - General project information
