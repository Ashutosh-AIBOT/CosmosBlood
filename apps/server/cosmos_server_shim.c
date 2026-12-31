#include <stdint.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <string.h>

int64_t cosmos_server_bound_port(int32_t fd) {
    struct sockaddr_storage ss;
    socklen_t sl = sizeof(ss);
    memset(&ss, 0, sizeof(ss));
    if (getsockname(fd, (struct sockaddr *)&ss, &sl) != 0) return -1;
    if (ss.ss_family == AF_INET) {
        struct sockaddr_in *in = (struct sockaddr_in *)&ss;
        return (int64_t)ntohs(in->sin_port);
    }
    if (ss.ss_family == AF_INET6) {
        struct sockaddr_in6 *in6 = (struct sockaddr_in6 *)&ss;
        return (int64_t)ntohs(in6->sin6_port);
    }
    return -1;
}
