#include <sqlite3.h>
#include <stdint.h>
#include <stddef.h>
#include <stdlib.h>
#include <string.h>

static int64_t copy_text_col(sqlite3_stmt *stmt, int col, uint8_t *out_ptr, size_t out_cap) {
    const unsigned char *text = sqlite3_column_text(stmt, col);
    int n = sqlite3_column_bytes(stmt, col);
    if (n < 0) return -1;
    if ((size_t)n > out_cap) return -3;
    if (n > 0 && text && out_ptr) memcpy(out_ptr, text, (size_t)n);
    return (int64_t)n;
}

int32_t cosmos_sqlite_user_insert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *email_ptr, size_t email_len,
    const uint8_t *name_ptr, size_t name_len,
    const uint8_t *role_ptr, size_t role_len,
    const uint8_t *hash_ptr, size_t hash_len,
    int64_t created_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "INSERT INTO users (id, tenant_id, email, display_name, role, password_hash, created_at_ms) VALUES (?1,?2,?3,?4,?5,?6,?7)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)id_ptr, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)email_ptr, (int)email_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)name_ptr, (int)name_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 5, (const char *)role_ptr, (int)role_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 6, (const char *)hash_ptr, (int)hash_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 7, (sqlite3_int64)created_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}

int64_t cosmos_sqlite_user_get_by_email(
    uint64_t handle,
    const uint8_t *email_ptr, size_t email_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT id||char(31)||tenant_id||char(31)||email||char(31)||display_name||char(31)||role||char(31)||password_hash||char(31)||CAST(created_at_ms AS TEXT) FROM users WHERE lower(email)=lower(?1) LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)email_ptr, (int)email_len, SQLITE_TRANSIENT);
    int64_t written = -2;
    if (sqlite3_step(stmt) == SQLITE_ROW) written = copy_text_col(stmt, 0, out_ptr, out_cap);
    sqlite3_finalize(stmt);
    return written;
}

int64_t cosmos_sqlite_user_get_by_username(
    uint64_t handle,
    const uint8_t *username_ptr, size_t username_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT id||char(31)||tenant_id||char(31)||email||char(31)||display_name||char(31)||role||char(31)||password_hash||char(31)||CAST(created_at_ms AS TEXT) FROM users WHERE lower(username)=lower(?1) LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)username_ptr, (int)username_len, SQLITE_TRANSIENT);
    int64_t written = -2;
    if (sqlite3_step(stmt) == SQLITE_ROW) written = copy_text_col(stmt, 0, out_ptr, out_cap);
    sqlite3_finalize(stmt);
    return written;
}

int32_t cosmos_sqlite_user_set_username(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *username_ptr, size_t username_len
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "UPDATE users SET username=?2 WHERE id=?1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)id_ptr, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)username_ptr, (int)username_len, SQLITE_TRANSIENT);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}

int64_t cosmos_sqlite_user_get_by_id(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *id_ptr, size_t id_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT id||char(31)||tenant_id||char(31)||email||char(31)||display_name||char(31)||role||char(31)||password_hash||char(31)||CAST(created_at_ms AS TEXT) FROM users WHERE tenant_id=?1 AND id=?2 LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)id_ptr, (int)id_len, SQLITE_TRANSIENT);
    int64_t written = -2;
    if (sqlite3_step(stmt) == SQLITE_ROW) written = copy_text_col(stmt, 0, out_ptr, out_cap);
    sqlite3_finalize(stmt);
    return written;
}

int64_t cosmos_sqlite_user_count(uint64_t handle) {
    if (handle == 0) return -1;
    const char *sql = "SELECT COUNT(*) FROM users";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    int64_t out = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) out = (int64_t)sqlite3_column_int64(stmt, 0);
    sqlite3_finalize(stmt);
    return out;
}

int32_t cosmos_sqlite_session_insert(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_ptr, size_t user_len,
    const uint8_t *hash_ptr, size_t hash_len,
    int64_t expires_at_ms,
    int64_t created_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "INSERT INTO sessions (id,tenant_id,user_id,token_hash,expires_at_ms,revoked_at_ms,world_epoch) VALUES (?1,?2,?3,?4,?5,NULL,?6)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)id_ptr, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)user_ptr, (int)user_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)hash_ptr, (int)hash_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 5, (sqlite3_int64)expires_at_ms);
    sqlite3_bind_int64(stmt, 6, (sqlite3_int64)created_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}

int64_t cosmos_sqlite_session_get_by_hash(
    uint64_t handle,
    const uint8_t *hash_ptr, size_t hash_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT id||char(31)||tenant_id||char(31)||user_id||char(31)||token_hash||char(31)||CAST(expires_at_ms AS TEXT)||char(31)||COALESCE(CAST(revoked_at_ms AS TEXT),'')||char(31)||CAST(world_epoch AS TEXT) FROM sessions WHERE token_hash=?1 LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)hash_ptr, (int)hash_len, SQLITE_TRANSIENT);
    int64_t written = -2;
    if (sqlite3_step(stmt) == SQLITE_ROW) written = copy_text_col(stmt, 0, out_ptr, out_cap);
    sqlite3_finalize(stmt);
    return written;
}

