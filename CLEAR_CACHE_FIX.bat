@echo off
echo Clearing all React Native caches...
echo.

echo [1/5] Stopping Metro bundler...
taskkill /F /IM node.exe 2>nul
timeout /t 2 >nul

echo [2/5] Clearing Metro cache...
if exist node_modules\.cache rmdir /s /q node_modules\.cache
if exist %LOCALAPPDATA%\Expo rmdir /s /q %LOCALAPPDATA%\Expo
if exist %TEMP%\metro-* rmdir /s /q %TEMP%\metro-*
if exist %TEMP%\react-* rmdir /s /q %TEMP%\react-*

echo [3/5] Clearing Expo cache...
if exist .expo rmdir /s /q .expo

echo [4/5] Clearing watchman...
watchman watch-del-all 2>nul

echo [5/5] Starting fresh...
echo.
echo Cache cleared! Now run: npx expo start -c
echo.
pause
