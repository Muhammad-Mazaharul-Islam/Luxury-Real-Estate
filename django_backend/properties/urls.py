from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'properties', views.PropertyViewSet)
router.register(r'images', views.PropertyImageViewSet)
router.register(r'videos', views.PropertyVideoViewSet)
router.register(r'favorites', views.PropertyFavoriteViewSet)
router.register(r'inquiries', views.PropertyInquiryViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('categories/', views.categories_list, name='categories-list'),
    path('search/', views.PropertySearchView.as_view(), name='property-search'),
    path('featured/', views.FeaturedPropertiesView.as_view(), name='featured-properties'),
    path('<uuid:pk>/favorite/', views.ToggleFavoriteView.as_view(), name='toggle-favorite'),
    path('<uuid:pk>/inquire/', views.PropertyInquiryCreateView.as_view(), name='property-inquire'),
]