#!/bin/bash
set -euo pipefail

test -s /etc/miniproject_6/app.env

systemctl enable miniproject_6.service
systemctl restart miniproject_6.service

nginx -t
systemctl enable nginx
systemctl restart nginx