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

if id gamebackend >/dev/null 2>&1; then
    echo "User gamebackend: yes"
else
    echo "User gamebackend: no"
    FAIL=1
fi

if systemctl is-active --quiet backend.service; then
    echo "Backend service (Spring Boot): yes"
else
    echo "Backend service (Spring Boot): no"
    FAIL=1
fi

if systemctl is-active --quiet postgresql; then
    echo "PostgreSQL service: yes"
else
    echo "PostgreSQL service: no"
    FAIL=1
fi

if pg_isready >/dev/null 2>&1; then
    echo "PostgreSQL connection: yes"
else
    echo "PostgreSQL connection: no"
    FAIL=1
fi

if curl -I http://127.0.0.1:8080 >/dev/null 2>&1; then
    echo "Spring Boot port 8080 (HTTP): yes"
else
    echo "Spring Boot port 8080 (HTTP): no"
    FAIL=1
fi

if [ "$FAIL" -ne 0 ]; then
    exit 1
fi