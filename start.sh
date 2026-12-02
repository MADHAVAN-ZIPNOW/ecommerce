#!/bin/sh
# Applies the schema, adds what is missing (default settings and the first admin from ADMIN_EMAIL / ADMIN_PASSWORD), then starts the store.
set -e
npx prisma db push --skip-generate
npx tsx prisma/bootstrap.ts
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
