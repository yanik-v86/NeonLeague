#!/bin/sh
set -e

# dynv6's DynDNS API only updates the A record (IPv4). For AAAA updates use
# https://dynv6.com/api/update with the `ipv6` parameter instead.

log() {
  printf '> ddclient: %s\n' "$1"
}

fail() {
  printf '! ddclient: %s\n' "$1" >&2
  exit 1
}

[ -n "${DDNS_HOSTNAME:-}" ] || fail "DDNS_HOSTNAME is not set (see .env.example)"
[ -n "${DYNV6_TOKEN:-}" ] || fail "DYNV6_TOKEN is not set (see .env.example)"

# Reject values that could break out of the generated config.
case "$DDNS_HOSTNAME" in
  *[!A-Za-z0-9._-]*) fail "DDNS_HOSTNAME contains unsupported characters: $DDNS_HOSTNAME" ;;
esac
case "$DYNV6_TOKEN" in
  *[!A-Za-z0-9._-]*) fail "DYNV6_TOKEN contains unsupported characters" ;;
esac

DDNS_INTERVAL="${DDNS_INTERVAL:-300}"
case "$DDNS_INTERVAL" in
  ''|*[!0-9]*) fail "DDNS_INTERVAL must be a number of seconds, got: $DDNS_INTERVAL" ;;
esac
[ "$DDNS_INTERVAL" -ge 60 ] || fail "DDNS_INTERVAL must be at least 60 seconds"

CONF=/var/lib/ddclient/ddclient.conf
CACHE=/var/lib/ddclient/ddclient.cache
PID=/var/lib/ddclient/ddclient.pid

# Keep ddclient's chatter in the container logs instead of syslog.
cat > "$CONF" <<EOF
daemon=$DDNS_INTERVAL
syslog=no
ssl=yes
pid=$PID
cache=$CACHE

protocol=dyndns2
server=dynv6.com
login=none
password='$DYNV6_TOKEN'
usev4=webv4
usev6=disabled
$DDNS_HOSTNAME
EOF
chmod 600 "$CONF"

log "updating $DDNS_HOSTNAME every ${DDNS_INTERVAL}s"
exec ddclient -foreground -file "$CONF"
