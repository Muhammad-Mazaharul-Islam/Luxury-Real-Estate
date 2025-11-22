<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Payment;
use App\Models\Booking;
use App\Models\User;
use Carbon\Carbon;

class PaymentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('💳 Creating payment transactions...');

        $bookings = Booking::where('status', '!=', 'cancelled')->get();
        $users = User::where('role', 'customer')->get();

        if ($bookings->isEmpty()) {
            $this->command->warn('⚠️ No bookings found. Please run BookingSeeder first.');
            return;
        }

        $paymentMethods = ['card', 'mobile', 'bank'];
        $currencies = ['USD', 'BDT'];

        $paymentsCreated = 0;

        // Create payments for existing bookings
        foreach ($bookings as $booking) {
            // 80% of bookings have payments
            if (rand(1, 10) <= 8) {
                $this->createPaymentForBooking($booking, $paymentMethods, $currencies, []);
                $paymentsCreated++;
            }
        }

        // Create some additional standalone payments
        for ($i = 0; $i < 5; $i++) {
            $user = $users->random();
            $this->createStandalonePayment($user, $paymentMethods, $currencies, []);
            $paymentsCreated++;
        }

        $this->command->info("✅ Created {$paymentsCreated} payment transactions");

        // Display payment summary
        $this->displayPaymentSummary();
    }

    private function createPaymentForBooking($booking, $paymentMethods, $currencies, $paymentTypes)
    {
        $paymentMethod = $paymentMethods[array_rand($paymentMethods)];
        $provider = $this->getProviderForMethod($paymentMethod);
        $currency = $this->getCurrencyForProvider($provider);
        $amount = $this->convertAmount($booking->total_amount, 'USD', $currency);

        $status = $this->getPaymentStatus($booking->status);
        $transactionDate = $this->getTransactionDate($booking);

        $paymentData = [
            'booking_id' => $booking->id,
            'user_id' => $booking->user_id,
            'amount' => $amount,
            'currency' => $currency,
            'payment_method' => $paymentMethod,
            'payment_provider' => $provider,
            'status' => $status,
            'transaction_id' => $this->generateTransactionId($provider),
            'external_transaction_id' => $this->generateExternalId($provider),
            'payment_intent_id' => $provider === 'stripe' ? 'pi_' . strtolower(substr(md5(uniqid()), 0, 24)) : null,
            'metadata' => [
                'booking_reference' => $booking->id,
                'property_name' => 'Property Booking Payment',
                'payment_description' => 'Payment for property booking'
            ],
            'created_at' => $transactionDate,
            'updated_at' => $transactionDate->copy()->addMinutes(rand(1, 30))
        ];

        Payment::create($paymentData);

        // Sometimes create refunds for completed payments (update the payment record instead)
        if ($status === 'completed' && rand(1, 10) <= 2) { // 20% chance
            $refundAmount = $amount * 0.5;
            Payment::where('id', $paymentData['booking_id'])
                ->update([
                    'status' => 'partially_refunded',
                    'refund_amount' => $refundAmount,
                    'refunded_at' => now()
                ]);
        }
    }

    private function createStandalonePayment($user, $paymentMethods, $currencies, $paymentTypes)
    {
        $paymentMethod = $paymentMethods[array_rand($paymentMethods)];
        $provider = $this->getProviderForMethod($paymentMethod);
        $currency = $this->getCurrencyForProvider($provider);
        
        $amount = $this->getStandaloneAmount($currency);
        $status = $this->getRandomPaymentStatus();
        $transactionDate = now()->subDays(rand(1, 90));

        // Create a dummy booking for standalone payments
        $dummyBooking = Booking::first();

        $paymentData = [
            'booking_id' => $dummyBooking->id,
            'user_id' => $user->id,
            'amount' => $amount,
            'currency' => $currency,
            'payment_method' => $paymentMethod,
            'payment_provider' => $provider,
            'status' => $status,
            'transaction_id' => $this->generateTransactionId($provider),
            'external_transaction_id' => $this->generateExternalId($provider),
            'payment_intent_id' => $provider === 'stripe' ? 'pi_' . strtolower(substr(md5(uniqid()), 0, 24)) : null,
            'metadata' => [
                'payment_type' => 'standalone',
                'description' => 'Standalone payment transaction'
            ],
            'created_at' => $transactionDate,
            'updated_at' => $transactionDate->copy()->addMinutes(rand(1, 30))
        ];

        Payment::create($paymentData);
    }

    private function getProviderForMethod($method)
    {
        return match($method) {
            'card' => 'stripe',
            'mobile' => 'bkash', 
            'bank' => rand(0, 1) ? 'stripe' : 'bkash',
            default => 'stripe'
        };
    }

    private function getCurrencyForProvider($provider)
    {
        return match($provider) {
            'stripe' => rand(0, 1) ? 'USD' : 'BDT',
            'bkash' => 'BDT',
            default => 'USD'
        };
    }

    private function getStandaloneAmount($currency)
    {
        $amount = rand(100, 1000);
        
        if ($currency === 'BDT') {
            $amount *= 110; // Convert to BDT
        }

        return $amount;
    }

    private function generateExternalId($provider)
    {
        return match($provider) {
            'stripe' => 'ch_' . strtolower(substr(md5(uniqid()), 0, 24)),
            'bkash' => 'TXN' . rand(1000000000, 9999999999),
            default => 'ext_' . substr(md5(uniqid()), 0, 16)
        };
    }

    private function convertAmount($amount, $fromCurrency, $toCurrency)
    {
        if ($fromCurrency === $toCurrency) {
            return $amount;
        }

        // Simple conversion rates (in real app, use live rates)
        $rates = [
            'USD_TO_BDT' => 110,
            'BDT_TO_USD' => 0.009
        ];

        if ($fromCurrency === 'USD' && $toCurrency === 'BDT') {
            return round($amount * $rates['USD_TO_BDT'], 2);
        } elseif ($fromCurrency === 'BDT' && $toCurrency === 'USD') {
            return round($amount * $rates['BDT_TO_USD'], 2);
        }

        return $amount;
    }

    private function getPaymentStatus($bookingStatus)
    {
        return match($bookingStatus) {
            'completed' => 'completed',
            'confirmed' => rand(0, 1) ? 'completed' : 'pending',
            'pending' => 'pending',
            default => 'completed'
        };
    }

    private function getRandomPaymentStatus()
    {
        $statuses = ['completed', 'pending', 'failed', 'cancelled'];
        $weights = [70, 15, 10, 5]; // Weighted probability
        
        $random = rand(1, 100);
        $cumulative = 0;
        
        foreach ($weights as $index => $weight) {
            $cumulative += $weight;
            if ($random <= $cumulative) {
                return $statuses[$index];
            }
        }
        
        return 'completed';
    }

    private function getTransactionDate($booking)
    {
        // Payment usually happens before or around booking date
        $bookingDate = Carbon::parse($booking->booking_date);
        $createdDate = Carbon::parse($booking->created_at);
        
        // Payment between booking creation and booking date
        return $createdDate->copy()->addDays(rand(0, $bookingDate->diffInDays($createdDate)));
    }

    private function getAmountForType($paymentType, $currency)
    {
        $baseAmounts = [
            'booking_fee' => 500,
            'security_deposit' => 2000,
            'consultation_fee' => 750,
            'inspection_fee' => 1000
        ];

        $amount = $baseAmounts[$paymentType] ?? 500;
        
        if ($currency === 'BDT') {
            $amount *= 110; // Convert to BDT
        }

        return $amount;
    }

    private function getPaymentNotes($paymentType)
    {
        $notes = [
            'booking_fee' => 'Property viewing booking fee',
            'security_deposit' => 'Security deposit for luxury property viewing',
            'consultation_fee' => 'Real estate consultation and advisory fee',
            'inspection_fee' => 'Professional property inspection fee'
        ];

        return $notes[$paymentType] ?? 'Payment transaction';
    }

    private function generateTransactionId($method, $type = 'payment')
    {
        $prefix = match($method) {
            'stripe' => 'ST',
            'bkash' => 'BK',
            default => 'TX'
        };

        if ($type === 'refund') {
            $prefix .= 'R';
        }

        return $prefix . date('Ymd') . rand(100000, 999999);
    }

    private function generateGatewayId($method)
    {
        return match($method) {
            'stripe' => 'ch_' . strtolower(substr(md5(uniqid()), 0, 24)),
            'bkash' => 'TXN' . rand(1000000000, 9999999999),
            default => 'gw_' . substr(md5(uniqid()), 0, 16)
        };
    }

    private function generateGatewayResponse($method, $status, $type = 'payment')
    {
        $responses = [
            'stripe' => [
                'completed' => '{"status":"succeeded","amount_received":true,"payment_method_confirmed":true}',
                'pending' => '{"status":"processing","amount_received":false,"requires_action":false}',
                'failed' => '{"status":"failed","failure_code":"card_declined","failure_message":"Your card was declined."}',
                'cancelled' => '{"status":"canceled","cancellation_reason":"requested_by_customer"}'
            ],
            'bkash' => [
                'completed' => '{"statusCode":"0000","statusMessage":"Successful","paymentID":"' . rand(100000, 999999) . '"}',
                'pending' => '{"statusCode":"2001","statusMessage":"Transaction is in pending state"}',
                'failed' => '{"statusCode":"2062","statusMessage":"Transaction failed"}',
                'cancelled' => '{"statusCode":"2064","statusMessage":"Transaction cancelled by user"}'
            ]
        ];

        if ($type === 'refund') {
            $responses['stripe']['completed'] = '{"status":"succeeded","object":"refund","amount":' . rand(1000, 5000) . '}';
            $responses['bkash']['completed'] = '{"statusCode":"0000","statusMessage":"Refund Successful"}';
        }

        return $responses[$method][$status] ?? '{"status":"unknown"}';
    }

    private function displayPaymentSummary()
    {
        $summary = Payment::selectRaw('status, payment_provider, COUNT(*) as count, SUM(amount) as total')
            ->groupBy(['status', 'payment_provider'])
            ->get();

        $this->command->info("\n💰 Payment Summary:");
        
        foreach ($summary->groupBy('payment_provider') as $provider => $payments) {
            $this->command->info("📊 {$provider} payments:");
            foreach ($payments as $stat) {
                $icon = match($stat->status) {
                    'completed' => '✅',
                    'pending' => '⏳',
                    'failed' => '❌',
                    'cancelled' => '🚫',
                    default => '📄'
                };
                $total = number_format($stat->total, 2);
                $this->command->info("   {$icon} {$stat->status}: {$stat->count} transactions (${total})");
            }
        }

        $totalRevenue = Payment::where('status', 'completed')->where('amount', '>', 0)->sum('amount');
        $totalRefunds = abs(Payment::where('refund_amount', '>', 0)->sum('refund_amount')) ?: 0;
        $netRevenue = $totalRevenue - $totalRefunds;

        $this->command->info("\n💎 Financial Summary:");
        $this->command->info("   💰 Total Revenue: $" . number_format($totalRevenue, 2));
        $this->command->info("   💸 Total Refunds: $" . number_format($totalRefunds, 2));
        $this->command->info("   📈 Net Revenue: $" . number_format($netRevenue, 2));
    }
}