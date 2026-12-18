version: 0.0
os: linux

files:
  - source: backend/
    destination: /opt/miniproject_6/backend
  - source: frontend/
    destination: /opt/miniproject_6/frontend
  - source: scripts/
    destination: /opt/miniproject_6/scripts

hooks:
  BeforeInstall:
    - location: scripts/before-install.sh
      timeout: 300
      runas: root

  AfterInstall:
    - location: scripts/after-install.sh
      timeout: 300
      runas: root

  ApplicationStart:
    - location: scripts/application-start.sh
      timeout: 300
      runas: root

  ValidateService:
    - location: scripts/validate-service.sh
      timeout: 180
      runas: root