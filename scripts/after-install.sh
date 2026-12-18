#!/bin/bash
set -euo pipefail

APP_DIR="/opt/miniproject_6"

echo "Starting AfterInstall"

# Nginx 설정 파일 적용
install -m 644 "$APP_DIR/scripts/nginx.conf" /etc/nginx/nginx.conf

# Spring Boot 서비스 설정 파일 적용
install -m 644 "$APP_DIR/scripts/miniproject_6.service" \
    /etc/systemd/system/miniproject_6.service

# systemd 설정 갱신
systemctl daemon-reload

# Nginx 설정 문법 검사
nginx -t

echo "AfterInstall completed"
