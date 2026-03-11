from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, Status, Destination, Category, Trip,
    Expense, Booking, Report, AuditLog, Document
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'first_name', 'last_name', 'department', 'role', 'date_of_birth', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_superuser')
    search_fields = ('username', 'email', 'first_name', 'last_name')
    fieldsets = BaseUserAdmin.fieldsets + (
        (None, {'fields': ('department', 'position', 'phone', 'role', 'date_of_birth')}),
    )


@admin.register(Status)
class StatusAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'order')


@admin.register(Destination)
class DestinationAdmin(admin.ModelAdmin):
    list_display = ('city', 'country', 'timezone')
    list_filter = ('country',)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('code', 'name')


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ('title', 'author', 'destination', 'status', 'start_date', 'end_date')
    list_filter = ('status', 'destination')
    search_fields = ('title', 'purpose')
    filter_horizontal = ('employees',)
    raw_id_fields = ('author', 'destination', 'status')


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ('trip', 'category', 'amount', 'currency', 'expense_date', 'receipt')
    list_filter = ('category', 'currency')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('trip', 'booking_type', 'reference', 'provider', 'check_in')
    list_filter = ('booking_type',)


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'trip', 'author', 'submitted_at')
    list_filter = ('author',)


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'content_type', 'object_id', 'created_at')
    list_filter = ('action', 'content_type')
    readonly_fields = ('user', 'action', 'content_type', 'object_id', 'changes', 'created_at')


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('name', 'file', 'trip', 'report', 'uploaded_by', 'created_at')
    list_filter = ('trip',)
