#!/bin/sh
# Starts the whole shop with one command:   ./platform/start.sh
# --dev also opens every service and database on this computer.
set -e
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  # The secret that signs login tokens. Made once, kept on this computer, never in git.
  echo "JWT_SECRET=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')" > .env
fi

files="-f docker-compose.yml"
if [ "$1" = "--dev" ]; then files="$files -f docker-compose.dev.yml"; fi

docker compose $files up -d --build --wait
docker compose $files exec -T catalog python -m app.seed
docker compose $files exec -T accounts node src/seed.js

echo
echo "The shop is ready: http://localhost:8000"
echo "Stop it with:      docker compose -f platform/docker-compose.yml stop"
