#include <libpq-fe.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char *dup_slice(const uint8_t *ptr, size_t len) {
    if (!ptr && len > 0) return NULL;
    char *buf = (char *)malloc(len + 1);
    if (!buf) return NULL;
    if (len > 0) memcpy(buf, ptr, len);
    buf[len] = '\0';
    return buf;
}

static void free_slices(char **ptrs, int n) {
    for (int i = 0; i < n; i++) { if (ptrs[i]) free(ptrs[i]); }
}

/* Static DDL only - no user values are interpolated here. */
static const char *BOOTSTRAP_SQL =
    "CREATE TABLE IF NOT EXISTS cosmos_users ("
    "id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, email TEXT NOT NULL UNIQUE, "
    "display_name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL, "
    "created_at_ms BIGINT NOT NULL);"
    "CREATE TABLE IF NOT EXISTS cosmos_sessions ("
    "id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, user_id TEXT NOT NULL, "
    "token_hash TEXT NOT NULL UNIQUE, expires_at_ms BIGINT NOT NULL, "
    "revoked_at_ms BIGINT, world_epoch BIGINT NOT NULL DEFAULT 0);"
    "CREATE TABLE IF NOT EXISTS cosmos_app_settings ("
    "tenant_id TEXT NOT NULL, user_id TEXT NOT NULL, section TEXT NOT NULL, "
    "payload_json TEXT NOT NULL, revision BIGINT NOT NULL, "
    "PRIMARY KEY (tenant_id, user_id, section));"
    "CREATE TABLE IF NOT EXISTS cosmos_projects ("
    "id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, scope_id TEXT NOT NULL, "
    "title TEXT NOT NULL, revision BIGINT NOT NULL, updated_at_ms BIGINT NOT NULL);"
    "CREATE TABLE IF NOT EXISTS cosmos_cost_entries ("
    "id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, scope_id TEXT NOT NULL, "
    "billing TEXT NOT NULL, amount_cents BIGINT NOT NULL, currency TEXT NOT NULL, "
    "recorded_at_ms BIGINT NOT NULL);"
    "CREATE TABLE IF NOT EXISTS cosmos_skills ("
    "id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, user_id TEXT NOT NULL, "
    "name TEXT NOT NULL, level TEXT NOT NULL, updated_at_ms BIGINT NOT NULL);"
    "CREATE INDEX IF NOT EXISTS cosmos_users_tenant_email_idx ON cosmos_users(tenant_id, email);"
    "CREATE INDEX IF NOT EXISTS cosmos_sessions_tenant_expires_idx ON cosmos_sessions(tenant_id, expires_at_ms);"
    "CREATE INDEX IF NOT EXISTS cosmos_cost_entries_tenant_billing_idx ON cosmos_cost_entries(tenant_id, billing);"
    "CREATE INDEX IF NOT EXISTS cosmos_skills_tenant_user_idx ON cosmos_skills(tenant_id, user_id);";

int32_t cosmos_pg_domain_bootstrap(uint64_t handle) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    PGresult *res = PQexec(conn, BOOTSTRAP_SQL);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

/* Every wrapper below binds 100% of user values via PQexecParams placeholders.
   No SQL string is ever built from user input. */

