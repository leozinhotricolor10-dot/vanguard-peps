@echo off
rem Arraste o PDF do Melhor Envio em cima deste arquivo (ou de duplo clique para usar o mais recente em Downloads).
chcp 65001 >nul
set PYTHONUTF8=1
set "SCRIPT=%~dp0etiqueta.py"
if not exist "%SCRIPT%" set "SCRIPT=%~dp0vanguard\tools\etiqueta-10x15\etiqueta.py"
if not exist "%SCRIPT%" (
  echo ERRO: nao encontrei o etiqueta.py.
  pause
  exit /b 1
)
python "%SCRIPT%" %*
if errorlevel 1 (
  echo.
  echo Algo deu errado. Leia a mensagem acima.
)
echo.
pause
