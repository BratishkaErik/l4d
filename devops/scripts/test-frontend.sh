#!/bin/bash

FAIL=0

if sudo ufw status | grep -q "Status: active"; then
    echo "Firewall (UFW): yes"
else
    echo "Firewall (UFW): no"
    FAIL=1
fi

if systemctl is-active --quiet ssh; then
    echo "SSH service: yes"
else
    echo "SSH service: no"
    FAIL=1
fi

if ss -tlpn | grep -q ":22 "; then
    echo "Port 22 (SSH): yes"
else
    echo "Port 22 (SSH): no"
    FAIL=1
fi

if id nuxtapp >/dev/null 2>&1; then
    echo "User nuxtapp: yes"
else
    echo "User nuxtapp: no"
    FAIL=1
fi

if systemctl is-active --quiet frontend.service; then
    echo "Frontend service (Nuxt): yes"
else
    echo "Frontend service (Nuxt): no"
    FAIL=1
fi

if systemctl is-active --quiet caddy; then
    echo "Web server (Caddy): yes"
else
    echo "Web server (Caddy): no"
    FAIL=1
fi

if curl -I http://127.0.0.1:3000 >/dev/null 2>&1; then
    echo "Nuxt port 3000 (HTTP): yes"
else
    echo "Nuxt port 3000 (HTTP): no"
    FAIL=1
fi

if curl -I http://127.0.0.1:80 >/dev/null 2>&1; then
    echo "Caddy port 80 (HTTP): yes"
else
    echo "Caddy port 80 (HTTP): no"
    FAIL=1
fi

if [ "$FAIL" -ne 0 ]; then
    exit 1
fi