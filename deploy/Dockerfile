# Multi-user headless CosmosBlood server container.
# Zero hardcoded paths, usernames, or secrets — configure via COSMOS_* env vars.
# Pass pre-built artifacts via build context: bin/cosmos-server and frontend/dist/.
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system cosmos \
    && useradd --system --gid cosmos --home /srv/cosmos --shell /usr/sbin/nologin cosmos

WORKDIR /srv/cosmos

ENV COSMOS_BIND_HOST=0.0.0.0 \
    COSMOS_PORT=8080 \
    COSMOS_DATA_DIR=/var/lib/cosmos/data \
    COSMOS_STATE_ROOT=/var/lib/cosmos/state \
    COSMOS_DOCS_DIR=/srv/cosmos/docs \
    COSMOS_WEB_DIST=/srv/cosmos/web

RUN mkdir -p /var/lib/cosmos/data /var/lib/cosmos/state /srv/cosmos/web /srv/cosmos/docs

ARG COSMOS_SERVER_ARTIFACT=bin/cosmos-server
COPY ${COSMOS_SERVER_ARTIFACT} /usr/local/bin/cosmos-server
RUN chmod 0755 /usr/local/bin/cosmos-server

ARG COSMOS_WEB_DIST_ARTIFACT=frontend/dist
COPY ${COSMOS_WEB_DIST_ARTIFACT} /srv/cosmos/web

RUN chown -R cosmos:cosmos /var/lib/cosmos /srv/cosmos

USER cosmos

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${COSMOS_PORT}/health" || exit 1

CMD ["/usr/local/bin/cosmos-server"]
