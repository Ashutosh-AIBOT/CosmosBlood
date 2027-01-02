# Upstream attribution

- Upstream: https://github.com/ohmymex/blood-cdp (MIT License, v0.3.0)
- Vendored commit: 1bdf5e7e8748a2c431e8a048d721c31637608988 (2027-01-02)
- Status: PROMOTED to packages/cdp (workspace member) — 0.0.30 adaptation complete: linear-incompatible observers removed (client-level sent_log replaces mock_sent; closed-state proven behaviorally), tls.Tls needs declared across the WS call graph.
- Adaptations so far: `Dep { name: "tls" }` added; `tls.Tls` needs declared on Transport.connect/close/abort/send_text/recv_text, live_send/live_recv, discover_ws_url, Browser.connect_endpoint, Client.connect/close/abort.
- Remaining: http.WsConn is structurally linear in 0.0.30 ("must be consumed on every path via WsConn.close or WsConn.abort") — Transport.is_open/mock_sent observer redesign; tls.Tls cascade into Browser.launch/connect/close, Client.recv_frame/call_with_timeout/poll_events + client/live test needs; upstream was built against http@v0.0.26 (non-linear).