int32_t cosmos_pg_user_insert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *email_ptr, size_t email_len,
    const uint8_t *display_name_ptr, size_t display_name_len,
    const uint8_t *role_ptr, size_t role_len,
    const uint8_t *password_hash_ptr, size_t password_hash_len,
    int64_t created_at_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_users (id, tenant_id, email, display_name, role, password_hash, created_at_ms) "
        "VALUES ($1, $2, $3, $4, $5, $6, $7)";
    char ts_buf[32];
    snprintf(ts_buf, sizeof(ts_buf), "%lld", (long long)created_at_ms);
    const char *params[7];
    int lengths[7];
    char *owned[7] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    owned[2] = dup_slice(email_ptr, email_len);
    owned[3] = dup_slice(display_name_ptr, display_name_len);
    owned[4] = dup_slice(role_ptr, role_len);
    owned[5] = dup_slice(password_hash_ptr, password_hash_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = owned[2]; lengths[2] = (int)email_len;
    params[3] = owned[3]; lengths[3] = (int)display_name_len;
    params[4] = owned[4]; lengths[4] = (int)role_len;
    params[5] = owned[5]; lengths[5] = (int)password_hash_len;
    params[6] = ts_buf;                 lengths[6] = (int)strlen(ts_buf);
    for (int i = 0; i < 7; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 7); return -2; }
    PGresult *res = PQexecParams(conn, sql, 7, NULL, params, lengths, NULL, 0);
    free_slices(owned, 6);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int64_t cosmos_pg_user_get_by_email(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *email_ptr, size_t email_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql = "SELECT id FROM cosmos_users WHERE tenant_id = $1 AND email = $2 LIMIT 1";
    const char *params[2];
    int lengths[2];
    char *owned[2] = {0};
    owned[0] = dup_slice(tenant_ptr, tenant_len);
    owned[1] = dup_slice(email_ptr, email_len);
    params[0] = owned[0]; lengths[0] = (int)tenant_len;
    params[1] = owned[1]; lengths[1] = (int)email_len;
    for (int i = 0; i < 2; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 2); return -2; }
    PGresult *res = PQexecParams(conn, sql, 2, NULL, params, lengths, NULL, 0);
    free_slices(owned, 2);
    if (!res) return -3;
    int64_t written = -4;
    if (PQresultStatus(res) == PGRES_TUPLES_OK) {
        if (PQntuples(res) == 0) {
            written = -4;
        } else if (PQgetisnull(res, 0, 0)) {
            written = -4;
        } else {
            char *val = PQgetvalue(res, 0, 0);
            int n = val ? (int)strlen(val) : 0;
            if (n < 0 || (size_t)n > out_cap) {
                written = -5;
            } else {
                if (n > 0 && out_ptr) memcpy(out_ptr, val, (size_t)n);
                written = (int64_t)n;
            }
        }
    } else {
        written = -1;
    }
    PQclear(res);
    return written;
}

