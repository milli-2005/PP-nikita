"""
Фильтры для API приложения trips.
Поиск и подразделение — регистронезависимые (через Lower() для любой БД).
"""
import django_filters
from django.db.models import Q
from django.db.models.functions import Lower
from django.contrib.auth import get_user_model
from .models import Trip, Expense, Booking, Report, Document

User = get_user_model()


class UserFilter(django_filters.FilterSet):
    role = django_filters.CharFilter(field_name='role', lookup_expr='iexact')
    department = django_filters.CharFilter(method='filter_department')
    search = django_filters.CharFilter(method='filter_search')

    class Meta:
        model = User
        fields = ['role']

    @staticmethod
    def filter_department(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(
            department_lower=Lower('department')
        ).filter(department_lower__contains=val)

    @staticmethod
    def filter_search(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(
            username_lower=Lower('username'),
            email_lower=Lower('email'),
            first_name_lower=Lower('first_name'),
            last_name_lower=Lower('last_name'),
        ).filter(
            Q(username_lower__contains=val) |
            Q(email_lower__contains=val) |
            Q(first_name_lower__contains=val) |
            Q(last_name_lower__contains=val)
        )


class TripFilter(django_filters.FilterSet):
    author = django_filters.NumberFilter(field_name='author_id')
    destination = django_filters.NumberFilter(field_name='destination_id')
    status = django_filters.NumberFilter(field_name='status_id')
    start_date_after = django_filters.DateFilter(field_name='start_date', lookup_expr='gte')
    start_date_before = django_filters.DateFilter(field_name='start_date', lookup_expr='lte')
    end_date_after = django_filters.DateFilter(field_name='end_date', lookup_expr='gte')
    end_date_before = django_filters.DateFilter(field_name='end_date', lookup_expr='lte')
    search = django_filters.CharFilter(method='filter_search')
    moderator_comment = django_filters.CharFilter(method='filter_moderator_comment')
    title = django_filters.CharFilter(method='filter_title')
    purpose = django_filters.CharFilter(method='filter_purpose')
    destination_city = django_filters.CharFilter(method='filter_destination_city')
    destination_country = django_filters.CharFilter(method='filter_destination_country')

    class Meta:
        model = Trip
        fields = ['author', 'destination', 'status']

    @staticmethod
    def filter_search(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(
            title_lower=Lower('title'),
            purpose_lower=Lower('purpose'),
            description_lower=Lower('description'),
            moderator_comment_lower=Lower('moderator_comment'),
        ).filter(
            Q(title_lower__contains=val) |
            Q(purpose_lower__contains=val) |
            Q(description_lower__contains=val) |
            Q(moderator_comment_lower__contains=val)
        )

    @staticmethod
    def filter_moderator_comment(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(moderator_comment_lower=Lower('moderator_comment')).filter(
            moderator_comment_lower__contains=val
        )

    @staticmethod
    def filter_title(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(title_lower=Lower('title')).filter(title_lower__contains=val)

    @staticmethod
    def filter_purpose(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(purpose_lower=Lower('purpose')).filter(purpose_lower__contains=val)

    @staticmethod
    def filter_destination_city(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(
            dest_city_lower=Lower('destination__city')
        ).filter(dest_city_lower__contains=val)

    @staticmethod
    def filter_destination_country(queryset, name, value):
        if not value or not str(value).strip():
            return queryset
        val = str(value).strip().lower()
        return queryset.annotate(
            dest_country_lower=Lower('destination__country')
        ).filter(dest_country_lower__contains=val)


class ExpenseFilter(django_filters.FilterSet):
    trip = django_filters.NumberFilter(field_name='trip_id')
    category = django_filters.NumberFilter(field_name='category_id')
    amount_min = django_filters.NumberFilter(field_name='amount', lookup_expr='gte')
    amount_max = django_filters.NumberFilter(field_name='amount', lookup_expr='lte')
    expense_date_after = django_filters.DateFilter(field_name='expense_date', lookup_expr='gte')
    expense_date_before = django_filters.DateFilter(field_name='expense_date', lookup_expr='lte')

    class Meta:
        model = Expense
        fields = ['trip', 'category', 'currency']


class BookingFilter(django_filters.FilterSet):
    trip = django_filters.NumberFilter(field_name='trip_id')
    booking_type = django_filters.CharFilter(field_name='booking_type', lookup_expr='iexact')

    class Meta:
        model = Booking
        fields = ['trip', 'booking_type']


class ReportFilter(django_filters.FilterSet):
    trip = django_filters.NumberFilter(field_name='trip_id')
    author = django_filters.NumberFilter(field_name='author_id')

    class Meta:
        model = Report
        fields = ['trip', 'author']


class DocumentFilter(django_filters.FilterSet):
    trip = django_filters.NumberFilter(field_name='trip_id')
    report = django_filters.NumberFilter(field_name='report_id')
    uploaded_by = django_filters.NumberFilter(field_name='uploaded_by_id')

    class Meta:
        model = Document
        fields = ['trip', 'report', 'uploaded_by']
