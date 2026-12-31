#include <sqlite3.h>
#include <stdint.h>
#include <stddef.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>

static char *dup_slice(const uint8_t *ptr, size_t len) {
    char *buf = (char *)malloc(len + 1);
    if (!buf) return NULL;
    if (len > 0 && ptr) memcpy(buf, ptr, len);
    buf[len] = '\0';
    return buf;
}

static int json_escape_char(char c, char *out, size_t out_cap, size_t *olen) {
    if (*olen + 1 >= out_cap) return -1;
    switch (c) {
        case '"':  out[(*olen)++] = '\\'; out[(*olen)++] = '"'; return 0;
        case '\\': out[(*olen)++] = '\\'; out[(*olen)++] = '\\'; return 0;
        case '\b': out[(*olen)++] = '\\'; out[(*olen)++] = 'b'; return 0;
        case '\f': out[(*olen)++] = '\\'; out[(*olen)++] = 'f'; return 0;
        case '\n': out[(*olen)++] = '\\'; out[(*olen)++] = 'n'; return 0;
        case '\r': out[(*olen)++] = '\\'; out[(*olen)++] = 'r'; return 0;
        case '\t': out[(*olen)++] = '\\'; out[(*olen)++] = 't'; return 0;
        default:
            if ((unsigned char)c < 0x20) {
                if (*olen + 6 >= out_cap) return -1;
                int n = snprintf(out + *olen, out_cap - *olen, "\\u%04x", c);
                if (n < 0 || (size_t)n >= out_cap - *olen) return -1;
                *olen += (size_t)n;
                return 0;
            }
            out[(*olen)++] = c;
            return 0;
    }
}

static int json_write_string(char *buf, size_t *len, size_t cap, const char *s, size_t n) {
    if (*len + 1 >= cap) return -1;
    buf[(*len)++] = '"';
    for (size_t i = 0; i < n; i++) {
        if (json_escape_char(s[i], buf, cap, len) != 0) return -1;
    }
    if (*len + 1 >= cap) return -1;
    buf[(*len)++] = '"';
    return 0;
}

static int json_write_raw(char *buf, size_t *len, size_t cap, const char *s, size_t n) {
    if (*len + n >= cap) return -1;
    memcpy(buf + *len, s, n);
    *len += n;
    return 0;
}

#define RAW_STR(buf, len, cap, s) json_write_raw(buf, len, cap, s, strlen(s))

uint64_t cosmos_sqlite_domain_bootstrap(uint64_t handle) {
    if (handle == 0) return 0;
    const char *stmts[] = {
        "CREATE TABLE IF NOT EXISTS cosmos_projects ("
        "tenant_id TEXT NOT NULL, "
        "scope_id TEXT NOT NULL, "
        "id TEXT NOT NULL, "
        "title TEXT NOT NULL, "
        "revision BIGINT NOT NULL, "
        "updated_at_ms BIGINT NOT NULL, "
        "PRIMARY KEY (tenant_id, scope_id, id)"
        ");",
        "CREATE INDEX IF NOT EXISTS idx_cosmos_projects_tenant_scope ON cosmos_projects(tenant_id, scope_id);",
        "CREATE TABLE IF NOT EXISTS cosmos_cards ("
        "tenant_id TEXT NOT NULL, "
        "scope_id TEXT NOT NULL, "
        "project_id TEXT NOT NULL, "
        "id TEXT NOT NULL, "
        "title TEXT NOT NULL, "
        "mode TEXT NOT NULL, "
        "split_enabled INTEGER NOT NULL, "
        "split_ratio INTEGER NOT NULL, "
        "revision BIGINT NOT NULL, "
        "updated_at_ms BIGINT NOT NULL, "
        "PRIMARY KEY (tenant_id, scope_id, project_id, id)"
        ");",
        "CREATE INDEX IF NOT EXISTS idx_cosmos_cards_tenant_scope_project ON cosmos_cards(tenant_id, scope_id, project_id);",
        "CREATE TABLE IF NOT EXISTS cosmos_cost_entries ("
        "id TEXT PRIMARY KEY, "
        "tenant_id TEXT NOT NULL, "
        "scope_id TEXT NOT NULL, "
        "owner_user_id TEXT NOT NULL, "
        "provider TEXT NOT NULL, "
        "model_id TEXT NOT NULL, "
        "billing TEXT NOT NULL, "
        "total_cost_microusd BIGINT NOT NULL, "
        "created_at_ms BIGINT NOT NULL"
        ");",
        "CREATE INDEX IF NOT EXISTS idx_cosmos_cost_entries_tenant_scope ON cosmos_cost_entries(tenant_id, scope_id);",
        "CREATE TABLE IF NOT EXISTS cosmos_skills ("
        "tenant_id TEXT NOT NULL, "
        "scope_id TEXT NOT NULL, "
        "id TEXT NOT NULL, "
        "cue TEXT NOT NULL, "
        "lesson TEXT NOT NULL, "
        "evidence TEXT NOT NULL, "
        "promoted_layer TEXT NOT NULL, "
        "verified_runs BIGINT NOT NULL, "
        "updated_at_ms BIGINT NOT NULL, "
        "PRIMARY KEY (tenant_id, scope_id, id)"
        ");",
        "CREATE INDEX IF NOT EXISTS idx_cosmos_skills_tenant_scope ON cosmos_skills(tenant_id, scope_id);",
        NULL
    };
    int rc = SQLITE_OK;
    for (int i = 0; stmts[i] != NULL && rc == SQLITE_OK; i++) {
        size_t n = strlen(stmts[i]);
        char *sql = dup_slice((const uint8_t *)stmts[i], n);
        if (!sql) return 0;
        rc = sqlite3_exec((sqlite3 *)(uintptr_t)handle, sql, NULL, NULL, NULL);
        free(sql);
    }
    return (uint64_t)(rc == SQLITE_OK ? 1 : 0);
}

