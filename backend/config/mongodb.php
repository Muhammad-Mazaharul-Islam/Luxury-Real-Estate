<?php

return [
    /*
    |--------------------------------------------------------------------------
    | MongoDB Configuration
    |--------------------------------------------------------------------------
    |
    | This file contains configuration for MongoDB connections used for
    | analytics, logs, and flexible data storage in the luxury real estate platform.
    |
    */

    'default' => env('MONGO_CONNECTION', 'mongodb'),

    'connections' => [
        'mongodb' => [
            'driver' => 'mongodb',
            'host' => env('MONGO_HOST', '127.0.0.1'),
            'port' => env('MONGO_PORT', 27017),
            'database' => env('MONGO_DATABASE', 'luxury_real_estate_mongo'),
            'username' => env('MONGO_USERNAME'),
            'password' => env('MONGO_PASSWORD'),
            'options' => [
                'database' => env('MONGO_AUTHENTICATION_DATABASE', 'admin'),
                'retryWrites' => true,
                'w' => 'majority',
            ],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Collection Names
    |--------------------------------------------------------------------------
    |
    | Define collection names for different data types
    |
    */
    
    'collections' => [
        'analytics' => [
            'property_views' => 'property_views',
            'user_sessions' => 'user_sessions',
            'search_queries' => 'search_queries',
            'booking_analytics' => 'booking_analytics',
            'payment_analytics' => 'payment_analytics',
        ],
        
        'logs' => [
            'application_logs' => 'application_logs',
            'payment_logs' => 'payment_logs',
            'user_activity_logs' => 'user_activity_logs',
            'api_logs' => 'api_logs',
        ],
        
        'flexible_data' => [
            'property_metadata' => 'property_metadata',
            'user_preferences' => 'user_preferences',
            'dynamic_forms' => 'dynamic_forms',
            'search_filters' => 'search_filters',
        ],
        
        'cache' => [
            'search_results' => 'search_results_cache',
            'recommendations' => 'recommendations_cache',
            'property_stats' => 'property_stats_cache',
        ]
    ],

    /*
    |--------------------------------------------------------------------------
    | MongoDB Service Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for MongoDB operations and indexing
    |
    */
    
    'options' => [
        'auto_index' => env('MONGO_AUTO_INDEX', true),
        'ttl_indexes' => [
            'property_views' => 7776000, // 90 days
            'user_sessions' => 2592000, // 30 days
            'search_queries' => 2592000, // 30 days
            'application_logs' => 604800, // 7 days
            'search_results_cache' => 3600, // 1 hour
            'recommendations_cache' => 1800, // 30 minutes
        ],
    ],
];