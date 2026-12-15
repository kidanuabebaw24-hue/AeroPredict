@echo off
echo Testing AeroPredict AI API...
echo.

echo [1] Health check:
curl -s http://localhost:5000/health
echo.
echo.

echo [2] Login as admin:
curl -s -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@aeropredict.dev\",\"password\":\"AeroPredict2026!\"}"
echo.
echo.

echo Done.
