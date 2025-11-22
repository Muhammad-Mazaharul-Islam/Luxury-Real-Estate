<?php

namespace App\Services;

use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Collection;
use App\Models\User;
use App\Models\Property;
use App\Models\Notification;
use App\Models\NotificationTemplate;
use App\Services\MongoDBService;
use Carbon\Carbon;
use Pusher\Pusher;
use Twilio\Rest\Client as TwilioClient;

class NotificationService
{
    private $pusher;
    private $twilioClient;
    private $mongoService;
    
    public function __construct(MongoDBService $mongoService)
    {
        $this->mongoService = $mongoService;
        $this->initializePusher();
        $this->initializeTwilio();
    }

    /**
     * Send personalized notifications across multiple channels
     */
    public function sendPersonalizedNotification(int $userId, string $type, array $data, array $channels = ['email', 'push', 'sms']): array
    {
        $user = User::find($userId);
        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        $results = [];
        
        // Get user preferences
        $preferences = $this->getUserNotificationPreferences($userId);
        
        // Filter channels based on user preferences
        $allowedChannels = array_intersect($channels, $preferences['enabled_channels']);
        
        // Generate personalized content
        $personalizedContent = $this->generatePersonalizedContent($user, $type, $data);
        
        foreach ($allowedChannels as $channel) {
            try {
                switch ($channel) {
                    case 'email':
                        $results[$channel] = $this->sendEmailNotification($user, $personalizedContent);
                        break;
                    case 'push':
                        $results[$channel] = $this->sendPushNotification($user, $personalizedContent);
                        break;
                    case 'sms':
                        $results[$channel] = $this->sendSmsNotification($user, $personalizedContent);
                        break;
                    case 'in_app':
                        $results[$channel] = $this->sendInAppNotification($user, $personalizedContent);
                        break;
                    case 'slack':
                        $results[$channel] = $this->sendSlackNotification($user, $personalizedContent);
                        break;
                }
            } catch (\Exception $e) {
                $results[$channel] = ['success' => false, 'error' => $e->getMessage()];
                Log::error("Notification failed for channel {$channel}", [
                    'user_id' => $userId,
                    'type' => $type,
                    'error' => $e->getMessage()
                ]);
            }
        }
        
        // Store notification history
        $this->storeNotificationHistory($userId, $type, $personalizedContent, $results);
        
        // Update notification analytics
        $this->updateNotificationAnalytics($type, $results);
        
        return $results;
    }

    /**
     * Intelligent notification scheduling based on user behavior
     */
    public function scheduleIntelligentNotification(int $userId, string $type, array $data, Carbon $preferredTime = null): array
    {
        $user = User::find($userId);
        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        // Analyze user's optimal notification times
        $optimalTime = $preferredTime ?? $this->calculateOptimalNotificationTime($userId);
        
        // Check if immediate delivery is better
        $shouldSendImmediately = $this->shouldSendImmediately($type, $user);
        
        if ($shouldSendImmediately) {
            return $this->sendPersonalizedNotification($userId, $type, $data);
        }
        
        // Schedule for optimal time
        $scheduledNotification = [
            'user_id' => $userId,
            'type' => $type,
            'data' => $data,
            'scheduled_for' => $optimalTime,
            'status' => 'scheduled',
            'priority' => $this->calculateNotificationPriority($type, $data),
            'created_at' => now()
        ];
        
        // Store in MongoDB for processing
        $notificationId = $this->mongoService->insert('scheduled_notifications', $scheduledNotification);
        
        return [
            'success' => true,
            'notification_id' => $notificationId,
            'scheduled_for' => $optimalTime,
            'message' => 'Notification scheduled for optimal delivery time'
        ];
    }

    /**
     * Bulk notification system with batching and rate limiting
     */
    public function sendBulkNotifications(array $userIds, string $type, array $data, array $options = []): array
    {
        $batchSize = $options['batch_size'] ?? 100;
        $rateLimit = $options['rate_limit'] ?? 10; // Notifications per second
        $channels = $options['channels'] ?? ['email', 'push'];
        
        $results = [
            'total_users' => count($userIds),
            'processed' => 0,
            'successful' => 0,
            'failed' => 0,
            'batches' => []
        ];
        
        // Process in batches
        $batches = array_chunk($userIds, $batchSize);
        
        foreach ($batches as $batchIndex => $batch) {
            $batchResults = [
                'batch_index' => $batchIndex,
                'users' => count($batch),
                'successful' => 0,
                'failed' => 0,
                'started_at' => now(),
                'details' => []
            ];
            
            foreach ($batch as $userId) {
                try {
                    $notificationResult = $this->sendPersonalizedNotification($userId, $type, $data, $channels);
                    
                    if ($this->isNotificationSuccessful($notificationResult)) {
                        $batchResults['successful']++;
                        $results['successful']++;
                    } else {
                        $batchResults['failed']++;
                        $results['failed']++;
                    }
                    
                    $batchResults['details'][$userId] = $notificationResult;
                    $results['processed']++;
                    
                    // Rate limiting
                    usleep(1000000 / $rateLimit); // Microseconds delay
                    
                } catch (\Exception $e) {
                    $batchResults['failed']++;
                    $results['failed']++;
                    $batchResults['details'][$userId] = ['error' => $e->getMessage()];
                }
            }
            
            $batchResults['completed_at'] = now();
            $results['batches'][] = $batchResults;
            
            // Optional delay between batches
            if (isset($options['batch_delay'])) {
                sleep($options['batch_delay']);
            }
        }
        
        return $results;
    }

