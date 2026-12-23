#!/bin/bash
set -euo pipefail

test -s /opt/miniproject_6/backend/.env

systemctl enable miniproject_6.service
systemctl restart miniproject_6.service

nginx -t
systemctl enable nginx
systemctl restart nginx