int64_t cosmos_sqlite_domain_project_current_rev(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *id, size_t id_len
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT revision FROM cosmos_projects WHERE tenant_id = ?1 AND scope_id = ?2 AND id = ?3";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    int64_t rev = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        rev = (int64_t)sqlite3_column_int64(stmt, 0);
    }
    sqlite3_finalize(stmt);
    return rev;
}

int32_t cosmos_sqlite_domain_upsert_project(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *id, size_t id_len,
    const uint8_t *title, size_t title_len,
    int64_t expected_rev,
    int64_t now_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    int64_t current_rev = cosmos_sqlite_domain_project_current_rev(handle, tenant, tenant_len, scope, scope_len, id, id_len);
    if (current_rev >= 0 && current_rev != expected_rev) {
        return 1;
    }
    int64_t new_rev = (current_rev >= 0) ? current_rev + 1 : 1;
    const char *sql = current_rev >= 0
        ? "UPDATE cosmos_projects SET title = ?4, revision = ?5, updated_at_ms = ?6 WHERE tenant_id = ?1 AND scope_id = ?2 AND id = ?3"
        : "INSERT INTO cosmos_projects (tenant_id, scope_id, id, title, revision, updated_at_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return (int32_t)rc; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)title, (int)title_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 5, (sqlite3_int64)new_rev);
    sqlite3_bind_int64(stmt, 6, (sqlite3_int64)now_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? 0 : (int32_t)rc;
}

int64_t cosmos_sqlite_domain_list_projects(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0 || out_cap == 0) return -1;
    const char *sql = "SELECT id, tenant_id, scope_id, title, revision, updated_at_ms FROM cosmos_projects WHERE tenant_id = ?1 AND scope_id = ?2 ORDER BY id ASC";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    size_t written = 0;
    char *buf = (char *)out_ptr;
    int first = 1;
    RAW_STR(buf, &written, out_cap, "[");
    while (sqlite3_step(stmt) == SQLITE_ROW) {
        if (!first) {
            RAW_STR(buf, &written, out_cap, ",");
        }
        first = 0;
        RAW_STR(buf, &written, out_cap, "{");
        const unsigned char *id_txt = sqlite3_column_text(stmt, 0);
        const unsigned char *tid_txt = sqlite3_column_text(stmt, 1);
        const unsigned char *sid_txt = sqlite3_column_text(stmt, 2);
        const unsigned char *title_txt = sqlite3_column_text(stmt, 3);
        int64_t rev = sqlite3_column_int64(stmt, 4);
        int64_t updated = sqlite3_column_int64(stmt, 5);
        char rev_buf[32], upd_buf[32];
        snprintf(rev_buf, sizeof(rev_buf), "%lld", (long long)rev);
        snprintf(upd_buf, sizeof(upd_buf), "%lld", (long long)updated);
        RAW_STR(buf, &written, out_cap, "\"id\":");
        if (id_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 0);
            if (json_write_string(buf, &written, out_cap, (const char *)id_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"tenant_id\":");
        if (tid_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 1);
            if (json_write_string(buf, &written, out_cap, (const char *)tid_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"scope_id\":");
        if (sid_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 2);
            if (json_write_string(buf, &written, out_cap, (const char *)sid_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"title\":");
        if (title_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 3);
            if (json_write_string(buf, &written, out_cap, (const char *)title_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"revision\":");
        if (json_write_raw(buf, &written, out_cap, rev_buf, strlen(rev_buf)) != 0) break;
        RAW_STR(buf, &written, out_cap, ",\"updated_at_ms\":");
        if (json_write_raw(buf, &written, out_cap, upd_buf, strlen(upd_buf)) != 0) break;
        RAW_STR(buf, &written, out_cap, "}");
    }
    RAW_STR(buf, &written, out_cap, "]");
    if (written < out_cap) { buf[written] = '\0'; }
    sqlite3_finalize(stmt);
    return (int64_t)written;
}

int64_t cosmos_sqlite_domain_card_current_rev(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *project_id, size_t project_id_len,
    const uint8_t *id, size_t id_len
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT revision FROM cosmos_cards WHERE tenant_id = ?1 AND scope_id = ?2 AND project_id = ?3 AND id = ?4";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)project_id, (int)project_id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    int64_t rev = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        rev = (int64_t)sqlite3_column_int64(stmt, 0);
    }
    sqlite3_finalize(stmt);
    return rev;
}

int32_t cosmos_sqlite_domain_upsert_card(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *project_id, size_t project_id_len,
    const uint8_t *id, size_t id_len,
    const uint8_t *title, size_t title_len,
    const uint8_t *mode, size_t mode_len,
    int32_t split_enabled,
    int64_t split_ratio,
    int64_t expected_rev,
    int64_t now_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    int64_t current_rev = cosmos_sqlite_domain_card_current_rev(handle, tenant, tenant_len, scope, scope_len, project_id, project_id_len, id, id_len);
    if (current_rev >= 0 && current_rev != expected_rev) {
        return 1;
    }
    int64_t new_rev = (current_rev >= 0) ? current_rev + 1 : 1;
    const char *sql = current_rev >= 0
        ? "UPDATE cosmos_cards SET title = ?5, mode = ?6, split_enabled = ?7, split_ratio = ?8, revision = ?9, updated_at_ms = ?10 WHERE tenant_id = ?1 AND scope_id = ?2 AND project_id = ?3 AND id = ?4"
        : "INSERT INTO cosmos_cards (tenant_id, scope_id, project_id, id, title, mode, split_enabled, split_ratio, revision, updated_at_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return (int32_t)rc; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)project_id, (int)project_id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 5, (const char *)title, (int)title_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 6, (const char *)mode, (int)mode_len, SQLITE_TRANSIENT);
    sqlite3_bind_int(stmt, 7, split_enabled);
    sqlite3_bind_int64(stmt, 8, (sqlite3_int64)split_ratio);
    sqlite3_bind_int64(stmt, 9, (sqlite3_int64)new_rev);
    sqlite3_bind_int64(stmt, 10, (sqlite3_int64)now_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? 0 : (int32_t)rc;
}

int32_t cosmos_sqlite_domain_delete_project(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *id, size_t id_len
) {
    if (handle == 0) return SQLITE_MISUSE;
    const char *sql1 = "DELETE FROM cosmos_cards WHERE tenant_id = ?1 AND scope_id = ?2 AND project_id = ?3";
    const char *sql2 = "DELETE FROM cosmos_projects WHERE tenant_id = ?1 AND scope_id = ?2 AND id = ?3";
    int rc = SQLITE_OK;
    sqlite3_stmt *stmt = NULL;
    rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql1, -1, &stmt, NULL);
    if (rc == SQLITE_OK && stmt) {
        sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
        rc = sqlite3_step(stmt);
        sqlite3_finalize(stmt);
    }
    if (rc != SQLITE_DONE) return (int32_t)rc;
    stmt = NULL;
    rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql2, -1, &stmt, NULL);
    if (rc == SQLITE_OK && stmt) {
        sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
        sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
        rc = sqlite3_step(stmt);
        sqlite3_finalize(stmt);
    }
    return (rc == SQLITE_DONE) ? 0 : (int32_t)rc;
}

int32_t cosmos_sqlite_domain_append_cost_entry(
    uint64_t handle,
    const uint8_t *id, size_t id_len,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *owner_user_id, size_t owner_user_id_len,
    const uint8_t *provider, size_t provider_len,
    const uint8_t *model_id, size_t model_id_len,
    const uint8_t *billing, size_t billing_len,
    int64_t total_cost_microusd,
    int64_t created_at_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    if (total_cost_microusd < 0) return 2;
    const char *sql = "INSERT INTO cosmos_cost_entries (id, tenant_id, scope_id, owner_user_id, provider, model_id, billing, total_cost_microusd, created_at_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return (int32_t)rc; }
    sqlite3_bind_text(stmt, 1, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)owner_user_id, (int)owner_user_id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 5, (const char *)provider, (int)provider_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 6, (const char *)model_id, (int)model_id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 7, (const char *)billing, (int)billing_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 8, (sqlite3_int64)total_cost_microusd);
    sqlite3_bind_int64(stmt, 9, (sqlite3_int64)created_at_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    if (rc == SQLITE_DONE) return 0;
    if (rc == SQLITE_CONSTRAINT) return 1;
    return (int32_t)rc;
}

int64_t cosmos_sqlite_domain_sum_costs(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0 || out_cap == 0) return -1;
    const char *sql = "SELECT billing, SUM(total_cost_microusd) FROM cosmos_cost_entries WHERE tenant_id = ?1 AND scope_id = ?2 GROUP BY billing";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    int64_t metered = 0, shadow = 0;
    while (sqlite3_step(stmt) == SQLITE_ROW) {
        const unsigned char *billing_txt = sqlite3_column_text(stmt, 0);
        int64_t sum = sqlite3_column_int64(stmt, 1);
        if (billing_txt) {
            const char *b = (const char *)billing_txt;
            if (strcmp(b, "metered_api") == 0) metered = sum;
            else if (strcmp(b, "shadow_subscription") == 0) shadow = sum;
        }
    }
    sqlite3_finalize(stmt);
    size_t written = 0;
    char *buf = (char *)out_ptr;
    char m_buf[32], s_buf[32];
    snprintf(m_buf, sizeof(m_buf), "%lld", (long long)metered);
    snprintf(s_buf, sizeof(s_buf), "%lld", (long long)shadow);
    RAW_STR(buf, &written, out_cap, "{");
    RAW_STR(buf, &written, out_cap, "\"metered_api_microusd\":");
    if (json_write_raw(buf, &written, out_cap, m_buf, strlen(m_buf)) != 0) return (int64_t)written;
    RAW_STR(buf, &written, out_cap, ",");
    RAW_STR(buf, &written, out_cap, "\"shadow_subscription_microusd\":");
    if (json_write_raw(buf, &written, out_cap, s_buf, strlen(s_buf)) != 0) return (int64_t)written;
    RAW_STR(buf, &written, out_cap, "}");
    if (written < out_cap) { buf[written] = '\0'; }
    return (int64_t)written;
}

int64_t cosmos_sqlite_domain_skill_current_rev(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *id, size_t id_len
) {
    if (handle == 0) return -1;
    const char *sql = "SELECT updated_at_ms FROM cosmos_skills WHERE tenant_id = ?1 AND scope_id = ?2 AND id = ?3";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    int64_t rev = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        rev = (int64_t)sqlite3_column_int64(stmt, 0);
    }
    sqlite3_finalize(stmt);
    return rev;
}

