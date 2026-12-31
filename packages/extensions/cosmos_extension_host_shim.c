#include <stdint.h>
#include <stddef.h>

int32_t cosmos_extension_host_register_extension(
    const uint8_t *manifest_json, size_t manifest_json_len
) {
    (void)manifest_json;
    (void)manifest_json_len;
    return 0;
}

int32_t cosmos_extension_host_permission_granted(
    const uint8_t *permission, size_t permission_len
) {
    (void)permission;
    (void)permission_len;
    return 0;
}

int32_t cosmos_extension_host_log(
    int32_t level, const uint8_t *message, size_t message_len
) {
    (void)level;
    (void)message;
    (void)message_len;
    return 0;
}

int32_t cosmos_extension_host_storage_get(
    const uint8_t *key, size_t key_len, uint8_t *out, size_t out_cap
) {
    (void)key;
    (void)key_len;
    (void)out;
    (void)out_cap;
    return 0;
}

int32_t cosmos_extension_host_storage_set(
    const uint8_t *key, size_t key_len, const uint8_t *value, size_t value_len
) {
    (void)key;
    (void)key_len;
    (void)value;
    (void)value_len;
    return 0;
}
