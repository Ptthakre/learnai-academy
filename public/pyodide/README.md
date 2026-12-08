# Pyodide Static Assets (Optional Self-Hosting)

By default, `WasmPythonRepl.tsx` checks for `/pyodide/pyodide.js` in this folder and automatically falls back to the jsDelivr CDN (`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js`) so the platform works immediately with zero configuration and zero cloud runtime costs.

If you want 100% self-hosted / air-gapped Pyodide delivery from Cloudflare Pages or R2:
1. Download `pyodide-0.26.4.tar.bz2` from https://github.com/pyodide/pyodide/releases
2. Extract the core files (`pyodide.js`, `pyodide.asm.wasm`, `pyodide.asm.js`, `python_stdlib.zip`, `pyodide-lock.json`, and any packages like `numpy`) into `public/pyodide/`.
3. Note: Cloudflare Pages enforces a 25 MiB per-file limit on static assets; core `pyodide.asm.wasm` (~12 MiB) and `python_stdlib.zip` (~6 MiB) fit comfortably inside Cloudflare Pages' free tier!
