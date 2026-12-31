# Cosmos Android Host (WebView)

Minimal Android host for the Cosmos Blood web surface.

## Intent

- Loads `COSMOS_SERVER_URL` (build config `COSMOS_SERVER_URL`, build-time placeholder).
- Allows only `https://` origins and loopback `http://` origins (`localhost`, `127.0.0.1`, `::1`).
- Blocks mixed content and non-allowlisted navigations.
- JavaScript bridge is **disabled by default** (no `addJavascriptInterface`, JS disabled).
- Applies window inset padding for safe-area handling.

## Build (local)

Requires Android SDK/Gradle on the build machine.

```bash
cd apps/android/android-host
./gradlew :app:assembleDebug
```

Override server URL at build time:

```bash
./gradlew :app:assembleDebug -PCOSMOS_SERVER_URL=https://your-host.example
```

## Notes

This is a thin host shell. The product UI is served by `cosmos-server` (`/` or `/index.html`).
No secrets, personal paths, or fixed production endpoints are embedded.
