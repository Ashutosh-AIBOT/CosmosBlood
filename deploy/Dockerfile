# Multi-user headless CosmosBlood server container.
# Zero hardcoded paths, usernames, or secrets — configure via COSMOS_* env vars.
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/cosmos

ENV COSMOS_BIND_HOST=0.0.0.0 \
    COSMOS_PORT=8080 \
    COSMOS_DATA_DIR=/var/lib/cosmos/data \
    COSMOS_STATE_ROOT=/var/lib/cosmos/state \
    COSMOS_DOCS_DIR=/srv/cosmos/docs \
    COSMOS_WEB_DIST=/srv/cosmos/web

RUN mkdir -p /var/lib/cosmos/data /var/lib/cosmos/state /srv/cosmos/web

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${COSMOS_PORT}/healthz" || exit 1

CMD ["/usr/local/bin/cosmos-server"]
