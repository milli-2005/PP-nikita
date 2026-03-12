"""
URL маршруты API приложения trips.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    UserViewSet, StatusViewSet, DestinationViewSet, CategoryViewSet,
    TripViewSet, ExpenseViewSet, BookingViewSet, ReportViewSet,
    AuditLogViewSet, DocumentViewSet,
    DashboardStatsView, DetailedReportView
)

router = DefaultRouter()
router.register('users', UserViewSet, basename='user')
router.register('statuses', StatusViewSet, basename='status')
router.register('destinations', DestinationViewSet, basename='destination')
router.register('categories', CategoryViewSet, basename='category')
router.register('trips', TripViewSet, basename='trip')
router.register('expenses', ExpenseViewSet, basename='expense')
router.register('bookings', BookingViewSet, basename='booking')
router.register('reports', ReportViewSet, basename='report')
router.register('audit-logs', AuditLogViewSet, basename='auditlog')
router.register('documents', DocumentViewSet, basename='document')

urlpatterns = [
    path('auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('', include(router.urls)),
    path('analytics/dashboard/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('analytics/detailed/', DetailedReportView.as_view(), name='detailed-report'),
]
