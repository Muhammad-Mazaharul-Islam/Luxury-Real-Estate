<?php

namespace App\Services;

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\SecurityLog;
use Carbon\Carbon;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AdvancedSecurityService
{
    private $encryptionKey;
    private $jwtSecret;
    private $maxLoginAttempts = 5;
    private $lockoutDuration = 900; // 15 minutes

    public function __construct()
    {
        $this->encryptionKey = config('app.key');
        $this->jwtSecret = config('jwt.secret');
    }

    /**
     * Comprehensive threat detection system
     */
    public function detectThreats(Request $request): array
    {
        $threats = [];
        
        // SQL Injection detection
        $threats['sql_injection'] = $this->detectSqlInjection($request);
        
        // XSS attack detection
        $threats['xss_attacks'] = $this->detectXssAttacks($request);
        
        // CSRF attack detection
        $threats['csrf_attacks'] = $this->detectCsrfAttacks($request);
        
        // Brute force detection
        $threats['brute_force'] = $this->detectBruteForceAttacks($request);
        
        // Rate limiting violations
        $threats['rate_limiting'] = $this->checkRateLimiting($request);
        
        // Suspicious activity patterns
        $threats['suspicious_patterns'] = $this->detectSuspiciousPatterns($request);
        
        // DDoS detection
        $threats['ddos_detection'] = $this->detectDdosAttacks($request);
        
        return $threats;
    }

    /**
     * Advanced authentication with multi-factor authentication
     */
    public function advancedAuthentication(array $credentials, string $ipAddress, string $userAgent): array
    {
        $result = [
            'success' => false,
            'user' => null,
            'token' => null,
            'mfa_required' => false,
            'security_flags' => []
        ];
        
        // Check account lockout
        if ($this->isAccountLocked($credentials['email'])) {
            $this->logSecurityEvent('account_locked_access_attempt', $credentials['email'], $ipAddress);
            return array_merge($result, ['error' => 'Account is locked due to multiple failed attempts']);
        }
        
        // Validate credentials
        $user = User::where('email', $credentials['email'])->first();
        
        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            $this->recordFailedLoginAttempt($credentials['email'], $ipAddress);
            $this->logSecurityEvent('failed_login', $credentials['email'], $ipAddress);
            return array_merge($result, ['error' => 'Invalid credentials']);
        }
        
        // Check for suspicious login patterns
        $suspiciousActivity = $this->analyzeSuspiciousLogin($user, $ipAddress, $userAgent);
        if ($suspiciousActivity['is_suspicious']) {
            $result['security_flags'] = $suspiciousActivity['flags'];
            $result['mfa_required'] = true;
        }
        
        // Multi-factor authentication check
        if ($user->mfa_enabled || $result['mfa_required']) {
            $result['mfa_required'] = true;
            $result['mfa_token'] = $this->generateMfaToken($user->id);
            return $result;
        }
        
        // Generate secure JWT token
        $token = $this->generateSecureJwtToken($user, $ipAddress, $userAgent);
        
        // Clear failed attempts on successful login
        $this->clearFailedLoginAttempts($user->email);
        
        // Log successful login
        $this->logSecurityEvent('successful_login', $user->email, $ipAddress);
        
        $result['success'] = true;
        $result['user'] = $user;
        $result['token'] = $token;
        
        return $result;
    }

    /**
     * Data encryption and decryption with advanced algorithms
     */
    public function encryptSensitiveData($data, string $algorithm = 'AES-256-GCM'): array
    {
        $key = $this->deriveEncryptionKey($this->encryptionKey);
        $iv = random_bytes(16);
        $tag = '';
        
        $encrypted = openssl_encrypt(
            json_encode($data),
            $algorithm,
            $key,
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );
        
        if ($encrypted === false) {
            throw new \Exception('Encryption failed');
        }
        
        return [
            'data' => base64_encode($encrypted),
            'iv' => base64_encode($iv),
            'tag' => base64_encode($tag),
            'algorithm' => $algorithm,
            'timestamp' => time()
        ];
    }

    /**
     * Decrypt sensitive data
     */
    public function decryptSensitiveData(array $encryptedData): mixed
    {
        $key = $this->deriveEncryptionKey($this->encryptionKey);
        $iv = base64_decode($encryptedData['iv']);
        $tag = base64_decode($encryptedData['tag']);
        $data = base64_decode($encryptedData['data']);
        $algorithm = $encryptedData['algorithm'];
        
        $decrypted = openssl_decrypt(
            $data,
            $algorithm,
            $key,
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );
        
        if ($decrypted === false) {
            throw new \Exception('Decryption failed');
        }
        
        return json_decode($decrypted, true);
    }

    /**
     * Advanced input validation and sanitization
     */
    public function sanitizeAndValidateInput(array $input, array $rules): array
    {
        $sanitized = [];
        $errors = [];
        
        foreach ($input as $field => $value) {
            if (isset($rules[$field])) {
                $fieldRules = $rules[$field];
                
                // Sanitization
                $sanitizedValue = $this->sanitizeInput($value, $fieldRules['type'] ?? 'string');
                
                // Validation
                $validation = $this->validateInput($sanitizedValue, $fieldRules);
                
                if ($validation['valid']) {
                    $sanitized[$field] = $sanitizedValue;
                } else {
                    $errors[$field] = $validation['errors'];
                }
            }
        }
        
        return [
            'sanitized' => $sanitized,
            'errors' => $errors,
            'valid' => empty($errors)
        ];
    }

    /**
     * Security monitoring and alerting system
     */
    public function monitorSecurityEvents(): array
    {
        $events = [];
        
        // Recent security events
        $events['recent_threats'] = $this->getRecentThreats();
        
        // Failed login attempts analysis
        $events['login_failures'] = $this->analyzeLoginFailures();
        
        // Unusual access patterns
        $events['unusual_access'] = $this->detectUnusualAccessPatterns();
        
        // Privilege escalation attempts
        $events['privilege_escalation'] = $this->detectPrivilegeEscalation();
        
        // Data access anomalies
        $events['data_anomalies'] = $this->detectDataAccessAnomalies();
        
        return $events;
    }

    /**
     * Secure session management
     */
    public function manageSecureSessions(User $user, Request $request): array
    {
        $sessionData = [
            'user_id' => $user->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'last_activity' => now(),
            'security_token' => $this->generateSecurityToken(),
            'session_fingerprint' => $this->generateSessionFingerprint($request)
        ];
        
        // Store secure session data
        $sessionId = $this->storeSecureSession($sessionData);
        
        // Set secure session cookie
        $this->setSecureSessionCookie($sessionId);
        
        // Monitor session activity
        $this->monitorSessionActivity($sessionId, $user->id);
        
        return [
            'session_id' => $sessionId,
            'security_token' => $sessionData['security_token'],
            'expires_at' => now()->addMinutes(120)
        ];
    }

    /**
     * API security with rate limiting and token validation
     */
    public function secureApiAccess(Request $request): array
    {
        $security = [
            'valid' => false,
            'user' => null,
            'rate_limit_status' => null,
            'security_warnings' => []
        ];
        
        // Validate JWT token
        $token = $request->bearerToken();
        if (!$token) {
            return array_merge($security, ['error' => 'Missing authentication token']);
        }
        
        $tokenValidation = $this->validateJwtToken($token);
        if (!$tokenValidation['valid']) {
            return array_merge($security, ['error' => $tokenValidation['error']]);
        }
        
        // Check rate limiting
        $rateLimitCheck = $this->checkApiRateLimit($request, $tokenValidation['user_id']);
        $security['rate_limit_status'] = $rateLimitCheck;
        
        if (!$rateLimitCheck['allowed']) {
            return array_merge($security, ['error' => 'Rate limit exceeded']);
        }
        
        // Additional security checks
        $securityChecks = $this->performAdditionalSecurityChecks($request, $tokenValidation['user_id']);
        $security['security_warnings'] = $securityChecks['warnings'];
        
        $security['valid'] = true;
        $security['user'] = User::find($tokenValidation['user_id']);
        
        return $security;
    }

    // Implementation methods...

    private function detectSqlInjection(Request $request): array
    {
        $sqlPatterns = [
            '/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/i',
            '/(\b(OR|AND)\b.*=.*)/i',
            '/(\'|\";|--|\/\*|\*\/)/i',
            '/(\b(SCRIPT|JAVASCRIPT|VBSCRIPT)\b)/i'
        ];
        
        $detections = [];
        $allInput = array_merge($request->all(), $request->headers->all());
        
        foreach ($allInput as $key => $value) {
            if (is_string($value)) {
                foreach ($sqlPatterns as $pattern) {
                    if (preg_match($pattern, $value)) {
                        $detections[] = [
                            'type' => 'sql_injection',
                            'field' => $key,
                            'pattern' => $pattern,
                            'value' => substr($value, 0, 100),
                            'severity' => 'high'
                        ];
                    }
                }
            }
        }
        
        return $detections;
    }

    private function detectXssAttacks(Request $request): array
    {
        $xssPatterns = [
            '/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi',
            '/javascript:/i',
            '/on\w+\s*=/i',
            '/<iframe/i',
            '/<object/i',
            '/<embed/i'
        ];
        
        $detections = [];
        $allInput = $request->all();
        
        foreach ($allInput as $key => $value) {
            if (is_string($value)) {
                foreach ($xssPatterns as $pattern) {
                    if (preg_match($pattern, $value)) {
                        $detections[] = [
                            'type' => 'xss_attack',
                            'field' => $key,
                            'pattern' => $pattern,
                            'value' => substr($value, 0, 100),
                            'severity' => 'high'
                        ];
                    }
                }
            }
        }
        
        return $detections;
    }

    private function detectCsrfAttacks(Request $request): array
    {
        $detections = [];
        
        // Check for missing or invalid CSRF token
        if (in_array($request->method(), ['POST', 'PUT', 'DELETE', 'PATCH'])) {
            $token = $request->header('X-CSRF-TOKEN') ?? $request->input('_token');
            
            if (!$token) {
                $detections[] = [
                    'type' => 'csrf_missing_token',
                    'severity' => 'medium',
                    'description' => 'Missing CSRF token for state-changing request'
                ];
            } elseif (!$this->validateCsrfToken($token)) {
                $detections[] = [
                    'type' => 'csrf_invalid_token',
                    'severity' => 'high',
                    'description' => 'Invalid CSRF token'
                ];
            }
        }
        
        return $detections;
    }

    private function detectBruteForceAttacks(Request $request): array
    {
        $detections = [];
        $ipAddress = $request->ip();
        $userAgent = $request->userAgent();
        
        // Check for rapid successive requests
        $recentRequests = Cache::get("requests_{$ipAddress}", []);
        $now = time();
        
        // Remove old requests (older than 5 minutes)
        $recentRequests = array_filter($recentRequests, function($timestamp) use ($now) {
            return ($now - $timestamp) < 300;
        });
        
        if (count($recentRequests) > 50) { // More than 50 requests in 5 minutes
            $detections[] = [
                'type' => 'brute_force_attempt',
                'ip_address' => $ipAddress,
                'request_count' => count($recentRequests),
                'severity' => 'high',
                'description' => 'Excessive requests from single IP address'
            ];
        }
        
        // Update request count
        $recentRequests[] = $now;
        Cache::put("requests_{$ipAddress}", $recentRequests, 300);
        
        return $detections;
    }

    private function checkRateLimiting(Request $request): array
    {
        $limits = [
            'api_calls' => ['limit' => 100, 'window' => 3600], // 100 per hour
            'login_attempts' => ['limit' => 5, 'window' => 900], // 5 per 15 minutes
            'password_resets' => ['limit' => 3, 'window' => 1800] // 3 per 30 minutes
        ];
        
        $violations = [];
        $ipAddress = $request->ip();
        
        foreach ($limits as $type => $config) {
            $key = "rate_limit_{$type}_{$ipAddress}";
            $attempts = Cache::get($key, 0);
            
            if ($attempts >= $config['limit']) {
                $violations[] = [
                    'type' => 'rate_limit_exceeded',
                    'category' => $type,
                    'limit' => $config['limit'],
                    'window' => $config['window'],
                    'current_attempts' => $attempts,
                    'severity' => 'medium'
                ];
            }
        }
        
        return $violations;
    }

    private function detectSuspiciousPatterns(Request $request): array
    {
        $patterns = [];
        $ipAddress = $request->ip();
        $userAgent = $request->userAgent();
        
        // Check for suspicious user agents
        $suspiciousAgents = [
            'sqlmap', 'nmap', 'nikto', 'burp', 'w3af', 'acunetix'
        ];
        
        foreach ($suspiciousAgents as $agent) {
            if (stripos($userAgent, $agent) !== false) {
                $patterns[] = [
                    'type' => 'suspicious_user_agent',
                    'agent' => $agent,
                    'full_agent' => $userAgent,
                    'severity' => 'high'
                ];
            }
        }
        
        // Check for suspicious request patterns
        $requestPath = $request->path();
        $suspiciousPaths = [
            'admin', 'config', '.env', 'backup', 'test', 'debug'
        ];
        
        foreach ($suspiciousPaths as $path) {
            if (stripos($requestPath, $path) !== false) {
                $patterns[] = [
                    'type' => 'suspicious_path_access',
                    'path' => $path,
                    'full_path' => $requestPath,
                    'severity' => 'medium'
                ];
            }
        }
        
        return $patterns;
    }

    private function isAccountLocked(string $email): bool
    {
        $cacheKey = "login_attempts_{$email}";
        $attempts = Cache::get($cacheKey, 0);
        
        return $attempts >= $this->maxLoginAttempts;
    }

    private function recordFailedLoginAttempt(string $email, string $ipAddress): void
    {
        $cacheKey = "login_attempts_{$email}";
        $attempts = Cache::get($cacheKey, 0) + 1;
        
        Cache::put($cacheKey, $attempts, $this->lockoutDuration);
        
        // Log the failed attempt
        $this->logSecurityEvent('failed_login_attempt', $email, $ipAddress, [
            'attempts' => $attempts,
            'max_attempts' => $this->maxLoginAttempts
        ]);
    }

    private function clearFailedLoginAttempts(string $email): void
    {
        $cacheKey = "login_attempts_{$email}";
        Cache::forget($cacheKey);
    }

    private function analyzeSuspiciousLogin(User $user, string $ipAddress, string $userAgent): array
    {
        $flags = [];
        $isSuspicious = false;
        
        // Check for new IP address
        $lastKnownIp = Cache::get("last_ip_{$user->id}");
        if ($lastKnownIp && $lastKnownIp !== $ipAddress) {
            $flags[] = 'new_ip_address';
            $isSuspicious = true;
        }
        
        // Check for new user agent
        $lastKnownAgent = Cache::get("last_agent_{$user->id}");
        if ($lastKnownAgent && $lastKnownAgent !== $userAgent) {
            $flags[] = 'new_user_agent';
            $isSuspicious = true;
        }
        
        // Check login time patterns
        $lastLoginTime = $user->last_login_at;
        if ($lastLoginTime) {
            $hoursSinceLastLogin = now()->diffInHours($lastLoginTime);
            $currentHour = now()->hour;
            
            // Unusual time access (based on user's typical patterns)
            $typicalHours = $this->getUserTypicalLoginHours($user->id);
            if (!in_array($currentHour, $typicalHours)) {
                $flags[] = 'unusual_time_access';
            }
        }
        
        // Store current login info
        Cache::put("last_ip_{$user->id}", $ipAddress, 86400);
        Cache::put("last_agent_{$user->id}", $userAgent, 86400);
        
        return [
            'is_suspicious' => $isSuspicious,
            'flags' => $flags
        ];
    }

    private function generateSecureJwtToken(User $user, string $ipAddress, string $userAgent): string
    {
        $payload = [
            'user_id' => $user->id,
            'email' => $user->email,
            'ip_address' => $ipAddress,
            'user_agent_hash' => hash('sha256', $userAgent),
            'issued_at' => time(),
            'expires_at' => time() + 3600, // 1 hour
            'token_id' => uniqid(),
            'security_level' => $this->calculateSecurityLevel($user)
        ];
        
        return JWT::encode($payload, $this->jwtSecret, 'HS256');
    }

    private function validateJwtToken(string $token): array
    {
        try {
            $decoded = JWT::decode($token, new Key($this->jwtSecret, 'HS256'));
            
            // Check expiration
            if ($decoded->expires_at < time()) {
                return ['valid' => false, 'error' => 'Token expired'];
            }
            
            // Additional security checks
            $user = User::find($decoded->user_id);
            if (!$user) {
                return ['valid' => false, 'error' => 'User not found'];
            }
            
            return [
                'valid' => true,
                'user_id' => $decoded->user_id,
                'payload' => $decoded
            ];
        } catch (\Exception $e) {
            return ['valid' => false, 'error' => 'Invalid token'];
        }
    }

    private function logSecurityEvent(string $event, string $identifier, string $ipAddress, array $metadata = []): void
    {
        Log::warning("Security Event: {$event}", [
            'event_type' => $event,
            'identifier' => $identifier,
            'ip_address' => $ipAddress,
            'user_agent' => request()->userAgent(),
            'timestamp' => now(),
            'metadata' => $metadata
        ]);
        
        // Store in database for analysis
        DB::table('security_logs')->insert([
            'event_type' => $event,
            'identifier' => $identifier,
            'ip_address' => $ipAddress,
            'user_agent' => request()->userAgent(),
            'metadata' => json_encode($metadata),
            'created_at' => now()
        ]);
    }

    private function deriveEncryptionKey(string $masterKey): string
    {
        return hash('sha256', $masterKey . config('app.name'));
    }

    private function sanitizeInput($value, string $type): mixed
    {
        switch ($type) {
            case 'email':
                return filter_var($value, FILTER_SANITIZE_EMAIL);
            case 'string':
                return htmlspecialchars(strip_tags($value), ENT_QUOTES, 'UTF-8');
            case 'integer':
                return (int) $value;
            case 'float':
                return (float) $value;
            case 'url':
                return filter_var($value, FILTER_SANITIZE_URL);
            default:
                return $value;
        }
    }

    private function validateInput($value, array $rules): array
    {
        $errors = [];
        
        if (isset($rules['required']) && $rules['required'] && empty($value)) {
            $errors[] = 'Field is required';
        }
        
        if (isset($rules['min_length']) && strlen($value) < $rules['min_length']) {
            $errors[] = "Minimum length is {$rules['min_length']} characters";
        }
        
        if (isset($rules['max_length']) && strlen($value) > $rules['max_length']) {
            $errors[] = "Maximum length is {$rules['max_length']} characters";
        }
        
        if (isset($rules['pattern']) && !preg_match($rules['pattern'], $value)) {
            $errors[] = 'Invalid format';
        }
        
        return [
            'valid' => empty($errors),
            'errors' => $errors
        ];
    }

    private function getUserTypicalLoginHours(int $userId): array
    {
        // Analyze user's login patterns to determine typical hours
        $loginHours = Cache::remember("typical_hours_{$userId}", 86400, function() use ($userId) {
            $logins = DB::table('security_logs')
                ->where('event_type', 'successful_login')
                ->where('identifier', 'LIKE', '%' . User::find($userId)->email . '%')
                ->where('created_at', '>=', now()->subDays(30))
                ->get();
            
            $hours = [];
            foreach ($logins as $login) {
                $hours[] = Carbon::parse($login->created_at)->hour;
            }
            
            // Return most common hours
            return array_slice(array_keys(array_count_values($hours)), 0, 8);
        });
        
        return $loginHours ?: range(8, 18); // Default business hours
    }

    private function calculateSecurityLevel(User $user): int
    {
        $level = 1; // Basic
        
        if ($user->mfa_enabled) $level++;
        if ($user->email_verified_at) $level++;
        if ($user->hasRole('premium')) $level++;
        if ($user->created_at < now()->subDays(30)) $level++; // Established user
        
        return min($level, 5); // Max level 5
    }

    // Additional security methods would be implemented here...
}