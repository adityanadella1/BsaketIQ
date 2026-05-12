@echo off
cd /d %~dp0

if not exist node_modules (
  echo Installing dependencies...
  call npm.cmd install
)

if not exist frontend\dist (
  echo Building frontend and backend...
  call npm.cmd run build
)

echo Starting BasketIQ at http://localhost:4000
call npm.cmd run start
