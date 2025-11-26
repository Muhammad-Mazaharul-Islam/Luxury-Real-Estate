from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.html import format_html
from .models import User, UserProfile, UserActivity

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['username', 'email', 'first_name', 'last_name', 'role', 'is_verified', 'is_active', 'date_joined']
    list_filter = ['role', 'is_verified', 'is_active', 'date_joined']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering = ['-date_joined']
    
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Role & Verification', {
            'fields': ('role', 'is_verified', 'email_verified_at', 'phone_verified_at')
        }),
        ('Contact Information', {
            'fields': ('phone_number', 'avatar', 'bio')
        }),
        ('Agent Information', {
            'fields': ('license_number', 'company_name', 'years_experience'),
            'classes': ('collapse',)
        }),
        ('Preferences', {
            'fields': ('notification_preferences', 'timezone', 'language_preference'),
            'classes': ('collapse',)
        }),
        ('Metadata', {
            'fields': ('last_login_ip', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    readonly_fields = ['created_at', 'updated_at', 'email_verified_at', 'phone_verified_at']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related()

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'city', 'state', 'occupation', 'annual_income']
    list_filter = ['city', 'state', 'occupation']
    search_fields = ['user__username', 'user__email', 'city', 'state']
    raw_id_fields = ['user']

@admin.register(UserActivity)
class UserActivityAdmin(admin.ModelAdmin):
    list_display = ['user', 'action', 'ip_address', 'created_at']
    list_filter = ['action', 'created_at']
    search_fields = ['user__username', 'user__email', 'ip_address']
    readonly_fields = ['created_at']
    raw_id_fields = ['user']
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