int32_t cosmos_sqlite_domain_upsert_skill(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    const uint8_t *id, size_t id_len,
    const uint8_t *cue, size_t cue_len,
    const uint8_t *lesson, size_t lesson_len,
    const uint8_t *evidence, size_t evidence_len,
    const uint8_t *promoted_layer, size_t promoted_layer_len,
    int64_t verified_runs,
    int64_t now_ms
) {
    if (handle == 0) return SQLITE_MISUSE;
    int64_t current_rev = cosmos_sqlite_domain_skill_current_rev(handle, tenant, tenant_len, scope, scope_len, id, id_len);
    const char *sql = current_rev >= 0
        ? "UPDATE cosmos_skills SET cue = ?4, lesson = ?5, evidence = ?6, promoted_layer = ?7, verified_runs = ?8, updated_at_ms = ?9 WHERE tenant_id = ?1 AND scope_id = ?2 AND id = ?3"
        : "INSERT INTO cosmos_skills (tenant_id, scope_id, id, cue, lesson, evidence, promoted_layer, verified_runs, updated_at_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return (int32_t)rc; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, (const char *)id, (int)id_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, (const char *)cue, (int)cue_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 5, (const char *)lesson, (int)lesson_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 6, (const char *)evidence, (int)evidence_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 7, (const char *)promoted_layer, (int)promoted_layer_len, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 8, (sqlite3_int64)verified_runs);
    sqlite3_bind_int64(stmt, 9, (sqlite3_int64)now_ms);
    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? 0 : (int32_t)rc;
}