int32_t cosmos_pg_session_insert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_id_ptr, size_t user_id_len,
    const uint8_t *token_hash_ptr, size_t token_hash_len,
    int64_t expires_at_ms,
    int64_t revoked_at_ms,
    int64_t world_epoch
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_sessions (id, tenant_id, user_id, token_hash, expires_at_ms, revoked_at_ms, world_epoch) "
        "VALUES ($1, $2, $3, $4, $5, $6, $7)";
    char es_buf[32]; snprintf(es_buf, sizeof(es_buf), "%lld", (long long)expires_at_ms);
    char rv_buf[32]; snprintf(rv_buf, sizeof(rv_buf), "%lld", (long long)revoked_at_ms);
    char we_buf[32]; snprintf(we_buf, sizeof(we_buf), "%lld", (long long)world_epoch);
    const char *params[7];
    int lengths[7];
    char *owned[4] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    owned[2] = dup_slice(user_id_ptr, user_id_len);
    owned[3] = dup_slice(token_hash_ptr, token_hash_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = owned[2]; lengths[2] = (int)user_id_len;
    params[3] = owned[3]; lengths[3] = (int)token_hash_len;
    params[4] = es_buf;                 lengths[4] = (int)strlen(es_buf);
    if (revoked_at_ms < 0) { params[5] = NULL; lengths[5] = 0; } else { params[5] = rv_buf; lengths[5] = (int)strlen(rv_buf); }
    params[6] = we_buf;                 lengths[6] = (int)strlen(we_buf);
    for (int i = 0; i < 4; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 4); return -2; }
    PGresult *res = PQexecParams(conn, sql, 7, NULL, params, lengths, NULL, 0);
    free_slices(owned, 4);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int32_t cosmos_pg_session_revoke(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    int64_t now_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "UPDATE cosmos_sessions SET revoked_at_ms = $3 WHERE id = $1 AND tenant_id = $2 AND revoked_at_ms IS NULL";
    char now_buf[32]; snprintf(now_buf, sizeof(now_buf), "%lld", (long long)now_ms);
    const char *params[3];
    int lengths[3];
    char *owned[2] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = now_buf;                lengths[2] = (int)strlen(now_buf);
    for (int i = 0; i < 2; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 2); return -2; }
    PGresult *res = PQexecParams(conn, sql, 3, NULL, params, lengths, NULL, 0);
    free_slices(owned, 2);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int32_t cosmos_pg_session_purge_expired(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    int64_t now_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql = "DELETE FROM cosmos_sessions WHERE tenant_id = $1 AND expires_at_ms < $2";
    char now_buf[32]; snprintf(now_buf, sizeof(now_buf), "%lld", (long long)now_ms);
    const char *params[2];
    int lengths[2];
    char *owned[1] = {0};
    owned[0] = dup_slice(tenant_ptr, tenant_len);
    params[0] = owned[0]; lengths[0] = (int)tenant_len;
    params[1] = now_buf;                lengths[1] = (int)strlen(now_buf);
    if (!owned[0] && lengths[0] > 0) { free_slices(owned, 1); return -2; }
    PGresult *res = PQexecParams(conn, sql, 2, NULL, params, lengths, NULL, 0);
    free_slices(owned, 1);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

/* Optimistic revision check: the ON CONFLICT ... WHERE revision = $expected
   clause updates zero rows when the stored revision is stale. PQcmdTuples == 0
   therefore means a stale-revision conflict; any nonzero row count is success. */
int32_t cosmos_pg_project_upsert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *scope_id_ptr, size_t scope_id_len,
    const uint8_t *title_ptr, size_t title_len,
    int64_t revision,
    int64_t updated_at_ms,
    int64_t expected_rev
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_projects (id, tenant_id, scope_id, title, revision, updated_at_ms) "
        "VALUES ($1, $2, $3, $4, $5, $6) "
        "ON CONFLICT(id) DO UPDATE "
        "SET scope_id = EXCLUDED.scope_id, title = EXCLUDED.title, "
        "    revision = EXCLUDED.revision, updated_at_ms = EXCLUDED.updated_at_ms "
        "WHERE cosmos_projects.revision = $7";
    char rev_buf[32]; snprintf(rev_buf, sizeof(rev_buf), "%lld", (long long)revision);
    char up_buf[32]; snprintf(up_buf, sizeof(up_buf), "%lld", (long long)updated_at_ms);
    char ex_buf[32]; snprintf(ex_buf, sizeof(ex_buf), "%lld", (long long)expected_rev);
    const char *params[7];
    int lengths[7];
    char *owned[4] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    owned[2] = dup_slice(scope_id_ptr, scope_id_len);
    owned[3] = dup_slice(title_ptr, title_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = owned[2]; lengths[2] = (int)scope_id_len;
    params[3] = owned[3]; lengths[3] = (int)title_len;
    params[4] = rev_buf;                lengths[4] = (int)strlen(rev_buf);
    params[5] = up_buf;                 lengths[5] = (int)strlen(up_buf);
    params[6] = ex_buf;                 lengths[6] = (int)strlen(ex_buf);
    for (int i = 0; i < 4; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 4); return -2; }
    PGresult *res = PQexecParams(conn, sql, 7, NULL, params, lengths, NULL, 0);
    free_slices(owned, 4);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    if (st != PGRES_COMMAND_OK) { PQclear(res); return (int32_t)st; }
    const char *nt = PQcmdTuples(res);
    int64_t rows = nt ? (int64_t)atol(nt) : 0;
    PQclear(res);
    if (rows == 0) return 1; /* stale revision conflict */
    return 0;
}

int32_t cosmos_pg_project_delete(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    int64_t revision
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "DELETE FROM cosmos_projects WHERE id = $1 AND tenant_id = $2 AND revision = $3";
    char rev_buf[32]; snprintf(rev_buf, sizeof(rev_buf), "%lld", (long long)revision);
    const char *params[3];
    int lengths[3];
    char *owned[2] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = rev_buf;                lengths[2] = (int)strlen(rev_buf);
    for (int i = 0; i < 2; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 2); return -2; }
    PGresult *res = PQexecParams(conn, sql, 3, NULL, params, lengths, NULL, 0);
    free_slices(owned, 2);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int32_t cosmos_pg_cost_append(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *scope_id_ptr, size_t scope_id_len,
    const uint8_t *billing_ptr, size_t billing_len,
    int64_t amount_cents,
    const uint8_t *currency_ptr, size_t currency_len,
    int64_t recorded_at_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_cost_entries (id, tenant_id, scope_id, billing, amount_cents, currency, recorded_at_ms) "
        "VALUES ($1, $2, $3, $4, $5, $6, $7)";
    char amt_buf[32]; snprintf(amt_buf, sizeof(amt_buf), "%lld", (long long)amount_cents);
    char rec_buf[32]; snprintf(rec_buf, sizeof(rec_buf), "%lld", (long long)recorded_at_ms);
    const char *params[7];
    int lengths[7];
    char *owned[4] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    owned[2] = dup_slice(scope_id_ptr, scope_id_len);
    owned[3] = dup_slice(billing_ptr, billing_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = owned[2]; lengths[2] = (int)scope_id_len;
    params[3] = owned[3]; lengths[3] = (int)billing_len;
    params[4] = amt_buf;                lengths[4] = (int)strlen(amt_buf);
    params[5] = dup_slice(currency_ptr, currency_len); lengths[5] = (int)currency_len;
    params[6] = rec_buf;                lengths[6] = (int)strlen(rec_buf);
    for (int i = 0; i < 4; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 4); free(params[5]); return -2; }
    if (!params[5] && lengths[5] > 0) { free_slices(owned, 4); return -2; }
    PGresult *res = PQexecParams(conn, sql, 7, NULL, params, lengths, NULL, 0);
    free_slices(owned, 4);
    free((char *)params[5]);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}

