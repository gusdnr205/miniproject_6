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

# 앱 로그 폴더 (서비스 설정의 StandardOutput 경로). 앱 시작 전에 있어야 함
install -d -m 755 -o miniproject_6 -g miniproject_6 /var/log/miniproject_6

# 앱 로그 정리 규칙 적용 (하루마다 나누고 7일 보관)
install -D -m 644 "$APP_DIR/scripts/logrotate-miniproject_6" /etc/logrotate.d/miniproject_6

# CloudWatch Agent로 서버 로그 수집 (Nginx, 앱, CodeDeploy)
# 로그 수집은 부가 기능이라 설치·실행에 실패해도 배포는 계속한다
setup_log_agent() {
    local ctl=/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl
    umask 022
    if [ ! -x "$ctl" ]; then
        dnf install -y amazon-cloudwatch-agent || return 1
    fi
    "$ctl" -a fetch-config -m ec2 -s -c "file:$APP_DIR/scripts/cloudwatch-agent.json"
}
setup_log_agent || echo "CloudWatch Agent 설정 실패 (배포는 계속)"

echo "AfterInstall completed"