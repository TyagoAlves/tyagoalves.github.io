#!/usr/bin/env bash
set -e

BASE_URL="https://tyagoalves.github.io/projetos/tiling-i3wm"
SCRIPTS_DIR="$HOME/.config/i3/scripts"
I3_CFG="$HOME/.config/i3/config"

echo "==> Instalando Tiling i3wm + Barra de Controles..."
mkdir -p "$SCRIPTS_DIR"

curl -fsSL "$BASE_URL/tiling-menu.py" -o "$SCRIPTS_DIR/tiling-menu.py"
curl -fsSL "$BASE_URL/window-controls.py" -o "$SCRIPTS_DIR/window-controls.py"
chmod +x "$SCRIPTS_DIR/tiling-menu.py" "$SCRIPTS_DIR/window-controls.py"

if [ -f "$I3_CFG" ]; then
  if ! grep -q "tiling-menu.py" "$I3_CFG"; then
    printf "\n# Menu de layouts de tiling (estilo Zorin / Windows 11)\nbindsym \$mod+z exec --no-startup-id python3 ~/.config/i3/scripts/tiling-menu.py\n" >> "$I3_CFG"
  fi
  if ! grep -q "window-controls.py" "$I3_CFG"; then
    printf "\n# Botoes de janela (minimizar, maximizar/hover layout, fechar)\nexec_always --no-startup-id python3 ~/.config/i3/scripts/window-controls.py\n" >> "$I3_CFG"
  fi
else
  echo "AVISO: $I3_CFG nao encontrado. Adicione o atalho e exec_always manualmente."
fi

if command -v i3-msg >/dev/null 2>&1; then
  i3-msg reload >/dev/null 2>&1 || true
fi

echo "==> Pronto! Recarregue o i3 (Mod+Shift+R) ou reinicie a sessao."
echo "    Atalho do menu de layouts: Mod+Z"
echo "    Hover no botao □ (450 ms): abre o tiling-menu.py"
