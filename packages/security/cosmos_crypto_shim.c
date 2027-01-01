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

int32_t cosmos_crypto_aes256_gcm_encrypt(
    const uint8_t *key_ptr, size_t key_len,
    const uint8_t *nonce_ptr, size_t nonce_len,
    const uint8_t *aad_ptr, size_t aad_len,
    const uint8_t *pt_ptr, size_t pt_len,
    uint8_t *ct_ptr, size_t ct_cap,
    uint8_t *tag_ptr, size_t tag_cap
) {
    if (!key_ptr || key_len != 32) return -1;
    if (!nonce_ptr || nonce_len != 12) return -2;
    if (!tag_ptr || tag_cap < 16) return -3;
    if (pt_len > 0 && !pt_ptr) return -4;
    if (ct_cap < pt_len) return -5;
    if (aad_len > 0 && !aad_ptr) return -6;

    EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();
    if (!ctx) return -10;
    int ok = 0;
    int len = 0;
    int out_len = 0;

    ok = EVP_EncryptInit_ex(ctx, EVP_aes_256_gcm(), NULL, NULL, NULL);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -11; }
    ok = EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_IVLEN, 12, NULL);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -12; }
    ok = EVP_EncryptInit_ex(ctx, NULL, NULL, key_ptr, nonce_ptr);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -13; }

    if (aad_len > 0) {
        ok = EVP_EncryptUpdate(ctx, NULL, &len, aad_ptr, (int)aad_len);
        if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -14; }
    }
    if (pt_len > 0) {
        ok = EVP_EncryptUpdate(ctx, ct_ptr, &len, pt_ptr, (int)pt_len);
        if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -15; }
        out_len = len;
    }
    ok = EVP_EncryptFinal_ex(ctx, ct_ptr + out_len, &len);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -16; }
    out_len += len;
    if ((size_t)out_len != pt_len) { EVP_CIPHER_CTX_free(ctx); return -17; }

    ok = EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_GET_TAG, 16, tag_ptr);
    EVP_CIPHER_CTX_free(ctx);
    if (ok != 1) return -18;
    return 0;
}

int32_t cosmos_crypto_aes256_gcm_decrypt(
    const uint8_t *key_ptr, size_t key_len,
    const uint8_t *nonce_ptr, size_t nonce_len,
    const uint8_t *aad_ptr, size_t aad_len,
    const uint8_t *ct_ptr, size_t ct_len,
    const uint8_t *tag_ptr, size_t tag_len,
    uint8_t *pt_ptr, size_t pt_cap
) {
    if (!key_ptr || key_len != 32) return -1;
    if (!nonce_ptr || nonce_len != 12) return -2;
    if (!tag_ptr || tag_len != 16) return -3;
    if (ct_len > 0 && !ct_ptr) return -4;
    if (pt_cap < ct_len) return -5;
    if (aad_len > 0 && !aad_ptr) return -6;

    EVP_CIPHER_CTX *ctx = EVP_CIPHER_CTX_new();
    if (!ctx) return -10;
    int ok = 0;
    int len = 0;
    int out_len = 0;

    ok = EVP_DecryptInit_ex(ctx, EVP_aes_256_gcm(), NULL, NULL, NULL);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -11; }
    ok = EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_IVLEN, 12, NULL);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -12; }
    ok = EVP_DecryptInit_ex(ctx, NULL, NULL, key_ptr, nonce_ptr);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -13; }

    if (aad_len > 0) {
        ok = EVP_DecryptUpdate(ctx, NULL, &len, aad_ptr, (int)aad_len);
        if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -14; }
    }
    if (ct_len > 0) {
        ok = EVP_DecryptUpdate(ctx, pt_ptr, &len, ct_ptr, (int)ct_len);
        if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -15; }
        out_len = len;
    }

    /* Set expected tag before finalizing. Tag mismatch causes Final to fail. */
    ok = EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_TAG, 16, (void *)tag_ptr);
    if (ok != 1) { EVP_CIPHER_CTX_free(ctx); return -16; }

    ok = EVP_DecryptFinal_ex(ctx, pt_ptr + out_len, &len);
    if (ok != 1) {
        /* Auth/tag failure or other error: wipe any partial plaintext. */
        if (pt_ptr && ct_len > 0) {
            OPENSSL_cleanse(pt_ptr, ct_len);
        }
        EVP_CIPHER_CTX_free(ctx);
        return -17;
    }
    out_len += len;
    EVP_CIPHER_CTX_free(ctx);
    if ((size_t)out_len != ct_len) return -18;
    return 0;
}
