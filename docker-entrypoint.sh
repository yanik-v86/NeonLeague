#!/bin/sh
set -e

echo "> Applying database migrations"
./node_modules/.bin/prisma migrate deploy

echo "> Initializing settings and demo data (idempotent)"
if node prisma/seed.mjs; then
  echo "> Seed step finished"
else
  echo "! Seed step failed — continuing with existing data"
fi

echo "> Starting Neon League on port ${PORT:-3000}"
exec "$@"
