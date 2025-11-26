"""
Payment processing algorithms implementing strategy pattern for multiple payment providers
"""
from abc import ABC, abstractmethod
from typing import Dict, Optional, Any, List
from decimal import Decimal
import json
import hashlib
import hmac
import time
import logging
from datetime import datetime, timedelta
from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from .models import Payment

logger = logging.getLogger(__name__)


class PaymentStrategy(ABC):
    """Abstract base class for payment processing strategies"""
    
    @abstractmethod
    def process_payment(
        self,
        amount: Decimal,
        currency: str,
        booking_id: int,
        user_data: Dict,
        metadata: Dict = None
    ) -> Dict[str, Any]:
        """Process payment using specific provider"""
        pass
    
    @abstractmethod
    def verify_payment(self, transaction_id: str, webhook_data: Dict = None) -> Dict[str, Any]:
        """Verify payment status"""
        pass
    
    @abstractmethod
    def refund_payment(self, transaction_id: str, amount: Decimal = None) -> Dict[str, Any]:
        """Process refund"""
        pass
    
    @abstractmethod
    def get_payment_status(self, transaction_id: str) -> Dict[str, Any]:
        """Get current payment status"""
        pass


class StripePaymentStrategy(PaymentStrategy):
    """Stripe payment processing implementation"""
    
    def __init__(self):
        self.provider_name = "stripe"
        self.api_key = getattr(settings, 'STRIPE_SECRET_KEY', None)
        self.publishable_key = getattr(settings, 'STRIPE_PUBLISHABLE_KEY', None)
        self.webhook_secret = getattr(settings, 'STRIPE_WEBHOOK_SECRET', None)
    
    def process_payment(
        self,
        amount: Decimal,
        currency: str = "USD",
        booking_id: int = None,
        user_data: Dict = None,
        metadata: Dict = None
    ) -> Dict[str, Any]:
        """
        Process payment via Stripe
        Returns payment intent for frontend completion
        """
        try:
            # Convert amount to cents (Stripe requirement)
            amount_cents = int(amount * 100)
            
            # Simulate Stripe Payment Intent creation
            # In production, use actual Stripe SDK
            payment_intent_data = {
                'id': f'pi_{self._generate_stripe_id()}',
                'object': 'payment_intent',
                'amount': amount_cents,
                'currency': currency.lower(),
                'status': 'requires_payment_method',
                'client_secret': f'pi_{self._generate_stripe_id()}_secret_{self._generate_random_string(8)}',
                'metadata': {
                    'booking_id': str(booking_id) if booking_id else '',
                    'platform': 'luxury_real_estate',
                    **(metadata or {})
                },
                'automatic_payment_methods': {
                    'enabled': True
                }
            }
            
            # Create pending payment record
            payment = self._create_payment_record(
                booking_id=booking_id,
                amount=amount,
                transaction_id=payment_intent_data['id'],
                raw_response=payment_intent_data,
                status='pending'
            )
            
            return {
                'success': True,
                'provider': self.provider_name,
                'payment_intent': payment_intent_data,
                'payment_id': payment.id,
                'client_secret': payment_intent_data['client_secret'],
                'publishable_key': self.publishable_key
            }
            
        except Exception as e:
            logger.error(f"Stripe payment processing error: {e}")
            return {
                'success': False,
                'provider': self.provider_name,
                'error': str(e),
                'error_type': 'processing_error'
            }
    
    def verify_payment(self, transaction_id: str, webhook_data: Dict = None) -> Dict[str, Any]:
        """Verify Stripe payment via webhook or API"""
        try:
            if webhook_data:
                # Verify webhook signature (simplified)
                if not self._verify_webhook_signature(webhook_data):
                    return {
                        'success': False,
                        'error': 'Invalid webhook signature',
                        'provider': self.provider_name
                    }
                
                event_type = webhook_data.get('type')
                payment_intent = webhook_data.get('data', {}).get('object', {})
                
                if event_type == 'payment_intent.succeeded':
                    return self._handle_successful_payment(payment_intent)
                elif event_type == 'payment_intent.payment_failed':
                    return self._handle_failed_payment(payment_intent)
            
            # Direct API verification (fallback)
            return self._verify_payment_via_api(transaction_id)
            
        except Exception as e:
            logger.error(f"Stripe payment verification error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def refund_payment(self, transaction_id: str, amount: Decimal = None) -> Dict[str, Any]:
        """Process Stripe refund"""
        try:
            # Simulate Stripe refund API call
            refund_data = {
                'id': f'ref_{self._generate_stripe_id()}',
                'object': 'refund',
                'payment_intent': transaction_id,
                'amount': int(amount * 100) if amount else None,
                'status': 'succeeded',
                'created': int(time.time()),
                'reason': 'requested_by_customer'
            }
            
            # Update payment record
            self._update_payment_status(transaction_id, 'refunded', refund_data)
            
            return {
                'success': True,
                'provider': self.provider_name,
                'refund_id': refund_data['id'],
                'refund_amount': amount,
                'status': 'succeeded'
            }
            
        except Exception as e:
            logger.error(f"Stripe refund error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def get_payment_status(self, transaction_id: str) -> Dict[str, Any]:
        """Get Stripe payment status"""
        try:
            payment = Payment.objects.get(transaction_id=transaction_id, provider=self.provider_name)
            
            # Simulate API status check
            status_mapping = {
                'pending': 'requires_payment_method',
                'paid': 'succeeded',
                'failed': 'payment_failed',
                'refunded': 'refunded'
            }
            
            return {
                'success': True,
                'provider': self.provider_name,
                'transaction_id': transaction_id,
                'status': status_mapping.get(payment.status, 'unknown'),
                'amount': payment.amount,
                'currency': 'USD',
                'last_updated': payment.updated_at.isoformat()
            }
            
        except Payment.DoesNotExist:
            return {
                'success': False,
                'error': 'Payment not found',
                'provider': self.provider_name
            }
        except Exception as e:
            logger.error(f"Stripe status check error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def _generate_stripe_id(self, length: int = 24) -> str:
        """Generate Stripe-like ID"""
        import random
        import string
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))
    
    def _generate_random_string(self, length: int = 8) -> str:
        """Generate random string"""
        import random
        import string
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))
    
    def _verify_webhook_signature(self, webhook_data: Dict) -> bool:
        """Verify webhook signature (simplified)"""
        if not self.webhook_secret:
            return True  # Skip verification if no secret configured
        
        # In production, implement actual signature verification
        # using Stripe's webhook signature algorithm
        return True
    
    def _handle_successful_payment(self, payment_intent: Dict) -> Dict[str, Any]:
        """Handle successful payment webhook"""
        transaction_id = payment_intent.get('id')
        self._update_payment_status(transaction_id, 'paid', payment_intent)
        
        return {
            'success': True,
            'provider': self.provider_name,
            'transaction_id': transaction_id,
            'status': 'succeeded'
        }
    
    def _handle_failed_payment(self, payment_intent: Dict) -> Dict[str, Any]:
        """Handle failed payment webhook"""
        transaction_id = payment_intent.get('id')
        self._update_payment_status(transaction_id, 'failed', payment_intent)
        
        return {
            'success': False,
            'provider': self.provider_name,
            'transaction_id': transaction_id,
            'status': 'failed',
            'error': payment_intent.get('last_payment_error', {}).get('message', 'Payment failed')
        }
    
    def _verify_payment_via_api(self, transaction_id: str) -> Dict[str, Any]:
        """Verify payment via direct API call"""
        # Simulate API verification
        return {
            'success': True,
            'provider': self.provider_name,
            'transaction_id': transaction_id,
            'status': 'succeeded'
        }
    
    def _create_payment_record(
        self,
        booking_id: int,
        amount: Decimal,
        transaction_id: str,
        raw_response: Dict,
        status: str
    ) -> Payment:
        """Create payment database record"""
        return Payment.objects.create(
            booking_id_id=booking_id,
            provider=self.provider_name,
            transaction_id=transaction_id,
            amount=amount,
            status=status,
            raw_response=raw_response
        )
    
    def _update_payment_status(self, transaction_id: str, status: str, raw_response: Dict):
        """Update payment status in database"""
        try:
            payment = Payment.objects.get(transaction_id=transaction_id, provider=self.provider_name)
            payment.status = status
            payment.raw_response = raw_response
            payment.save(update_fields=['status', 'raw_response', 'updated_at'])
        except Payment.DoesNotExist:
            logger.error(f"Payment record not found for transaction {transaction_id}")


