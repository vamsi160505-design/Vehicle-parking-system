@echo off
echo Starting Vehicle Parking Backend Server...
cd backend

echo.
echo Starting Node server...
node server.js

echo.
echo ----------------------------------------------------
echo ERROR: The server crashed or Node.js is not installed.
echo If you see "'node' is not recognized", please install Node.js from https://nodejs.org/
echo ----------------------------------------------------

pause
