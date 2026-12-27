#!/usr/bin/env python3
import json
import os
import subprocess
import threading
import gi

gi.require_version("Gtk", "3.0")
from gi.repository import Gtk, Gdk, GLib

HOVER_DELAY_MS = 450
BAR_BOTTOM = 40  # Altura aproximada da sua Polybar inferior

def run_i3(cmd):
    subprocess.Popen(["i3-msg", cmd], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def get_focused_win():
    try:
        out = subprocess.check_output(["i3-msg", "-t", "get_tree"], text=True)
        tree = json.loads(out)
        def walk(node):
            if node.get("focused") and node.get("window"):
                return node
            for k in ("nodes", "floating_nodes"):
                for c in node.get(k, []):
                    res = walk(c)
                    if res:
                        return res
            return None
        return walk(tree)
    except Exception:
        return None

def get_active_monitor_rect():
    try:
        outputs = json.loads(subprocess.check_output(["i3-msg", "-t", "get_outputs"], text=True))
        workspaces = json.loads(subprocess.check_output(["i3-msg", "-t", "get_workspaces"], text=True))
        focused_ws = next((w for w in workspaces if w.get("focused")), None)
        if focused_ws:
            out_name = focused_ws.get("output")
            for o in outputs:
                if o.get("name") == out_name and o.get("active"):
                    return o["rect"]
        for o in outputs:
            if o.get("active"):
                return o["rect"]
    except Exception:
        pass
    return None

class WindowControls(Gtk.Window):
    def __init__(self):
        super().__init__(type=Gtk.WindowType.POPUP)
        self.set_keep_above(True)
        self.set_decorated(False)
        self.set_accept_focus(False)
        self.target_id = None
        self.hover_timer_id = None
        self.maximized_ids = set()

        css = Gtk.CssProvider()
        css.load_from_data(b"""
            window {
                background-color: rgba(24, 26, 36, 0.92);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 0 0 0 8px;
            }
            button {
                background: transparent;
                border: none;
                color: #c9d1d9;
                font-size: 12px;
                font-weight: bold;
                padding: 2px 10px;
                min-height: 22px;
                min-width: 26px;
            }
            button:hover {
                background-color: rgba(255, 255, 255, 0.16);
                color: #ffffff;
            }
            button.close:hover {
                background-color: #e01b24;
                color: #ffffff;
            }
        """)
        Gtk.StyleContext.add_provider_for_screen(
            Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=0)
        self.add(box)

        btn_min = Gtk.Button(label="—")
        btn_min.set_tooltip_text("Minimizar (scratchpad)")
        btn_min.connect("clicked", self.on_minimize)

        btn_max = Gtk.Button(label="□")
        btn_max.set_tooltip_text("Clique: Maximizar/Restaurar · Hover: Layouts de Tiling")
        btn_max.connect("clicked", self.on_maximize)
        btn_max.connect("enter-notify-event", self.on_max_enter)
        btn_max.connect("leave-notify-event", self.on_max_leave)

        btn_close = Gtk.Button(label="×")
        btn_close.get_style_context().add_class("close")
        btn_close.set_tooltip_text("Fechar janela")
        btn_close.connect("clicked", self.on_close)

        box.pack_start(btn_min, False, False, 0)
        box.pack_start(btn_max, False, False, 0)
        box.pack_start(btn_close, False, False, 0)

        self.show_all()
        self.update_position()

        t = threading.Thread(target=self.listen_i3, daemon=True)
        t.start()

    def cancel_hover_timer(self):
        if self.hover_timer_id is not None:
            GLib.source_remove(self.hover_timer_id)
            self.hover_timer_id = None

    def on_max_enter(self, *_):
        self.cancel_hover_timer()
        self.hover_timer_id = GLib.timeout_add(HOVER_DELAY_MS, self.open_tile_menu)
        return False

    def on_max_leave(self, *_):
        self.cancel_hover_timer()
        return False

    def open_tile_menu(self):
        self.hover_timer_id = None
        subprocess.Popen(
            ["python3", os.path.expanduser("~/.config/i3/scripts/tiling-menu.py")],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )
        return False

    def on_minimize(self, *_):
        if self.target_id:
            run_i3(f"[con_id={self.target_id}] move scratchpad")
            GLib.timeout_add(120, self.update_position)

    def on_maximize(self, *_):
        self.cancel_hover_timer()
        if not self.target_id:
            return
        if self.target_id in self.maximized_ids:
            # Restaura para o tiling normal do i3
            run_i3(f"[con_id={self.target_id}] floating disable")
            self.maximized_ids.discard(self.target_id)
        else:
            mon = get_active_monitor_rect()
            if mon:
                w = mon["width"]
                h = max(200, mon["height"] - BAR_BOTTOM)
                run_i3(
                    f"[con_id={self.target_id}] floating enable, "
                    f"resize set {w} px {h} px, "
                    f"move position {mon[\"x\"]} px {mon[\"y\"]} px"
                )
                self.maximized_ids.add(self.target_id)
            else:
                run_i3(f"[con_id={self.target_id}] fullscreen toggle")
        GLib.timeout_add(150, self.update_position)

    def on_close(self, *_):
        if self.target_id:
            run_i3(f"[con_id={self.target_id}] kill")
            self.maximized_ids.discard(self.target_id)
            GLib.timeout_add(120, self.update_position)

    def update_position(self):
        win = get_focused_win()
        if not win:
            self.hide()
            return False
        rect = win.get("rect")
        if not rect or rect.get("width", 0) < 120:
            self.hide()
            return False
        self.target_id = win.get("id")
        self.show_all()
        alloc = self.get_allocation()
        w = max(alloc.width, 96)
        x = rect["x"] + rect["width"] - w
        y = rect["y"]
        self.move(x, y)
        return False

    def listen_i3(self):
        while True:
            try:
                proc = subprocess.Popen(
                    ["i3-msg", "-t", "subscribe", "-m", "[\"window\", \"workspace\"]"],
                    stdout=subprocess.PIPE, text=True
                )
                for _line in proc.stdout:
                    GLib.idle_add(self.update_position)
            except Exception:
                pass

if __name__ == "__main__":
    app = WindowControls()
    Gtk.main()