class BKashPaymentStrategy(PaymentStrategy):
    """bKash payment processing implementation for Bangladesh market"""
    
    def __init__(self):
        self.provider_name = "bkash"
        self.app_key = getattr(settings, 'BKASH_APP_KEY', None)
        self.app_secret = getattr(settings, 'BKASH_APP_SECRET', None)
        self.username = getattr(settings, 'BKASH_USERNAME', None)
        self.password = getattr(settings, 'BKASH_PASSWORD', None)
        self.base_url = getattr(settings, 'BKASH_BASE_URL', 'https://checkout.sandbox.bka.sh/v1.2.0-beta')
        self.access_token = None
        self.token_expires_at = None
    
    def process_payment(
        self,
        amount: Decimal,
        currency: str = "BDT",
        booking_id: int = None,
        user_data: Dict = None,
        metadata: Dict = None
    ) -> Dict[str, Any]:
        """Process payment via bKash"""
        try:
            # Ensure we have valid access token
            if not self._ensure_valid_token():
                return {
                    'success': False,
                    'provider': self.provider_name,
                    'error': 'Failed to authenticate with bKash',
                    'error_type': 'authentication_error'
                }
            
            # Create payment request
            payment_request = {
                'amount': str(amount),
                'currency': currency,
                'intent': 'sale',
                'merchantInvoiceNumber': f'INV_{booking_id}_{int(time.time())}' if booking_id else f'INV_{int(time.time())}',
                'metadata': {
                    'booking_id': str(booking_id) if booking_id else '',
                    'platform': 'luxury_real_estate',
                    **(metadata or {})
                }
            }
            
            # Simulate bKash payment creation API
            payment_response = {
                'paymentID': f'TR{self._generate_bkash_id()}',
                'createTime': datetime.now().isoformat(),
                'updateTime': datetime.now().isoformat(),
                'trxID': f'TXN{self._generate_bkash_id()}',
                'transactionStatus': 'Initiated',
                'amount': str(amount),
                'currency': currency,
                'intent': 'sale',
                'merchantInvoiceNumber': payment_request['merchantInvoiceNumber'],
                'bkashURL': f'{self.base_url}/checkout/payment/{self._generate_bkash_id()}'
            }
            
            # Create payment record
            payment = self._create_payment_record(
                booking_id=booking_id,
                amount=amount,
                transaction_id=payment_response['paymentID'],
                raw_response=payment_response,
                status='pending'
            )
            
            return {
                'success': True,
                'provider': self.provider_name,
                'payment_id': payment.id,
                'bkash_payment_id': payment_response['paymentID'],
                'bkash_url': payment_response['bkashURL'],
                'merchant_invoice_number': payment_response['merchantInvoiceNumber']
            }
            
        except Exception as e:
            logger.error(f"bKash payment processing error: {e}")
            return {
                'success': False,
                'provider': self.provider_name,
                'error': str(e),
                'error_type': 'processing_error'
            }
    
    def verify_payment(self, transaction_id: str, webhook_data: Dict = None) -> Dict[str, Any]:
        """Verify bKash payment"""
        try:
            if not self._ensure_valid_token():
                return {
                    'success': False,
                    'error': 'Authentication failed',
                    'provider': self.provider_name
                }
            
            # Simulate payment query API
            verification_response = {
                'paymentID': transaction_id,
                'trxID': f'TXN{self._generate_bkash_id()}',
                'transactionStatus': 'Completed',
                'amount': '100.00',  # This would come from actual API
                'currency': 'BDT',
                'customerMsisdn': '01XXXXXXXXX',
                'updateTime': datetime.now().isoformat()
            }
            
            # Update payment status based on verification
            if verification_response['transactionStatus'] == 'Completed':
                self._update_payment_status(transaction_id, 'paid', verification_response)
                return {
                    'success': True,
                    'provider': self.provider_name,
                    'transaction_id': transaction_id,
                    'trx_id': verification_response['trxID'],
                    'status': 'completed',
                    'amount': verification_response['amount']
                }
            else:
                self._update_payment_status(transaction_id, 'failed', verification_response)
                return {
                    'success': False,
                    'provider': self.provider_name,
                    'transaction_id': transaction_id,
                    'status': verification_response['transactionStatus'],
                    'error': 'Payment not completed'
                }
            
        except Exception as e:
            logger.error(f"bKash payment verification error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def refund_payment(self, transaction_id: str, amount: Decimal = None) -> Dict[str, Any]:
        """Process bKash refund"""
        try:
            if not self._ensure_valid_token():
                return {
                    'success': False,
                    'error': 'Authentication failed',
                    'provider': self.provider_name
                }
            
            # Simulate refund API
            refund_response = {
                'originalTrxID': transaction_id,
                'refundTrxID': f'REF{self._generate_bkash_id()}',
                'transactionStatus': 'Completed',
                'amount': str(amount) if amount else '100.00',
                'currency': 'BDT',
                'charge': '0.00',
                'updateTime': datetime.now().isoformat()
            }
            
            # Update payment record
            self._update_payment_status(transaction_id, 'refunded', refund_response)
            
            return {
                'success': True,
                'provider': self.provider_name,
                'original_trx_id': transaction_id,
                'refund_trx_id': refund_response['refundTrxID'],
                'refund_amount': amount,
                'status': 'completed'
            }
            
        except Exception as e:
            logger.error(f"bKash refund error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def get_payment_status(self, transaction_id: str) -> Dict[str, Any]:
        """Get bKash payment status"""
        try:
            payment = Payment.objects.get(transaction_id=transaction_id, provider=self.provider_name)
            
            # Map internal status to bKash status
            status_mapping = {
                'pending': 'Initiated',
                'paid': 'Completed',
                'failed': 'Failed',
                'refunded': 'Refunded'
            }
            
            return {
                'success': True,
                'provider': self.provider_name,
                'transaction_id': transaction_id,
                'status': status_mapping.get(payment.status, 'Unknown'),
                'amount': payment.amount,
                'currency': 'BDT',
                'last_updated': payment.updated_at.isoformat()
            }
            
        except Payment.DoesNotExist:
            return {
                'success': False,
                'error': 'Payment not found',
                'provider': self.provider_name
            }
        except Exception as e:
            logger.error(f"bKash status check error: {e}")
            return {
                'success': False,
                'error': str(e),
                'provider': self.provider_name
            }
    
    def _ensure_valid_token(self) -> bool:
        """Ensure we have a valid access token"""
        try:
            if (self.access_token and self.token_expires_at and 
                datetime.now() < self.token_expires_at):
                return True
            
            # Token expired or doesn't exist, get new one
            return self._get_access_token()
            
        except Exception as e:
            logger.error(f"Error ensuring valid token: {e}")
            return False
    
    def _get_access_token(self) -> bool:
        """Get access token from bKash"""
        try:
            # Simulate token request
            # In production, make actual API call to bKash token endpoint
            token_response = {
                'access_token': f'tok_{self._generate_bkash_id()}',
                'token_type': 'Bearer',
                'expires_in': 3600,  # 1 hour
                'refresh_token': f'ref_{self._generate_bkash_id()}'
            }
            
            self.access_token = token_response['access_token']
            self.token_expires_at = datetime.now() + timedelta(seconds=token_response['expires_in'] - 60)
            
            # Cache token
            cache.set(
                f'bkash_token_{self.username}',
                {
                    'access_token': self.access_token,
                    'expires_at': self.token_expires_at.isoformat()
                },
                timeout=token_response['expires_in'] - 60
            )
            
            return True
            
        except Exception as e:
            logger.error(f"Failed to get bKash access token: {e}")
            return False
    
    def _generate_bkash_id(self, length: int = 10) -> str:
        """Generate bKash-like transaction ID"""
        import random
        import string
        return ''.join(random.choices(string.digits, k=length))
    
    def _create_payment_record(
        self,
        booking_id: int,
        amount: Decimal,
        transaction_id: str,
        raw_response: Dict,
        status: str
    ) -> Payment:
        """Create payment database record"""
        return Payment.objects.create(
            booking_id_id=booking_id,
            provider=self.provider_name,
            transaction_id=transaction_id,
            amount=amount,
            status=status,
            raw_response=raw_response
        )
    
    def _update_payment_status(self, transaction_id: str, status: str, raw_response: Dict):
        """Update payment status in database"""
        try:
            payment = Payment.objects.get(transaction_id=transaction_id, provider=self.provider_name)
            payment.status = status
            payment.raw_response = raw_response
            payment.save(update_fields=['status', 'raw_response', 'updated_at'])
        except Payment.DoesNotExist:
            logger.error(f"Payment record not found for transaction {transaction_id}")


class PaymentProcessor:
    """Main payment processor implementing strategy pattern"""
    
    def __init__(self):
        self.strategies = {
            'stripe': StripePaymentStrategy(),
            'bkash': BKashPaymentStrategy()
        }
        self.default_strategy = 'stripe'
    
    def get_strategy(self, provider: str) -> PaymentStrategy:
        """Get payment strategy by provider name"""
        strategy = self.strategies.get(provider.lower())
        if not strategy:
            raise ValueError(f"Unsupported payment provider: {provider}")
        return strategy
    
    def process_payment(
        self,
        provider: str,
        amount: Decimal,
        currency: str,
        booking_id: int,
        user_data: Dict,
        metadata: Dict = None
    ) -> Dict[str, Any]:
        """Process payment using specified provider"""
        try:
            strategy = self.get_strategy(provider)
            result = strategy.process_payment(amount, currency, booking_id, user_data, metadata)
            
            # Log payment attempt
            logger.info(f"Payment processing attempt - Provider: {provider}, Booking: {booking_id}, Amount: {amount}")
            
            return result
            
        except Exception as e:
            logger.error(f"Payment processing error: {e}")
            return {
                'success': False,
                'provider': provider,
                'error': str(e),
                'error_type': 'system_error'
            }
    
    def verify_payment(self, provider: str, transaction_id: str, webhook_data: Dict = None) -> Dict[str, Any]:
        """Verify payment using specified provider"""
        try:
            strategy = self.get_strategy(provider)
            return strategy.verify_payment(transaction_id, webhook_data)
        except Exception as e:
            logger.error(f"Payment verification error: {e}")
            return {
                'success': False,
                'provider': provider,
                'error': str(e)
            }
    
    def refund_payment(self, provider: str, transaction_id: str, amount: Decimal = None) -> Dict[str, Any]:
        """Process refund using specified provider"""
        try:
            strategy = self.get_strategy(provider)
            return strategy.refund_payment(transaction_id, amount)
        except Exception as e:
            logger.error(f"Refund processing error: {e}")
            return {
                'success': False,
                'provider': provider,
                'error': str(e)
            }
    
    def get_payment_status(self, provider: str, transaction_id: str) -> Dict[str, Any]:
        """Get payment status using specified provider"""
        try:
            strategy = self.get_strategy(provider)
            return strategy.get_payment_status(transaction_id)
        except Exception as e:
            logger.error(f"Payment status check error: {e}")
            return {
                'success': False,
                'provider': provider,
                'error': str(e)
            }
    
    def get_supported_providers(self) -> List[str]:
        """Get list of supported payment providers"""
        return list(self.strategies.keys())
    
    def get_provider_info(self, provider: str) -> Dict[str, Any]:
        """Get information about specific provider"""
        if provider.lower() == 'stripe':
            return {
                'name': 'Stripe',
                'currencies': ['USD', 'EUR', 'GBP', 'CAD'],
                'payment_methods': ['card', 'bank_transfer', 'wallet'],
                'regions': ['US', 'EU', 'CA', 'AU'],
                'fees': '2.9% + $0.30',
                'settlement': '2-7 business days'
            }
        elif provider.lower() == 'bkash':
            return {
                'name': 'bKash',
                'currencies': ['BDT'],
                'payment_methods': ['mobile_wallet'],
                'regions': ['BD'],
                'fees': '1.8% (varies by transaction type)',
                'settlement': '1-3 business days'
            }
        else:
            return {
                'error': f'Provider {provider} not found'
            }


# Global processor instance
payment_processor = PaymentProcessor()


# Utility functions for external use
def process_payment(provider: str, amount: Decimal, currency: str, booking_id: int, user_data: Dict, **kwargs):
    """Utility function for processing payments"""
    return payment_processor.process_payment(provider, amount, currency, booking_id, user_data, **kwargs)


def verify_payment(provider: str, transaction_id: str, webhook_data: Dict = None):
    """Utility function for verifying payments"""
    return payment_processor.verify_payment(provider, transaction_id, webhook_data)


def refund_payment(provider: str, transaction_id: str, amount: Decimal = None):
    """Utility function for processing refunds"""
    return payment_processor.refund_payment(provider, transaction_id, amount)


def get_payment_status(provider: str, transaction_id: str):
    """Utility function for getting payment status"""
    return payment_processor.get_payment_status(provider, transaction_id)