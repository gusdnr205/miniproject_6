#!/bin/bash
set -euo pipefail

echo "Starting ValidateService"

# Nginx 실행 확인
systemctl is-active --quiet nginx

# 프론트엔드 응답 확인
curl -fsS --max-time 5 http://127.0.0.1/ > /dev/null

# 백엔드 시작 대기 및 API 확인
for i in {1..20}; do
    STATUS=$(curl -s --max-time 3 \
        -o /dev/null -w "%{http_code}" \
        http://127.0.0.1/api/rollback-test-404 || true)

    if [ "$STATUS" = "200" ]; then
        echo "Deployment validation successful"
        exit 0
    fi

    sleep 3
done

echo "Backend validation failed"
exit 1
