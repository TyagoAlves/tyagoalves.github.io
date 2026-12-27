#!/usr/bin/env python3
import json
import subprocess
import sys
import gi

gi.require_version("Gtk", "3.0")
from gi.repository import Gtk, Gdk

# Margem da barra Polybar inferior (ajuste se precisar)
BAR_BOTTOM = 40
GAP = 8

def get_active_monitor_geom():
    """Retorna (x, y, w, h) da tela onde esta a janela focada."""
    try:
        out = subprocess.check_output(["i3-msg", "-t", "get_outputs"], text=True)
        outputs = json.loads(out)
        # Pega o monitor focado via workspaces
        ws_out = subprocess.check_output(["i3-msg", "-t", "get_workspaces"], text=True)
        workspaces = json.loads(ws_out)
        focused_ws = next((w for w in workspaces if w.get("focused")), None)
        if focused_ws:
            out_name = focused_ws.get("output")
            for o in outputs:
                if o.get("name") == out_name and o.get("active"):
                    r = o["rect"]
                    return r["x"], r["y"], r["width"], r["height"]
        for o in outputs:
            if o.get("active"):
                r = o["rect"]
                return r["x"], r["y"], r["width"], r["height"]
    except Exception:
        pass
    display = Gdk.Display.get_default()
    mon = display.get_primary_monitor() or display.get_monitor(0)
    g = mon.get_geometry()
    return g.x, g.y, g.width, g.height

def apply_zone(x_frac, y_frac, w_frac, h_frac, target_con_id=None):
    mx, my, mw, mh = get_active_monitor_geom()
    usable_w = mw - (GAP * 2)
    usable_h = mh - BAR_BOTTOM - (GAP * 2)

    px = int(mx + GAP + x_frac * usable_w)
    py = int(my + GAP + y_frac * usable_h)
    pw = int(w_frac * usable_w)
    ph = int(h_frac * usable_h)

    # Desconta meio gap entre divisoes para nao colar janelas
    if w_frac < 0.99:
        pw -= GAP // 2
        if x_frac > 0.01:
            px += GAP // 2
    if h_frac < 0.99:
        ph -= GAP // 2
        if y_frac > 0.01:
            py += GAP // 2

    prefix = f"[con_id={target_con_id}] " if target_con_id else ""
    cmd = (
        f"{prefix}floating enable, "
        f"resize set {pw} px {ph} px, "
        f"move position {px} px {py} px"
    )
    subprocess.run(["i3-msg", cmd], check=False)

def get_focused_con_id():
    try:
        out = subprocess.check_output(["i3-msg", "-t", "get_tree"], text=True)
        tree = json.loads(out)
        def walk(node):
            if node.get("focused"):
                return node.get("id")
            for k in ("nodes", "floating_nodes"):
                for c in node.get(k, []):
                    res = walk(c)
                    if res:
                        return res
            return None
        return walk(tree)
    except Exception:
        return None

