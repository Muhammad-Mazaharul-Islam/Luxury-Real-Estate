from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'bookings', views.BookingViewSet)
router.register(r'availability', views.BookingAvailabilityViewSet)
router.register(r'reminders', views.BookingReminderViewSet)
router.register(r'payments', views.BookingPaymentViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('create/', views.BookingCreateView.as_view(), name='booking-create'),
    path('<int:pk>/confirm/', views.ConfirmBookingView.as_view(), name='confirm-booking'),
    path('<int:pk>/cancel/', views.CancelBookingView.as_view(), name='cancel-booking'),
    path('<int:pk>/reschedule/', views.RescheduleBookingView.as_view(), name='reschedule-booking'),
    path('<int:pk>/pay/', views.CompletePaymentView.as_view(), name='complete-payment'),
    path('<int:pk>/complete/', views.CompleteBookingView.as_view(), name='complete-booking'),
    path('agent/<int:agent_id>/availability/', views.AgentAvailabilityView.as_view(), name='agent-availability'),
]