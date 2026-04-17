@echo off
echo Preparing to broadcast your Vehicle Parking system to the world...
echo.
echo Make sure your backend (start.bat) is ALREADY RUNNING before doing this!
echo Please wait 5-10 seconds for the magic link to generate...
echo.

npx localtunnel --port 3000

echo.
pause
