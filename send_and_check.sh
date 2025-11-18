#!/bin/bash
# Usage: ./send_and_check.sh <your_handle> hehe_beka

YOUR_HANDLE="$1"
RECIPIENT="$2"
API_URL="https://5034c5a9c45a.ngrok-free.app"

if [ -z "$YOUR_HANDLE" ] || [ -z "$RECIPIENT" ]; then
  echo "Usage: $0 <your_handle> <recipient_handle>"
  exit 1
fi

echo "[1] Getting or creating chatId for $YOUR_HANDLE and $RECIPIENT..."
CHAT_ID=$(curl -s -X POST "$API_URL/api/chat" \
  -H "Content-Type: application/json" \
  -d '{"participants":["'$YOUR_HANDLE'","'$RECIPIENT'"]}' | jq -r '.chatId')

if [ "$CHAT_ID" == "null" ] || [ -z "$CHAT_ID" ]; then
  echo "Failed to get chatId."
  exit 1
fi

echo "[2] Sending message to $RECIPIENT in chat $CHAT_ID..."
SEND_OK=false
CHECK_OK=false

while [ "$SEND_OK" = false ]; do
  MSG="Hello $RECIPIENT from $YOUR_HANDLE at $(date +%T)"
  RESPONSE=$(curl -s -X POST "$API_URL/api/messages/$CHAT_ID" \
    -H "Content-Type: application/json" \
    -d '{"sender":"'$YOUR_HANDLE'","text":"'$MSG'"}')
  SUCCESS=$(echo "$RESPONSE" | jq -r '.success')
  if [ "$SUCCESS" == "true" ]; then
    echo "Message sent successfully."
    SEND_OK=true
  else
    echo "Send failed, retrying in 2s..."
    sleep 2
  fi

done

while [ "$CHECK_OK" = false ]; do
  echo "[3] Checking if message is stored in MongoDB..."
  MSGS=$(curl -s "$API_URL/api/messages/$CHAT_ID")
  FOUND=$(echo "$MSGS" | grep "$MSG")
  if [ ! -z "$FOUND" ]; then
    echo "Message found in MongoDB!"
    CHECK_OK=true
  else
    echo "Message not found yet, retrying in 2s..."
    sleep 2
  fi
done

echo "All checks passed."
