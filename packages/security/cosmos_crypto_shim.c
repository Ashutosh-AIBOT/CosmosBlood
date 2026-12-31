#include <openssl/evp.h>
#include <openssl/crypto.h>
#include <stdint.h>
#include <stddef.h>

int32_t cosmos_crypto_sha256(
    const uint8_t *in_ptr, size_t in_len,
    uint8_t *out_ptr, size_t out_cap
) {
    if (!out_ptr || out_cap < 32) return -1;
    unsigned int md_len = 0;
    const unsigned char *src = in_ptr ? (const unsigned char *)in_ptr : (const unsigned char *)"";
    int ok = EVP_Digest(src, in_len, (unsigned char *)out_ptr, &md_len, EVP_sha256(), NULL);
    return (ok == 1 && md_len == 32) ? 0 : -2;
}

int32_t cosmos_crypto_pbkdf2_sha256(
    const uint8_t *pass_ptr, size_t pass_len,
    const uint8_t *salt_ptr, size_t salt_len,
    uint32_t iterations,
    uint8_t *out_ptr, size_t out_cap
) {
    if (!out_ptr || out_cap < 32 || iterations < 1000) return -1;
    const char *pass = pass_ptr ? (const char *)pass_ptr : "";
    const unsigned char *salt = salt_ptr ? (const unsigned char *)salt_ptr : (const unsigned char *)"";
    int ok = PKCS5_PBKDF2_HMAC(
        pass, (int)pass_len,
        salt, (int)salt_len,
        (int)iterations,
        EVP_sha256(),
        32,
        (unsigned char *)out_ptr
    );
    return (ok == 1) ? 0 : -2;
}

int32_t cosmos_crypto_memcmp_eq(
    const uint8_t *a_ptr, size_t a_len,
    const uint8_t *b_ptr, size_t b_len
) {
    if (a_len != b_len) return 0;
    if (a_len == 0) return 1;
    if (!a_ptr || !b_ptr) return 0;
    return (CRYPTO_memcmp(a_ptr, b_ptr, a_len) == 0) ? 1 : 0;
}
