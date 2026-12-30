# Cosmos Android (`apps/android`)

Modular Blood-first Android app shell sharing **`packages/ui_core`** state, routing, and mode reducers with `apps/desktop` and `apps/web`.

- **`package.blood` / `shell.blood` / `android_tests.blood`**: Pure Blood Android state, safe-area viewport, compact-layout detection, and message dispatch.
- **Current target note (Blood `v0.0.27`)**: Blood `staticlib` supports Linux & iOS (`ios-arm64`), **not native Android NDK yet**. For Android APK packaging today, wrap the compiled **Blood WASM32 web surface** (`apps/web`) inside a thin Android WebView host until Blood adds an Android target.
