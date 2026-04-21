Write-Host "Starting StealthAI..."

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; pip install -r requirements.txt; uvicorn main:app --host 0.0.0.0 --port 8000"
Start-Sleep -Seconds 1
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm install; npm run dev"
Start-Sleep -Seconds 4
npx electron .
