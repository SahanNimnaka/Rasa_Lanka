# RasaLanka API — production image for a SnapDeploy Free container (Option B).
# Build context: the api/ directory (SnapDeploy root directory = api).
#
# Apache + mod_php serves public/index.php on the platform's $PORT. Nothing in
# the image is persistent: uploads go to object storage (MEDIA_DISK /
# PRIVATE_MEDIA_DISK), sessions and cache to PostgreSQL, logs to stderr.
# SnapDeploy builds this Dockerfile for ARM64.

FROM php:8.5-apache

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    PORT=8080 \
    COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_NO_INTERACTION=1

# PostgreSQL driver (the only extension not in the base image), unzip for Composer.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev unzip \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

COPY docker/php-production.ini /usr/local/etc/php/conf.d/zz-rasalanka.ini
COPY docker/apache-site.conf /etc/apache2/sites-available/000-default.conf
COPY docker/apache-rasalanka.conf /etc/apache2/conf-available/rasalanka.conf
RUN cp /usr/local/etc/php/php.ini-production /usr/local/etc/php/php.ini \
    && sed -i 's/^Listen 80$/Listen ${PORT}/' /etc/apache2/ports.conf \
    && a2enconf rasalanka

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Dependencies first, so code-only changes reuse this layer.
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-progress

COPY . .
RUN composer dump-autoload --optimize --no-dev \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views \
        storage/logs storage/app/public storage/app/private bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod +x docker/entrypoint.sh

EXPOSE 8080

ENTRYPOINT ["docker/entrypoint.sh"]
