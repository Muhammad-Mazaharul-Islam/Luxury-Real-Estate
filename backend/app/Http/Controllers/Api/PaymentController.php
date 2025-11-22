<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Stripe\Stripe;
use Stripe\PaymentIntent;
use Stripe\Webhook;
use Stripe\Exception\SignatureVerificationException;

class PaymentController extends Controller
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    /**
     * Display a listing of user's payments
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $query = Payment::with(['property', 'user'])
                ->where('user_id', $user->id);

            // Filter by status if provided
            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }

            // Filter by payment type
            if ($request->filled('payment_type')) {
                $query->where('payment_type', $request->payment_type);
            }

            // Filter by date range
            if ($request->filled('from_date')) {
                $query->whereDate('created_at', '>=', $request->from_date);
            }

            if ($request->filled('to_date')) {
                $query->whereDate('created_at', '<=', $request->to_date);
            }

            $payments = $query->orderBy('created_at', 'desc')
                             ->paginate($request->get('per_page', 15));

            return response()->json([
                'success' => true,
                'data' => $payments
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch payments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Create payment intent for property purchase
     */
    public function createPaymentIntent(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'property_id' => 'required|exists:properties,id',
                'payment_type' => 'required|in:full_payment,down_payment,installment',
                'amount' => 'required|numeric|min:1000',
                'currency' => 'sometimes|string|in:USD,EUR,GBP',
                'payment_method_id' => 'sometimes|string'
            ]);

            $user = $request->user();
            $property = Property::findOrFail($validated['property_id']);
            $currency = $validated['currency'] ?? 'USD';

            // Validate payment amount
            $this->validatePaymentAmount($property, $validated['payment_type'], $validated['amount']);

            DB::beginTransaction();

            // Create payment record
            $payment = Payment::create([
                'user_id' => $user->id,
                'property_id' => $property->id,
                'amount' => $validated['amount'],
                'currency' => $currency,
                'payment_type' => $validated['payment_type'],
                'status' => 'pending',
                'payment_reference' => $this->generatePaymentReference()
            ]);

            // Create Stripe PaymentIntent
            $paymentIntent = PaymentIntent::create([
                'amount' => $validated['amount'] * 100, // Convert to cents
                'currency' => strtolower($currency),
                'payment_method_types' => ['card'],
                'metadata' => [
                    'payment_id' => $payment->id,
                    'property_id' => $property->id,
                    'user_id' => $user->id,
                    'payment_type' => $validated['payment_type']
                ],
                'description' => "Payment for property: {$property->name}",
                'receipt_email' => $user->email
            ]);

            // Update payment with Stripe payment intent ID
            $payment->update([
                'stripe_payment_intent_id' => $paymentIntent->id
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'data' => [
                    'payment' => $payment,
                    'client_secret' => $paymentIntent->client_secret,
                    'payment_intent_id' => $paymentIntent->id
                ]
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to create payment intent',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Confirm payment
     */
    public function confirmPayment(Request $request, string $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'payment_intent_id' => 'required|string',
                'payment_method_id' => 'sometimes|string'
            ]);

            $user = $request->user();
            
            $payment = Payment::where('id', $id)
                ->where('user_id', $user->id)
                ->firstOrFail();

            // Retrieve payment intent from Stripe
            $paymentIntent = PaymentIntent::retrieve($validated['payment_intent_id']);

            if ($paymentIntent->status === 'succeeded') {
                DB::beginTransaction();

                $payment->update([
                    'status' => 'completed',
                    'stripe_payment_method_id' => $validated['payment_method_id'] ?? null,
                    'transaction_details' => [
                        'stripe_payment_intent_id' => $paymentIntent->id,
                        'charges' => $paymentIntent->charges->data,
                        'payment_method' => $paymentIntent->payment_method,
                        'completed_at' => now()
                    ]
                ]);

                // Update property status if full payment
                if ($payment->payment_type === 'full_payment') {
                    $payment->property->update(['status' => 'sold']);
                }

                DB::commit();

                return response()->json([
                    'success' => true,
                    'message' => 'Payment completed successfully',
                    'data' => $payment->fresh()
                ]);

            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Payment not completed',
                    'payment_status' => $paymentIntent->status
                ], 400);
            }

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to confirm payment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Process refund
     */
    public function processRefund(Request $request, string $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'refund_amount' => 'sometimes|numeric|min:1',
                'refund_reason' => 'required|string|max:255'
            ]);

            $user = $request->user();
            
            $payment = Payment::where('id', $id)
                ->where('user_id', $user->id)
                ->where('status', 'completed')
                ->firstOrFail();

            $refundAmount = $validated['refund_amount'] ?? $payment->amount;

            // Validate refund amount
            if ($refundAmount > $payment->amount) {
                return response()->json([
                    'success' => false,
                    'message' => 'Refund amount cannot exceed payment amount'
                ], 400);
            }

            // Check if property allows refunds
            $property = $payment->property;
            if ($property->status === 'sold' && $payment->payment_type === 'full_payment') {
                return response()->json([
                    'success' => false,
                    'message' => 'Refunds not allowed for sold properties'
                ], 400);
            }

            DB::beginTransaction();

            // Process refund through Stripe
            $paymentIntent = PaymentIntent::retrieve($payment->stripe_payment_intent_id);
            $charge = $paymentIntent->charges->data[0];
            
            $refund = \Stripe\Refund::create([
                'charge' => $charge->id,
                'amount' => $refundAmount * 100, // Convert to cents
                'reason' => 'requested_by_customer',
                'metadata' => [
                    'payment_id' => $payment->id,
                    'refund_reason' => $validated['refund_reason']
                ]
            ]);

            // Update payment record
            $payment->update([
                'status' => $refundAmount == $payment->amount ? 'refunded' : 'partially_refunded',
                'refund_details' => [
                    'refund_id' => $refund->id,
                    'refund_amount' => $refundAmount,
                    'refund_reason' => $validated['refund_reason'],
                    'refunded_at' => now()
                ]
            ]);

            // Update property status if necessary
            if ($payment->payment_type === 'full_payment' && $refundAmount == $payment->amount) {
                $property->update(['status' => 'active']);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Refund processed successfully',
                'data' => [
                    'refund_id' => $refund->id,
                    'refund_amount' => $refundAmount,
                    'payment' => $payment->fresh()
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to process refund',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Handle Stripe webhooks
     */
    public function handleWebhook(Request $request): JsonResponse
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $endpointSecret = config('services.stripe.webhook_secret');

        try {
            $event = Webhook::constructEvent($payload, $sigHeader, $endpointSecret);
        } catch (\UnexpectedValueException $e) {
            return response()->json(['error' => 'Invalid payload'], 400);
        } catch (SignatureVerificationException $e) {
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        try {
            switch ($event->type) {
                case 'payment_intent.succeeded':
                    $this->handlePaymentSucceeded($event->data->object);
                    break;
                    
                case 'payment_intent.payment_failed':
                    $this->handlePaymentFailed($event->data->object);
                    break;
                    
                case 'charge.dispute.created':
                    $this->handleChargeDispute($event->data->object);
                    break;
                    
                default:
                    \Log::info('Unhandled webhook event: ' . $event->type);
            }

            return response()->json(['status' => 'success']);

        } catch (\Exception $e) {
            \Log::error('Webhook handling failed: ' . $e->getMessage());
            return response()->json(['error' => 'Webhook handling failed'], 500);
        }
    }

    /**
     * Get payment statistics
     */
    public function getPaymentStats(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            
            $stats = [
                'total_payments' => Payment::where('user_id', $user->id)->count(),
                'completed_payments' => Payment::where('user_id', $user->id)
                    ->where('status', 'completed')->count(),
                'pending_payments' => Payment::where('user_id', $user->id)
                    ->where('status', 'pending')->count(),
                'failed_payments' => Payment::where('user_id', $user->id)
                    ->where('status', 'failed')->count(),
                'total_amount_paid' => Payment::where('user_id', $user->id)
                    ->where('status', 'completed')
                    ->sum('amount'),
                'refunded_payments' => Payment::where('user_id', $user->id)
                    ->whereIn('status', ['refunded', 'partially_refunded'])
                    ->count()
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch payment statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Validate payment amount based on property and payment type
     */
    private function validatePaymentAmount(Property $property, string $paymentType, float $amount): void
    {
        switch ($paymentType) {
            case 'full_payment':
                if ($amount < $property->price) {
                    throw new \InvalidArgumentException('Full payment amount must equal property price');
                }
                break;
                
            case 'down_payment':
                $minDownPayment = $property->price * 0.1; // 10% minimum
                if ($amount < $minDownPayment) {
                    throw new \InvalidArgumentException('Down payment must be at least 10% of property price');
                }
                break;
                
            case 'installment':
                $maxInstallment = $property->price * 0.5; // 50% maximum per installment
                if ($amount > $maxInstallment) {
                    throw new \InvalidArgumentException('Installment cannot exceed 50% of property price');
                }
                break;
        }
    }

    /**
     * Generate unique payment reference
     */
    private function generatePaymentReference(): string
    {
        do {
            $reference = 'PAY' . strtoupper(uniqid()) . rand(10000, 99999);
        } while (Payment::where('payment_reference', $reference)->exists());

        return $reference;
    }

    /**
     * Handle successful payment webhook
     */
    private function handlePaymentSucceeded($paymentIntent): void
    {
        $payment = Payment::where('stripe_payment_intent_id', $paymentIntent->id)->first();
        
        if ($payment && $payment->status === 'pending') {
            $payment->update([
                'status' => 'completed',
                'transaction_details' => [
                    'webhook_processed_at' => now(),
                    'payment_intent_data' => $paymentIntent
                ]
            ]);

            if ($payment->payment_type === 'full_payment') {
                $payment->property->update(['status' => 'sold']);
            }
        }
    }

    /**
     * Handle failed payment webhook
     */
    private function handlePaymentFailed($paymentIntent): void
    {
        $payment = Payment::where('stripe_payment_intent_id', $paymentIntent->id)->first();
        
        if ($payment && $payment->status === 'pending') {
            $payment->update([
                'status' => 'failed',
                'failure_reason' => $paymentIntent->last_payment_error->message ?? 'Payment failed'
            ]);
        }
    }

    /**
     * Handle charge dispute webhook
     */
    private function handleChargeDispute($dispute): void
    {
        // Find payment by charge ID and handle dispute
        \Log::warning('Charge dispute created', ['dispute_id' => $dispute->id]);
        
        // TODO: Implement dispute handling logic
        // This could include notifying admins, updating payment status, etc.
    }
}
