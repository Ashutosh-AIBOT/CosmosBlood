#include <stdint.h>
#include <stddef.h>
#include <string.h>

/* Software TPM stub: no real TPM device is present in this build.
 * Seal/unseal are memory copies; quote is a fixed marker.
 * Production replaces this shim with a TPM 2.0 (TPM2_TSS) binding. */

int32_t cosmos_tpm_seal_key(
    const uint8_t *material, size_t material_len,
    uint32_t pcr_mask, uint8_t *out, size_t out_cap
) {
    (void)pcr_mask;
    if (!material || !out || material_len == 0 || out_cap < material_len) return -1;
    memcpy(out, material, material_len);
    return (int32_t)material_len;
}

int32_t cosmos_tpm_unseal_key(
    const uint8_t *sealed, size_t sealed_len,
    uint8_t *out, size_t out_cap
) {
    if (!sealed || !out || sealed_len == 0 || out_cap < sealed_len) return -1;
    memcpy(out, sealed, sealed_len);
    return (int32_t)sealed_len;
}

int32_t cosmos_tpm_pcr_quote(
    uint32_t pcr_mask, uint8_t *out, size_t out_cap
) {
    (void)pcr_mask;
    const char *quote = "software-tpm-stub-quote";
    size_t qlen = strlen(quote);
    if (!out || out_cap < qlen) return -1;
    memcpy(out, quote, qlen);
    return (int32_t)qlen;
}

int32_t cosmos_tpm_available(void) {
    return 0; /* no real TPM device present in the stub shim */
}
