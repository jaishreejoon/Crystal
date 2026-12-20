@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
findstr /C:"your_api_key_here" .env >nul
if %errorlevel%==0 (
  echo Please paste your OpenAI API key into the OPENAI_API_KEY line in the .env file.
  notepad .env
  echo Save and close Notepad, then press any key to start Crystal.
  pause >nul
)
start "" http://localhost:4173
node server.mjs
pause
