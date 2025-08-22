@echo off
echo G-Engine IDE를 시작합니다...
echo.

REM 프로젝트 빌드 확인
if not exist "dist\index.js" (
    echo G-Engine을 먼저 빌드해야 합니다.
    echo yarn build 명령을 실행해주세요.
    pause
    exit /b 1
)

REM 일렉트론 IDE 실행
echo 일렉트론 IDE를 시작합니다...
yarn dev:electron

pause
