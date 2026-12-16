<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Ingredient recognition service
    |--------------------------------------------------------------------------
    |
    | The trained detector (YOLO11n, six classes) runs in a separate Python
    | service under services/recognition. Laravel only forwards the uploaded
    | photo to it and maps the returned labels onto catalogue ingredients.
    | Recognition is off unless RECOGNITION_ENABLED=true, so the app never
    | shows suggestions when no model is running.
    |
    */

    'enabled' => (bool) env('RECOGNITION_ENABLED', false),

    // RECOGNITION_SERVICE_HOSTPORT (host:port, as Render gives for a private
    // service) is used when RECOGNITION_SERVICE_URL is not set.
    'service_url' => rtrim((string) env(
        'RECOGNITION_SERVICE_URL',
        env('RECOGNITION_SERVICE_HOSTPORT') ? 'http://'.env('RECOGNITION_SERVICE_HOSTPORT') : 'http://127.0.0.1:8077',
    ), '/'),

    'api_key' => env('RECOGNITION_API_KEY'),

    'timeout' => (int) env('RECOGNITION_TIMEOUT', 20),

    'max_upload_kb' => (int) env('RECOGNITION_MAX_UPLOAD_KB', 8192),

    /*
    | Model label => catalogue ingredient names to try, in order. Matching is
    | done on ingredients.normalized_name (lowercase, squished).
    */
    'label_map' => [
        'brinjal' => ['Brinjal', 'Eggplant'],
        'chicken' => ['Chicken'],
        'jackfruit' => ['Jackfruit', 'Young jackfruit'],
        'parippu' => ['Dhal', 'Parippu', 'Red lentils', 'Masoor dhal'],
        'potato' => ['Potato', 'Potatoes'],
        'pumpkin' => ['Pumpkin'],
    ],

    /* Human-readable label shown when no catalogue ingredient matches. */
    'display_names' => [
        'brinjal' => 'Brinjal',
        'chicken' => 'Chicken',
        'jackfruit' => 'Jackfruit',
        'parippu' => 'Parippu (dhal)',
        'potato' => 'Potato',
        'pumpkin' => 'Pumpkin',
    ],
];
