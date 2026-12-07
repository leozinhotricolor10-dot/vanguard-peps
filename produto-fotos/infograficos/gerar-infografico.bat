@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"

echo.
echo  === Infografico Vanguard (usa as imagens mais novas do ComfyUI) ===
echo.
set n=0
for %%f in (dados\*.json) do (
  set /a n+=1
  set "arq!n!=%%f"
  echo   !n! - %%~nf
)
if %n%==0 (
  echo  Nenhum produto em dados\. Copie dados\p41.json e troque os textos.
  pause
  exit /b 1
)
echo.
set "esc="
set /p esc= Digite o numero do produto e aperte Enter:
if not defined arq%esc% (
  echo  Numero invalido.
  pause
  exit /b 1
)
set "dados=!arq%esc%!"
echo.
echo  Gerando !dados! ...
python gerar_infografico.py "!dados!" --comfy
echo.
if errorlevel 1 (
  echo  Veja os avisos acima. A imagem foi salva mesmo assim, confira antes de usar.
) else (
  echo  Pronto. A imagem esta na pasta saida.
)
if not defined SEM_PASTA start "" explorer "%~dp0saida"
pause
