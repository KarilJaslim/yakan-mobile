# Environment Variable Troubleshooting

## Issue
Console shows `EXPO_URL_API_URL` error or environment variables not loading.

## Solution

### 1. Verify .env File
Ensure your `.env` file exists in the project root with:
```
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

### 2. Restart Expo Server
Environment variables are loaded when Expo starts. You must restart:

```powershell
# Stop all Node processes
taskkill /F /IM node.exe

# Start fresh
npx expo start --clear
```

### 3. Verify Environment Variable is Loaded
Add this temporary debug code to check if the variable is loaded:

```typescript
// In src/config/environment.ts or any component
console.log('Environment check:', {
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  allEnvVars: Object.keys(process.env).filter(k => k.startsWith('EXPO'))
});
```

### 4. Common Issues

#### Issue: Variable shows as `undefined`
**Cause**: Expo server wasn't restarted after .env changes
**Fix**: Always restart Expo after modifying .env

#### Issue: Variable name typo
**Correct**: `EXPO_PUBLIC_API_URL`
**Wrong**: `EXPO_URL_API_URL` or `EXPO_API_URL`

#### Issue: .env file not in root
**Fix**: Ensure .env is at `c:\xampp\htdocs\yakan-mobile\.env`

### 5. Start Laravel Backend
The mobile app needs the Laravel backend running:

```powershell
# Navigate to your Laravel project (NOT the mobile app folder)
cd c:\xampp\htdocs\yakan-backend

# Start Laravel server
php artisan serve
```

This will start the server at `http://127.0.0.1:8000`

### 6. Verify Connection
Once both servers are running:
- Expo: `http://localhost:8081`
- Laravel: `http://127.0.0.1:8000`

Test the API:
```
http://127.0.0.1:8000/api/v1/health
```

## Quick Fix Commands

```powershell
# 1. Kill all node processes
taskkill /F /IM node.exe

# 2. Start Expo (in mobile app folder)
cd c:\xampp\htdocs\yakan-mobile
npx expo start --clear

# 3. Start Laravel (in backend folder - different terminal)
cd c:\xampp\htdocs\yakan-backend
php artisan serve
```

## Notes
- Environment variables prefixed with `EXPO_PUBLIC_` are exposed to the client
- Changes to .env require Expo server restart
- The app will auto-detect the API URL if `EXPO_PUBLIC_API_URL` is not set
