#include <sqlite3.h>
#include <stdint.h>
#include <stddef.h>
#include <stdlib.h>
#include <string.h>

static char *dup_slice(const uint8_t *ptr, size_t len) {
    char *buf = (char *)malloc(len + 1);
    if (!buf) return NULL;
    if (len > 0 && ptr) memcpy(buf, ptr, len);
    buf[len] = '\0';
    return buf;
}

uint64_t cosmos_sqlite_open(const uint8_t *path_ptr, size_t path_len) {
    char *path = dup_slice(path_ptr, path_len);
    if (!path) return 0;
    sqlite3 *db = NULL;
    int flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX;
    int rc = sqlite3_open_v2(path, &db, flags, NULL);
    free(path);
    if (rc != SQLITE_OK) {
        if (db) sqlite3_close(db);
        return 0;
    }
    return (uint64_t)(uintptr_t)db;
}

int32_t cosmos_sqlite_close(uint64_t handle) {
    if (handle == 0) return SQLITE_OK;
    return (int32_t)sqlite3_close((sqlite3 *)(uintptr_t)handle);
}

int32_t cosmos_sqlite_exec(uint64_t handle, const uint8_t *sql_ptr, size_t sql_len) {
    if (handle == 0) return SQLITE_MISUSE;
    char *sql = dup_slice(sql_ptr, sql_len);
    if (!sql) return SQLITE_NOMEM;
    int rc = sqlite3_exec((sqlite3 *)(uintptr_t)handle, sql, NULL, NULL, NULL);
    free(sql);
    return (int32_t)rc;
}

int64_t cosmos_sqlite_query_i64(uint64_t handle, const uint8_t *sql_ptr, size_t sql_len) {
    if (handle == 0) return -1;
    char *sql = dup_slice(sql_ptr, sql_len);
    if (!sql) return -1;
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    free(sql);
    if (rc != SQLITE_OK || !stmt) {
        if (stmt) sqlite3_finalize(stmt);
        return -1;
    }
    int64_t out = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        out = (int64_t)sqlite3_column_int64(stmt, 0);
    }
    sqlite3_finalize(stmt);
    return out;
}

int32_t cosmos_sqlite_exec_kv_upsert(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *key_ptr, size_t key_len,
    const uint8_t *val_ptr, size_t val_len,
    int64_t updated_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql =
        "INSERT INTO cosmos_kv (tenant_id, k, v, updated_at_ms) "
        "VALUES (?1, ?2, ?3, ?4) "
        "ON CONFLICT(tenant_id, k) DO UPDATE SET v = excluded.v, updated_at_ms = excluded.updated_at_ms";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)key_ptr, (int)key_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)val_ptr, (int)val_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 4, (sqlite3_int64)updated_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}

int64_t cosmos_sqlite_exec_kv_get(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *key_ptr, size_t key_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT v FROM cosmos_kv WHERE tenant_id = ?1 AND k = ?2 LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return -1;
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)key_ptr, (int)key_len, SQLITE_TRANSIENT);
    int64_t written = -2; /* -2 = not found */
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        const unsigned char *text = sqlite3_column_text(stmt, 0);
        int n = sqlite3_column_bytes(stmt, 0);
        if (n < 0 || (size_t)n > out_cap) {
            written = -3; /* buffer too small */
        } else {
            if (n > 0 && text && out_ptr) memcpy(out_ptr, text, (size_t)n);
            written = (int64_t)n;
        }
    }
    sqlite3_finalize(stmt);
    return written;
}

int64_t cosmos_sqlite_migration_applied(uint64_t handle, int64_t version) {
    if (handle == 0) return -1;
    const char *sql = "SELECT COUNT(*) FROM schema_migrations WHERE version = ?1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_int64(stmt, 1, (sqlite3_int64)version);
    int64_t out = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) out = (int64_t)sqlite3_column_int64(stmt, 0);
    sqlite3_finalize(stmt);
    return out;
}

int32_t cosmos_sqlite_migration_record(
    uint64_t handle,
    int64_t version,
    const uint8_t *name_ptr, size_t name_len,
    int64_t applied_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "INSERT INTO schema_migrations(version,name,applied_at_ms) VALUES (?1,?2,?3)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_int64(stmt, 1, (sqlite3_int64)version);
    sqlite3_bind_text(stmt, 2, (const char *)name_ptr, (int)name_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 3, (sqlite3_int64)applied_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}
