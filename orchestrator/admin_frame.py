"""Full-window frame for the infrastructure monitor.

The frame stays on this origin. The monitor stays on its own origin, so a
password typed here is not a cookie of the projects that share this site.
"""

from __future__ import annotations

MONITOR = "https://infra-status-worker.makarka7923.workers.dev/"

HOSTS = {
    "nargan-projects.hf.space": "hf",
    "huggingface.co": "hf",
    "nargan.onrender.com": "render",
    "nargan.vercel.app": "vercel",
    "nergan.github.io": "pages",
    "naragan.gitlab.io": "glpages",
    "nargan.pages.dev": "nargan",
    "mitedj.pages.dev": "mitedj-pages",
    "nargan.tngl.sh": "tangled",
}


def admin_document() -> str:
    pairs = ",".join(f'"{host}":"{node}"' for host, node in HOSTS.items())
    return f"""<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Infrastructure</title>
<style>
html, body {{ margin: 0; height: 100%; background: #10140f; }}
iframe {{ position: fixed; inset: 0; width: 100%; height: 100%; border: 0; background: #10140f; }}
</style>
<iframe id="monitor" title="Infrastructure"></iframe>
<script>
const hosts = {{{pairs}}};
const frame = document.getElementById("monitor");
frame.src = "{MONITOR}?view=" + encodeURIComponent(hosts[location.hostname] || "");
</script>
"""
