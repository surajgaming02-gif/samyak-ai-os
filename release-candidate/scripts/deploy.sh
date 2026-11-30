#!/bin/sh
set -eu
: "${RELEASE_APPROVED:?Set only after CI and external service gates pass}"
[ "$RELEASE_APPROVED" = yes ]
docker compose config --quiet
docker compose build
docker compose up -d --wait db
mkdir -p backups
chmod 700 backups
umask 077
docker compose exec -T db pg_dump -U samyak -Fc samyak > "backups/predeploy-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose up -d --wait web
