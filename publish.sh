#!/bin/bash
# העלאת שינויים ל-GitHub בפקודה אחת:  ./publish.sh "מה שינית"
# משתמש בהתחברות של gh (צריך להיות מחובר: gh auth status)
set -e
cd "$(dirname "$0")"
git add .
git commit -m "${1:-עדכון}" || echo "אין שינויים חדשים לשמירה"
TOKEN=$(gh auth token)
git -c credential.helper= -c http.extraHeader="Authorization: Basic $(printf 'x-access-token:%s' "$TOKEN" | base64)" push
echo "✓ הועלה. אם Pages מופעל, האתר יתעדכן בעוד דקה-שתיים."
