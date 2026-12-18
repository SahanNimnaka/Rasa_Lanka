#!/bin/sh
# Container start-up for SnapDeploy. Environment variables are only available
# at run time, so Laravel's caches are built here rather than in the image.
set -eu
cd /var/www/html

if [ -z "${APP_KEY:-}" ]; then
    echo "APP_KEY is not set. Generate one locally with 'php artisan key:generate --show' and add it in SnapDeploy." >&2
    exit 1
fi

# Config, routes, events and views.
php artisan optimize --no-interaction

# SnapDeploy supplies the listening port at run time. The image listens on 8080
# by default (see Dockerfile); write the real value into Apache's configuration
# so startup does not depend on variable expansion inside Apache.
PORT="${PORT:-8080}"
sed -i -E "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i -E "s/<VirtualHost \*:[^>]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Start-up never runs migrations. This container connects as the restricted
# runtime role (rasalanka_app), which must not change the database. Migrations
# are run by hand, as postgres through pgsql_migrator, after a pg_dump backup:
# docs/SNAPDEPLOY_DEPLOYMENT_GUIDE.md, section 6.5.

chown -R www-data:www-data storage bootstrap/cache

# SnapDeploy's free tier has no cron jobs or workers, so the scheduler (hourly
# customer-photo clean-up and file-deletion retries) runs inside this
# container, only while it is awake. It runs as www-data, like Apache's PHP
# workers, so nothing it creates is owned by root. setpriv (util-linux, part
# of every Debian image) keeps the environment Laravel reads its settings from.
if [ "${RUN_SCHEDULER:-true}" = "true" ]; then
    setpriv --reuid=www-data --regid=www-data --init-groups \
        php artisan schedule:work --no-interaction &
fi

exec apache2-foreground