int64_t cosmos_pg_cost_sum_totals(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql = "SELECT billing, SUM(amount_cents) FROM cosmos_cost_entries WHERE tenant_id = $1 GROUP BY billing ORDER BY billing ASC";
    const char *params[1];
    int lengths[1];
    char *owned[1] = {0};
    owned[0] = dup_slice(tenant_ptr, tenant_len);
    params[0] = owned[0]; lengths[0] = (int)tenant_len;
    if (!owned[0] && lengths[0] > 0) { free_slices(owned, 1); return -2; }
    PGresult *res = PQexecParams(conn, sql, 1, NULL, params, lengths, NULL, 0);
    free_slices(owned, 1);
    if (!res) return -3;
    int64_t written = -4;
    if (PQresultStatus(res) == PGRES_TUPLES_OK && PQntuples(res) > 0) {
        size_t total = 0;
        int rows = PQntuples(res);
        for (int r = 0; r < rows && total < out_cap; r++) {
            const char *billing = PQgetvalue(res, r, 0);
            const char *total_s = PQgetvalue(res, r, 1);
            if (!billing || !total_s) continue;
            int n = (int)snprintf((char *)out_ptr + total, out_cap - total, "%s=%s\n", billing, total_s);
            if (n < 0) break;
            total += (size_t)n;
        }
        written = (int64_t)total;
    }
    PQclear(res);
    return written;
}

int32_t cosmos_pg_skill_upsert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_id_ptr, size_t user_id_len,
    const uint8_t *name_ptr, size_t name_len,
    const uint8_t *level_ptr, size_t level_len,
    int64_t updated_at_ms
) {
    if (handle == 0) return -1;
    PGconn *conn = (PGconn *)(uintptr_t)handle;
    const char *sql =
        "INSERT INTO cosmos_skills (id, tenant_id, user_id, name, level, updated_at_ms) "
        "VALUES ($1, $2, $3, $4, $5, $6) "
        "ON CONFLICT(id) DO UPDATE "
        "SET name = EXCLUDED.name, level = EXCLUDED.level, updated_at_ms = EXCLUDED.updated_at_ms";
    char up_buf[32]; snprintf(up_buf, sizeof(up_buf), "%lld", (long long)updated_at_ms);
    const char *params[6];
    int lengths[6];
    char *owned[5] = {0};
    owned[0] = dup_slice(id_ptr, id_len);
    owned[1] = dup_slice(tenant_ptr, tenant_len);
    owned[2] = dup_slice(user_id_ptr, user_id_len);
    owned[3] = dup_slice(name_ptr, name_len);
    owned[4] = dup_slice(level_ptr, level_len);
    params[0] = owned[0]; lengths[0] = (int)id_len;
    params[1] = owned[1]; lengths[1] = (int)tenant_len;
    params[2] = owned[2]; lengths[2] = (int)user_id_len;
    params[3] = owned[3]; lengths[3] = (int)name_len;
    params[4] = owned[4]; lengths[4] = (int)level_len;
    params[5] = up_buf;                 lengths[5] = (int)strlen(up_buf);
    for (int i = 0; i < 5; i++) if (!owned[i] && lengths[i] > 0) { free_slices(owned, 5); return -2; }
    PGresult *res = PQexecParams(conn, sql, 6, NULL, params, lengths, NULL, 0);
    free_slices(owned, 5);
    if (!res) return -3;
    ExecStatusType st = PQresultStatus(res);
    PQclear(res);
    return (st == PGRES_COMMAND_OK) ? 0 : (int32_t)st;
}