    /**
     * Real-time notification delivery with WebSocket support
     */
    public function sendRealTimeNotification(int $userId, string $type, array $data): array
    {
        $user = User::find($userId);
        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        $notification = [
            'id' => uniqid('notif_'),
            'type' => $type,
            'title' => $data['title'] ?? 'New Notification',
            'message' => $data['message'] ?? '',
            'data' => $data,
            'user_id' => $userId,
            'timestamp' => now()->toISOString(),
            'read' => false
        ];
        
        try {
            // Send via Pusher (WebSocket)
            $this->pusher->trigger(
                "user.{$userId}",
                'notification',
                $notification
            );
            
            // Store in database for persistence
            $this->storeInAppNotification($notification);
            
            // Send to mobile app if user has push tokens
            $this->sendMobilePushIfAvailable($user, $notification);
            
            return ['success' => true, 'notification_id' => $notification['id']];
            
        } catch (\Exception $e) {
            Log::error('Real-time notification failed', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);
            
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Smart notification templates with AI-powered content generation
     */
    public function generateSmartNotificationTemplate(string $type, array $context, string $tone = 'professional'): array
    {
        // Get base template
        $baseTemplate = NotificationTemplate::where('type', $type)->first();
        
        if (!$baseTemplate) {
            return $this->generateDefaultTemplate($type, $context);
        }
        
        // AI-enhanced content generation
        $enhancedContent = $this->enhanceContentWithAI($baseTemplate->content, $context, $tone);
        
        // Personalization based on user data
        if (isset($context['user'])) {
            $enhancedContent = $this->personalizeContent($enhancedContent, $context['user']);
        }
        
        return [
            'subject' => $enhancedContent['subject'],
            'message' => $enhancedContent['message'],
            'html_content' => $enhancedContent['html'],
            'push_title' => $enhancedContent['push_title'],
            'push_message' => $enhancedContent['push_message'],
            'sms_message' => $enhancedContent['sms'],
            'variables' => $enhancedContent['variables']
        ];
    }

    /**
     * Notification analytics and performance tracking
     */
    public function getNotificationAnalytics(array $filters = []): array
    {
        $analytics = [
            'overview' => $this->getNotificationOverview($filters),
            'channel_performance' => $this->getChannelPerformance($filters),
            'engagement_metrics' => $this->getEngagementMetrics($filters),
            'delivery_metrics' => $this->getDeliveryMetrics($filters),
            'user_preferences' => $this->getUserPreferencesAnalytics($filters),
            'optimal_times' => $this->getOptimalTimingAnalytics($filters)
        ];
        
        return $analytics;
    }

    /**
     * Advanced notification preferences management
     */
    public function manageNotificationPreferences(int $userId, array $preferences): array
    {
        $user = User::find($userId);
        if (!$user) {
            return ['success' => false, 'error' => 'User not found'];
        }

        $defaultPreferences = [
            'email' => [
                'property_updates' => true,
                'booking_confirmations' => true,
                'payment_notifications' => true,
                'marketing' => false,
                'newsletters' => true
            ],
            'push' => [
                'instant_messages' => true,
                'booking_reminders' => true,
                'price_alerts' => true,
                'new_properties' => false
            ],
            'sms' => [
                'urgent_only' => true,
                'booking_confirmations' => true,
                'security_alerts' => true
            ]
        ];
        
        // Merge with user preferences
        $updatedPreferences = array_merge_recursive($defaultPreferences, $preferences);
        
        // Validate preferences
        $validationResult = $this->validatePreferences($updatedPreferences);
        if (!$validationResult['valid']) {
            return ['success' => false, 'errors' => $validationResult['errors']];
        }
        
        // Store preferences
        $this->storeUserPreferences($userId, $updatedPreferences);
        
        // Update user profile
        $user->update(['notification_preferences' => json_encode($updatedPreferences)]);
        
        return [
            'success' => true,
            'preferences' => $updatedPreferences,
            'message' => 'Notification preferences updated successfully'
        ];
    }

    // Implementation methods...

    private function initializePusher(): void
    {
        $this->pusher = new Pusher(
            config('broadcasting.connections.pusher.key'),
            config('broadcasting.connections.pusher.secret'),
            config('broadcasting.connections.pusher.app_id'),
            [
                'cluster' => config('broadcasting.connections.pusher.options.cluster'),
                'useTLS' => true
            ]
        );
    }

    private function initializeTwilio(): void
    {
        $this->twilioClient = new TwilioClient(
            config('services.twilio.sid'),
            config('services.twilio.token')
        );
    }

    private function getUserNotificationPreferences(int $userId): array
    {
        $cacheKey = "notification_preferences_{$userId}";
        
        return Cache::remember($cacheKey, 3600, function() use ($userId) {
            $user = User::find($userId);
            $preferences = json_decode($user->notification_preferences ?? '{}', true);
            
            // Default enabled channels
            $defaultChannels = ['email', 'push', 'in_app'];
            
            return [
                'enabled_channels' => $preferences['enabled_channels'] ?? $defaultChannels,
                'quiet_hours' => $preferences['quiet_hours'] ?? ['start' => '22:00', 'end' => '08:00'],
                'frequency_limits' => $preferences['frequency_limits'] ?? ['daily' => 10, 'hourly' => 3],
                'preferences' => $preferences
            ];
        });
    }

    private function generatePersonalizedContent(User $user, string $type, array $data): array
    {
        // Get user's interaction history
        $userHistory = $this->getUserInteractionHistory($user->id);
        
        // Generate personalized content based on user behavior
        $template = $this->generateSmartNotificationTemplate($type, [
            'user' => $user,
            'data' => $data,
            'history' => $userHistory
        ]);
        
        // Replace variables with actual data
        $personalizedTemplate = $this->replaceTemplateVariables($template, [
            'user_name' => $user->name,
            'user_email' => $user->email,
            'data' => $data
        ]);
        
        return $personalizedTemplate;
    }

    private function sendEmailNotification(User $user, array $content): array
    {
        try {
            Mail::send('emails.notification', ['content' => $content], function($message) use ($user, $content) {
                $message->to($user->email, $user->name)
                        ->subject($content['subject']);
            });
            
            return ['success' => true, 'channel' => 'email'];
        } catch (\Exception $e) {
            return ['success' => false, 'channel' => 'email', 'error' => $e->getMessage()];
        }
    }

    private function sendPushNotification(User $user, array $content): array
    {
        try {
            // Get user's push tokens
            $pushTokens = $this->getUserPushTokens($user->id);
            
            if (empty($pushTokens)) {
                return ['success' => false, 'channel' => 'push', 'error' => 'No push tokens found'];
            }
            
            $payload = [
                'title' => $content['push_title'],
                'message' => $content['push_message'],
                'data' => $content['data'] ?? []
            ];
            
            // Send to FCM (Firebase Cloud Messaging)
            $results = [];
            foreach ($pushTokens as $token) {
                $results[] = $this->sendFcmNotification($token, $payload);
            }
            
            return ['success' => true, 'channel' => 'push', 'results' => $results];
        } catch (\Exception $e) {
            return ['success' => false, 'channel' => 'push', 'error' => $e->getMessage()];
        }
    }

    private function sendSmsNotification(User $user, array $content): array
    {
        try {
            if (!$user->phone_number) {
                return ['success' => false, 'channel' => 'sms', 'error' => 'No phone number'];
            }
            
            $message = $this->twilioClient->messages->create(
                $user->phone_number,
                [
                    'from' => config('services.twilio.phone_number'),
                    'body' => $content['sms_message']
                ]
            );
            
            return [
                'success' => true, 
                'channel' => 'sms', 
                'message_sid' => $message->sid
            ];
        } catch (\Exception $e) {
            return ['success' => false, 'channel' => 'sms', 'error' => $e->getMessage()];
        }
    }

    private function sendInAppNotification(User $user, array $content): array
    {
        try {
            $notification = [
                'user_id' => $user->id,
                'type' => $content['type'] ?? 'general',
                'title' => $content['push_title'],
                'message' => $content['push_message'],
                'data' => json_encode($content['data'] ?? []),
                'read_at' => null,
                'created_at' => now()
            ];
            
            DB::table('notifications')->insert($notification);
            
            return ['success' => true, 'channel' => 'in_app'];
        } catch (\Exception $e) {
            return ['success' => false, 'channel' => 'in_app', 'error' => $e->getMessage()];
        }
    }

    private function calculateOptimalNotificationTime(int $userId): Carbon
    {
        // Analyze user's past engagement patterns
        $engagementData = $this->mongoService->find('user_engagement', [
            'user_id' => $userId
        ], ['sort' => ['timestamp' => -1], 'limit' => 100]);
        
        if (empty($engagementData)) {
            // Default to 10 AM if no data
            return now()->setTime(10, 0);
        }
        
        // Calculate most active hours
        $hourlyActivity = [];
        foreach ($engagementData as $activity) {
            $hour = Carbon::parse($activity['timestamp'])->hour;
            $hourlyActivity[$hour] = ($hourlyActivity[$hour] ?? 0) + 1;
        }
        
        // Find peak activity hour
        arsort($hourlyActivity);
        $peakHour = array_key_first($hourlyActivity);
        
        // Schedule for next occurrence of peak hour
        $optimalTime = now();
        if (now()->hour >= $peakHour) {
            $optimalTime->addDay();
        }
        $optimalTime->setTime($peakHour, 0);
        
        return $optimalTime;
    }

    private function shouldSendImmediately(string $type, User $user): bool
    {
        $immediateTypes = [
            'security_alert',
            'payment_confirmation',
            'booking_confirmed',
            'urgent_update'
        ];
        
        return in_array($type, $immediateTypes);
    }

    private function calculateNotificationPriority(string $type, array $data): int
    {
        $priorities = [
            'security_alert' => 5,
            'payment_confirmation' => 4,
            'booking_confirmed' => 4,
            'price_alert' => 3,
            'new_property' => 2,
            'newsletter' => 1
        ];
        
        return $priorities[$type] ?? 2;
    }

    private function enhanceContentWithAI(string $baseContent, array $context, string $tone): array
    {
        // Simulate AI enhancement (in production, this would call an AI service)
        $enhanced = [
            'subject' => $this->enhanceSubject($baseContent, $context, $tone),
            'message' => $this->enhanceMessage($baseContent, $context, $tone),
            'html' => $this->generateHtmlContent($baseContent, $context),
            'push_title' => $this->generatePushTitle($baseContent, $context),
            'push_message' => $this->generatePushMessage($baseContent, $context),
            'sms' => $this->generateSmsContent($baseContent, $context),
            'variables' => $this->extractVariables($baseContent)
        ];
        
        return $enhanced;
    }

    private function personalizeContent(array $content, User $user): array
    {
        $replacements = [
            '{{user_name}}' => $user->name,
            '{{user_email}}' => $user->email,
            '{{user_type}}' => $user->user_type ?? 'valued customer'
        ];
        
        foreach ($content as $key => $value) {
            if (is_string($value)) {
                $content[$key] = str_replace(array_keys($replacements), array_values($replacements), $value);
            }
        }
        
        return $content;
    }

    private function getChannelPerformance(array $filters): array
    {
        $channels = ['email', 'push', 'sms', 'in_app'];
        $performance = [];
        
        foreach ($channels as $channel) {
            $stats = DB::table('notification_logs')
                ->where('channel', $channel)
                ->when(!empty($filters['date_from']), function($query) use ($filters) {
                    return $query->where('created_at', '>=', $filters['date_from']);
                })
                ->selectRaw('
                    COUNT(*) as total_sent,
                    SUM(CASE WHEN status = "delivered" THEN 1 ELSE 0 END) as delivered,
                    SUM(CASE WHEN status = "opened" THEN 1 ELSE 0 END) as opened,
                    SUM(CASE WHEN status = "clicked" THEN 1 ELSE 0 END) as clicked
                ')
                ->first();
            
            $performance[$channel] = [
                'total_sent' => $stats->total_sent ?? 0,
                'delivery_rate' => $stats->total_sent > 0 ? ($stats->delivered / $stats->total_sent) * 100 : 0,
                'open_rate' => $stats->delivered > 0 ? ($stats->opened / $stats->delivered) * 100 : 0,
                'click_rate' => $stats->opened > 0 ? ($stats->clicked / $stats->opened) * 100 : 0
            ];
        }
        
        return $performance;
    }

    private function getUserInteractionHistory(int $userId): array
    {
        return $this->mongoService->find('user_interactions', [
            'user_id' => $userId
        ], ['sort' => ['timestamp' => -1], 'limit' => 50]);
    }

    private function storeNotificationHistory(int $userId, string $type, array $content, array $results): void
    {
        $history = [
            'user_id' => $userId,
            'type' => $type,
            'content' => $content,
            'results' => $results,
            'timestamp' => now()
        ];
        
        $this->mongoService->insert('notification_history', $history);
    }

    // Additional helper methods would be implemented here...
}