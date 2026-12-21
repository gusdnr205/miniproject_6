#!/bin/bash
set -euo pipefail

APP_DIR="/opt/miniproject_6"

echo "Starting AfterInstall"

# 실행 사용자 및 그룹 생성 (없을 때만)
id miniproject_6 &>/dev/null || useradd --system --user-group \
    --no-create-home --shell /sbin/nologin miniproject_6

# 비밀값 저장 시 파일 접근 권한 제한
umask 077

# 임시 파일 생성
ENV_TMP=$(mktemp "$APP_DIR/backend/.env.XXXXXX")
trap 'rm -f "$ENV_TMP"' EXIT

# Parameter Store에서 비밀값 조회
aws ssm get-parameter \
    --region ap-northeast-2 \
    --name /team6-bookapp/env \
    --with-decryption \
    --query Parameter.Value \
    --output text > "$ENV_TMP"

# 비밀값 조회 결과 확인 및 .env 파일 저장
test -s "$ENV_TMP"
mv "$ENV_TMP" "$APP_DIR/backend/.env"

# 백엔드 디렉터리 소유자 및 파일 권한 설정
chown -R miniproject_6:miniproject_6 "$APP_DIR/backend"
chmod 600 "$APP_DIR/backend/.env"

# Nginx 설정 문법 검사 및 적용
nginx -t -c "$APP_DIR/scripts/nginx.conf"
install -m 644 "$APP_DIR/scripts/nginx.conf" /etc/nginx/nginx.conf

# Spring Boot 서비스 설정 파일 적용
install -m 644 "$APP_DIR/scripts/miniproject_6.service" \
    /etc/systemd/system/miniproject_6.service

# systemd 설정 갱신
systemctl daemon-reload

echo "AfterInstall completed"