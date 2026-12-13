# Tiny image that keeps a dynv6 hostname pointed at the current public IPv4.
# Config is generated at startup from environment variables, so the token
# never has to live in the image or in a config file on disk.
FROM alpine:3.22

RUN apk add --no-cache ddclient

COPY entrypoint.sh /usr/local/bin/ddclient-entrypoint
RUN chmod +x /usr/local/bin/ddclient-entrypoint

# The package ships this unprivileged user and an owned /var/lib/ddclient.
USER ddclient

ENTRYPOINT ["ddclient-entrypoint"]
