# Multi-stage rootless CosmosBlood server image (zero secrets baked in).
FROM debian:bookworm-slim AS runtime
RUN useradd -m -u 10001 cosmos
USER cosmos
WORKDIR /home/cosmos
ENV COSMOS_BIND_HOST=0.0.0.0
ENV COSMOS_PORT=8080
ENV COSMOS_DATA_DIR=/var/lib/cosmos/data
ENV COSMOS_STATE_ROOT=/var/lib/cosmos/state
EXPOSE 8080
CMD ["sh", "-c", "echo 'Mount compiled cosmos-server binary at /usr/local/bin/cosmos-server'"]
