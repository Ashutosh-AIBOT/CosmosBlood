#include <libpq-fe.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char *dup_slice(const uint8_t *ptr, size_t len) {
    char *buf = (char *)malloc(len + 1);
    if (!buf) return NULL;
    if (len > 0 && ptr) memcpy(buf, ptr, len);
    buf[len] = '\0';
    return buf;
}

uint64_t cosmos_pg_connect(const uint8_t *dsn_ptr, size_t dsn_len) {
    char *dsn = dup_slice(dsn_ptr, dsn_len);
    if (!dsn) return 0;
    PGconn *conn = PQconnectdb(dsn);
    free(dsn);
    if (!conn) return 0;
    if (PQstatus(conn) != CONNECTION_OK) {
        PQfinish(conn);
        return 0;
    }
    return (uint64_t)(uintptr_t)conn;
}

int32_t cosmos_pg_finish(uint64_t handle) {
    if (handle == 0) return 0;
    PQfinish((PGconn *)(uintptr_t)handle);
    return 0;
}

int32_t cosmos_pg_status(uint64_t handle) {
    if (handle == 0) return -1;
    return (int32_t)PQstatus((PGconn *)(uintptr_t)handle);
}

int32_t cosmos_pg_exec(uint64_t handle, const uint8_t *sql_ptr, size_t sql_len) {
    if (handle == 0) return -1;
    char *sql = dup_slice(sql_ptr, sql_len);
    if (!sql) return -2;
    PGresult *res = PQexec((PGconn *)(uintptr_t)handle, sql);
    free(sql);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    if (st == PGRES_COMMAND_OK || st == PGRES_TUPLES_OK) return 0;
    return (int32_t)st;
}

int64_t cosmos_pg_ping_i64(uint64_t handle) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql = "SELECT 1";
    PGresult *res = PQexecParams(conn, sql, 0, NULL, NULL, NULL, NULL, 0);
    if (!res) return -1;
    int64_t out = -1;
    if (PQresultStatus(res) == PGRES_TUPLES_OK && PQntuples(res) > 0 && PQnfields(res) > 0) {
        char *val = PQgetvalue(res, 0, 0);
        if (val && strcmp(val, "1") == 0) out = 1;
    }
    PQclear(res);
    return out;
}

int32_t cosmos_pg_kv_upsert(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *key_ptr, size_t key_len,
    const uint8_t *val_ptr, size_t val_len,
    int64_t updated_at_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_kv (tenant_id, k, v, updated_at_ms) "
        "VALUES ($1, $2, $3, $4) "
        "ON CONFLICT(tenant_id, k) DO UPDATE "
        "SET v = EXCLUDED.v, updated_at_ms = EXCLUDED.updated_at_ms";
    char ts_buf[32];
    snprintf(ts_buf, sizeof(ts_buf), "%lld", (long long)updated_at_ms);
    const char *params[4];
    int lengths[4];
    int formats[4] = {0, 0, 0, 0};
    char *tenant = dup_slice(tenant_ptr, tenant_len);
    char *key = dup_slice(key_ptr, key_len);
    char *val = dup_slice(val_ptr, val_len);
    if (!tenant || !key || !val) {
        if (tenant) free(tenant);
        if (key) free(key);
        if (val) free(val);
        return -2;
    }
    params[0] = tenant; lengths[0] = (int)tenant_len;
    params[1] = key;    lengths[1] = (int)key_len;
    params[2] = val;    lengths[2] = (int)val_len;
    params[3] = ts_buf; lengths[3] = (int)strlen(ts_buf);
    PGresult *res = PQexecParams(conn, sql, 4, NULL, params, lengths, formats, 0);
    free(tenant);
    free(key);
    free(val);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int64_t cosmos_pg_kv_get(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *key_ptr, size_t key_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql = "SELECT v FROM cosmos_kv WHERE tenant_id = $1 AND k = $2 LIMIT 1";
    const char *params[2];
    int lengths[2];
    int formats[2] = {0, 0};
    char *tenant = dup_slice(tenant_ptr, tenant_len);
    char *key = dup_slice(key_ptr, key_len);
    if (!tenant || !key) {
        if (tenant) free(tenant);
        if (key) free(key);
        return -2;
    }
    params[0] = tenant; lengths[0] = (int)tenant_len;
    params[1] = key;    lengths[1] = (int)key_len;
    PGresult *res = PQexecParams(conn, sql, 2, NULL, params, lengths, formats, 0);
    free(tenant);
    free(key);
    if (!res) return -3;
    int64_t written = -4; /* not found */
    if (PQresultStatus(res) == PGRES_TUPLES_OK) {
        if (PQntuples(res) == 0) {
            written = -4;
        } else {
            if (PQgetisnull(res, 0, 0)) {
                written = -4;
            } else {
                char *val = PQgetvalue(res, 0, 0);
                int n = val ? (int)strlen(val) : 0;
                if (n < 0 || (size_t)n > out_cap) {
                    written = -5; /* buffer too small */
                } else {
                    if (n > 0 && out_ptr) memcpy(out_ptr, val, (size_t)n);
                    written = (int64_t)n;
                }
            }
        }
    } else {
        written = -1;
    }
    PQclear(res);
    return written;
}
