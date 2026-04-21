#!/bin/bash
echo "Starting StealthAI..."

cd backend
pip install -r requirements.txt -q
uvicorn main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

cd ../frontend
npm install -q
npm run dev &
FRONTEND_PID=$!

sleep 4

cd ..
npx electron .

kill $BACKEND_PID $FRONTEND_PID
