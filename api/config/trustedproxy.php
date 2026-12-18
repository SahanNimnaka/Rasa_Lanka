<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted proxies
    |--------------------------------------------------------------------------
    |
    | Read by Laravel's TrustProxies middleware. Hosts such as SnapDeploy
    | terminate HTTPS at their load balancer and forward plain HTTP, so Laravel
    | must trust the X-Forwarded-* headers to know the request was HTTPS (secure
    | cookies, https:// links) and to see the visitor's IP (rate limits).
    |
    | null  - trust nothing (local development; Laravel Cloud is detected
    |         automatically).
    | "*"   - trust the server that connected directly (SnapDeploy's proxy).
    | "0.0.0.0/0,::/0" - trust every proxy in the chain. Use this when a
    |         Vercel rewrite sits in front of SnapDeploy: Vercel sets
    |         X-Forwarded-For to the visitor's IP, so rate limits apply per
    |         visitor instead of per Vercel edge server.
    | Or any comma-separated list of IP addresses / CIDR ranges.
    |
    */

    'proxies' => env('TRUSTED_PROXIES'),

];