int32_t cosmos_sqlite_session_revoke(
    uint64_t handle,
    const uint8_t *id_ptr, size_t id_len,
    int64_t revoked_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "UPDATE sessions SET revoked_at_ms=?2 WHERE id=?1 AND revoked_at_ms IS NULL";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)id_ptr, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 2, (sqlite3_int64)revoked_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? SQLITE_OK : (int32_t)rc;
}

int64_t cosmos_sqlite_setting_get(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_ptr, size_t user_len,
    const uint8_t *section_ptr, size_t section_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT payload_json||char(31)||CAST(revision AS TEXT) FROM app_settings WHERE tenant_id=?1 AND user_id=?2 AND section=?3 LIMIT 1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)user_ptr, (int)user_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)section_ptr, (int)section_len, SQLITE_TRANSIENT);
    int64_t written = -2;
    if (sqlite3_step(stmt) == SQLITE_ROW) written = copy_text_col(stmt, 0, out_ptr, out_cap);
    sqlite3_finalize(stmt);
    return written;
}

int32_t cosmos_sqlite_setting_upsert(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_ptr, size_t user_len,
    const uint8_t *section_ptr, size_t section_len,
    const uint8_t *payload_ptr, size_t payload_len,
    int64_t expected_rev,
    int64_t new_rev
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql_ins = "INSERT INTO app_settings (tenant_id,user_id,section,payload_json,revision) VALUES (?1,?2,?3,?4,?5)";
    const char *sql_upd = "UPDATE app_settings SET payload_json=?4, revision=?5 WHERE tenant_id=?1 AND user_id=?2 AND section=?3 AND revision=?6";
    char *sql = (expected_rev == 0) ? (char*)sql_ins : (char*)sql_upd;
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)user_ptr, (int)user_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)section_ptr, (int)section_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)payload_ptr, (int)payload_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 5, (sqlite3_int64)new_rev);
    if (expected_rev != 0) sqlite3_bind_int64(stmt, 6, (sqlite3_int64)expected_rev);
    rc = sqlite3_step(stmt);
    int changes = sqlite3_changes((sqlite3 *)(uintptr_t)handle);
    sqlite3_finalize(stmt);
    if (rc != SQLITE_DONE) {
        if (expected_rev == 0 && rc == SQLITE_CONSTRAINT) return 1001;
        return (int32_t)rc;
    }
    if (expected_rev != 0 && changes == 0) return 1001;
    return SQLITE_OK;
}

int32_t cosmos_sqlite_session_touch_expiry(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *session_ptr, size_t session_len,
    int64_t new_expires_at_ms,
    int64_t now_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql =
        "UPDATE sessions SET expires_at_ms=?4 "
        "WHERE id=?2 AND tenant_id=?1 AND revoked_at_ms IS NULL AND expires_at_ms > ?3";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) return (int32_t)rc;
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)session_ptr, (int)session_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 3, (sqlite3_int64)now_ms);
    sqlite3_bind_int64(stmt, 4, (sqlite3_int64)new_expires_at_ms);
    rc = sqlite3_step(stmt);
    int changes = sqlite3_changes((sqlite3 *)(uintptr_t)handle);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? ((changes > 0) ? 1 : 0) : (int32_t)rc;
}

int64_t cosmos_sqlite_purge_expired_sessions(uint64_t handle, int64_t now_ms) {
    if (handle == 0) return -1;
    const char *sql = "DELETE FROM sessions WHERE expires_at_ms <= ?1";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_int64(stmt, 1, (sqlite3_int64)now_ms);
    rc = sqlite3_step(stmt);
    int64_t changes = (int64_t)sqlite3_changes((sqlite3 *)(uintptr_t)handle);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? changes : -1;
}

int64_t cosmos_sqlite_count_active_sessions_for_user(
    uint64_t handle,
    const uint8_t *tenant_ptr, size_t tenant_len,
    const uint8_t *user_ptr, size_t user_len,
    int64_t now_ms
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT COUNT(*) FROM sessions WHERE tenant_id=?1 AND user_id=?2 AND revoked_at_ms IS NULL AND expires_at_ms > ?3";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant_ptr, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)user_ptr, (int)user_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 3, (sqlite3_int64)now_ms);
    int64_t out = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) out = (int64_t)sqlite3_column_int64(stmt, 0);
    sqlite3_finalize(stmt);
    return out;
}

int32_t cosmos_sqlite_session_bump_epoch(
    uint64_t handle,
    const uint8_t *session_ptr, size_t session_len,
    int64_t new_epoch
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql = "UPDATE sessions SET world_epoch=?2 WHERE id=?1 AND revoked_at_ms IS NULL";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return (int32_t)rc; }
    sqlite3_bind_text(stmt, 1, (const char *)session_ptr, (int)session_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 2, (sqlite3_int64)new_epoch);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return rc == SQLITE_DONE ? 1 : (int32_t)rc;
}
