#!/usr/bin/env bash
# Points both web apps' Vercel API proxy at the API host.
#   bash deploy/set-api-host.sh 140-238-1-2.sslip.io
# Then commit and push; Vercel redeploys both apps.
set -euo pipefail
host="${1:?usage: set-api-host.sh <api-host, no https://>}"
host="${host#https://}"; host="${host%/}"
root="$(cd "$(dirname "$0")/.." && pwd)"
for app in customer admin; do
    file="$root/apps/$app/vercel.json"
    sed -i.bak -E "s#https://[^/\"]+/(api|sanctum)/:path\*#https://$host/\1/:path*#g" "$file"
    rm -f "$file.bak"
    grep -o "https://$host/[a-z]*/:path\*" "$file"
done