int64_t cosmos_sqlite_domain_list_skills(
    uint64_t handle,
    const uint8_t *tenant, size_t tenant_len,
    const uint8_t *scope, size_t scope_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (handle == 0 || out_cap == 0) return -1;
    const char *sql = "SELECT id, tenant_id, scope_id, cue, lesson, evidence, promoted_layer, verified_runs, updated_at_ms FROM cosmos_skills WHERE tenant_id = ?1 AND scope_id = ?2 ORDER BY id ASC";
    sqlite3_stmt *stmt = NULL;
    int rc = sqlite3_prepare_v2((sqlite3 *)(uintptr_t)handle, sql, -1, &stmt, NULL);
    if (rc != SQLITE_OK || !stmt) { if (stmt) sqlite3_finalize(stmt); return -1; }
    sqlite3_bind_text(stmt, 1, (const char *)tenant, (int)tenant_len, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, (const char *)scope, (int)scope_len, SQLITE_TRANSIENT);
    size_t written = 0;
    char *buf = (char *)out_ptr;
    int first = 1;
    RAW_STR(buf, &written, out_cap, "[");
    while (sqlite3_step(stmt) == SQLITE_ROW) {
        if (!first) {
            RAW_STR(buf, &written, out_cap, ",");
        }
        first = 0;
        RAW_STR(buf, &written, out_cap, "{");
        const unsigned char *id_txt = sqlite3_column_text(stmt, 0);
        const unsigned char *tid_txt = sqlite3_column_text(stmt, 1);
        const unsigned char *sid_txt = sqlite3_column_text(stmt, 2);
        const unsigned char *cue_txt = sqlite3_column_text(stmt, 3);
        const unsigned char *lesson_txt = sqlite3_column_text(stmt, 4);
        const unsigned char *evidence_txt = sqlite3_column_text(stmt, 5);
        const unsigned char *layer_txt = sqlite3_column_text(stmt, 6);
        int64_t runs = sqlite3_column_int64(stmt, 7);
        int64_t updated = sqlite3_column_int64(stmt, 8);
        char runs_buf[32], upd_buf[32];
        snprintf(runs_buf, sizeof(runs_buf), "%lld", (long long)runs);
        snprintf(upd_buf, sizeof(upd_buf), "%lld", (long long)updated);
        RAW_STR(buf, &written, out_cap, "\"id\":");
        if (id_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 0);
            if (json_write_string(buf, &written, out_cap, (const char *)id_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"tenant_id\":");
        if (tid_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 1);
            if (json_write_string(buf, &written, out_cap, (const char *)tid_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"scope_id\":");
        if (sid_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 2);
            if (json_write_string(buf, &written, out_cap, (const char *)sid_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"cue\":");
        if (cue_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 3);
            if (json_write_string(buf, &written, out_cap, (const char *)cue_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"lesson\":");
        if (lesson_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 4);
            if (json_write_string(buf, &written, out_cap, (const char *)lesson_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"evidence\":");
        if (evidence_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 5);
            if (json_write_string(buf, &written, out_cap, (const char *)evidence_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"promoted_layer\":");
        if (layer_txt) {
            size_t n = (size_t)sqlite3_column_bytes(stmt, 6);
            if (json_write_string(buf, &written, out_cap, (const char *)layer_txt, n) != 0) break;
        }
        RAW_STR(buf, &written, out_cap, ",\"verified_runs\":");
        if (json_write_raw(buf, &written, out_cap, runs_buf, strlen(runs_buf)) != 0) break;
        RAW_STR(buf, &written, out_cap, ",\"updated_at_ms\":");
        if (json_write_raw(buf, &written, out_cap, upd_buf, strlen(upd_buf)) != 0) break;
        RAW_STR(buf, &written, out_cap, "}");
    }
    RAW_STR(buf, &written, out_cap, "]");
    if (written < out_cap) { buf[written] = '\0'; }
    sqlite3_finalize(stmt);
    return (int64_t)written;
}
