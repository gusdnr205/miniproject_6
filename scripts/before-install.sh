#!/bin/bash
set -euo pipefail

if systemctl is-active --quiet miniproject_6.service; then
    systemctl stop miniproject_6.service
fi

mkdir -p /opt/miniproject_6/backend
mkdir -p /opt/miniproject_6/frontend
mkdir -p /opt/miniproject_6/scripts