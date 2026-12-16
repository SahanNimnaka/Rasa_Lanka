# syntax=docker/dockerfile:1
#
# Production image for the RasaLanka Laravel API. Build context: the api/
# folder. deploy/oracle/docker-compose.yml runs it as the API and, with
# `php artisan schedule:work`, as the scheduler.
#
#   docker build -t rasalanka-api api
#   docker run -p 8080:8080 --env-file api/.env rasalanka-api
#
# serversideup/php runs PHP-FPM behind NGINX on port 8080, and its
# AUTORUN feature caches config, routes and views on start.

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --prefer-dist \
    --no-scripts --no-autoloader --ignore-platform-reqs

FROM serversideup/php:8.4-fpm-nginx

# Migrations run on start of the API container only (docker-compose.yml sets
# AUTORUN_LARAVEL_MIGRATION=true there) through the pgsql_migrator connection.
ENV PHP_OPCACHE_ENABLE=1 \
    AUTORUN_ENABLED=true \
    AUTORUN_LARAVEL_MIGRATION=false \
    AUTORUN_LARAVEL_MIGRATION_DATABASE=pgsql_migrator \
    AUTORUN_LARAVEL_STORAGE_LINK=false \
    LOG_CHANNEL=stderr \
    PHP_UPLOAD_MAX_FILE_SIZE=20M \
    PHP_POST_MAX_SIZE=25M

WORKDIR /var/www/html
COPY --chown=www-data:www-data --from=vendor /app/vendor ./vendor
COPY --chown=www-data:www-data . .

RUN composer dump-autoload --no-dev --optimize --classmap-authoritative --no-interaction \
    && php artisan package:discover --ansi \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/app/private storage/app/public

EXPOSE 8080