class TilingPopup(Gtk.Window):
    def __init__(self, target_id):
        super().__init__(type=Gtk.WindowType.TOPLEVEL)
        self.set_type_hint(Gdk.WindowTypeHint.DIALOG)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.target_id = target_id
        self.set_title("Zorin Tiling Menu")
        self.set_keep_above(True)
        self.set_decorated(False)
        self.set_position(Gtk.WindowPosition.CENTER_ALWAYS)
        self.set_border_width(12)

        css = Gtk.CssProvider()
        css.load_from_data(b"""
            window {
                background-color: rgba(24, 26, 36, 0.96);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 14px;
            }
            label.title {
                color: #e6edf3;
                font-weight: bold;
                font-size: 13px;
                margin-bottom: 6px;
            }
            button.zone {
                background-color: rgba(255, 255, 255, 0.08);
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 6px;
                color: #c9d1d9;
                font-size: 11px;
                padding: 2px;
            }
            button.zone:hover {
                background-color: #3584e4;
                border-color: #62a0ea;
                color: #ffffff;
            }
            button.tile-back {
                background-color: rgba(255, 255, 255, 0.06);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 6px;
                color: #9ba3b0;
                font-size: 11px;
                padding: 4px 10px;
            }
            button.tile-back:hover {
                background-color: rgba(255, 255, 255, 0.14);
                color: #ffffff;
            }
        """)
        Gtk.StyleContext.add_provider_for_screen(
            Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        # Posiciona perto do topo da tela ativa (estilo Zorin)
        mx, my, mw, mh = get_active_monitor_geom()
        root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        self.add(root)

        lbl = Gtk.Label(label="Escolha um layout para a janela")
        lbl.get_style_context().add_class("title")
        root.pack_start(lbl, False, False, 0)

        layouts_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        root.pack_start(layouts_row, False, False, 0)

        # Definicao dos layouts: (nome, [(col, row, colspan, rowspan, x, y, w, h, label), ...])
        layouts = [
            ("50 / 50", [
                (0, 0, 1, 2, 0.0, 0.0, 0.5, 1.0, "Esq"),
                (1, 0, 1, 2, 0.5, 0.0, 0.5, 1.0, "Dir"),
            ]),
            ("70 / 30", [
                (0, 0, 2, 2, 0.0, 0.0, 0.68, 1.0, "70%"),
                (2, 0, 1, 2, 0.68, 0.0, 0.32, 1.0, "30%"),
            ]),
            ("3 Colunas", [
                (0, 0, 1, 2, 0.0, 0.0, 0.333, 1.0, "1"),
                (1, 0, 1, 2, 0.333, 0.0, 0.334, 1.0, "2"),
                (2, 0, 1, 2, 0.667, 0.0, 0.333, 1.0, "3"),
            ]),
            ("2x2", [
                (0, 0, 1, 1, 0.0, 0.0, 0.5, 0.5, "↖"),
                (1, 0, 1, 1, 0.5, 0.0, 0.5, 0.5, "↗"),
                (0, 1, 1, 1, 0.0, 0.5, 0.5, 0.5, "↙"),
                (1, 1, 1, 1, 0.5, 0.5, 0.5, 0.5, "↘"),
            ]),
            ("Cheia", [
                (0, 0, 2, 2, 0.0, 0.0, 1.0, 1.0, "Max"),
            ]),
        ]

        for name, zones in layouts:
            grid = Gtk.Grid()
            grid.set_row_spacing(3)
            grid.set_column_spacing(3)
            grid.set_size_request(116, 68)
            for col, row, cw, rh, xf, yf, wf, hf, zlbl in zones:
                btn = Gtk.Button(label=zlbl)
                btn.get_style_context().add_class("zone")
                btn.set_hexpand(True)
                btn.set_vexpand(True)
                btn.connect("clicked", self.on_zone_click, xf, yf, wf, hf)
                grid.attach(btn, col, row, cw, rh)
            layouts_row.pack_start(grid, False, False, 0)

        bottom = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        btn_tile = Gtk.Button(label="Voltar ao Tiling (i3)")
        btn_tile.get_style_context().add_class("tile-back")
        btn_tile.connect("clicked", self.on_restore_tiling)
        bottom.pack_start(btn_tile, False, False, 0)

        btn_cancel = Gtk.Button(label="Fechar (Esc)")
        btn_cancel.get_style_context().add_class("tile-back")
        btn_cancel.connect("clicked", self.close_menu)
        bottom.pack_end(btn_cancel, False, False, 0)
        root.pack_start(bottom, False, False, 0)

        self.connect("key-press-event", self.on_key)
        self.connect("destroy", lambda *_: Gtk.main_quit())
        self.connect("focus-out-event", lambda *_: self.close_menu())
        self.show_all()

        # Centraliza no topo do monitor ativo
        alloc = self.get_allocation()
        self.move(mx + (mw - alloc.width) // 2, my + 24)

    def on_zone_click(self, _btn, xf, yf, wf, hf):
        apply_zone(xf, yf, wf, hf, self.target_id)
        Gtk.main_quit()

    def on_restore_tiling(self, _btn):
        prefix = f"[con_id={self.target_id}] " if self.target_id else ""
        subprocess.run(["i3-msg", f"{prefix}floating disable"], check=False)
        Gtk.main_quit()

    def close_menu(self, *_args):
        self.destroy()
        Gtk.main_quit()
        sys.exit(0)

    def on_key(self, _w, event):
        if event.keyval == Gdk.KEY_Escape:
            self.close_menu()

if __name__ == "__main__":
    tid = get_focused_con_id()
    win = TilingPopup(tid)
    Gtk.main()
