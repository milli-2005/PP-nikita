"""
API ViewSet'ы для приложения trips — CRUD по всем моделям.
"""
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.contrib.auth import get_user_model
from django.http import FileResponse

from .models import (
    Status, Destination, Category, Trip, Expense,
    Booking, Report, AuditLog, Document
)
from .serializers import (
    UserSerializer, UserMinSerializer,
    StatusSerializer, DestinationSerializer, CategorySerializer,
    TripListSerializer, TripSerializer,
    ExpenseSerializer, BookingSerializer, ReportSerializer,
    AuditLogSerializer, DocumentSerializer
)
from .filters import UserFilter, TripFilter, ExpenseFilter, BookingFilter, ReportFilter, DocumentFilter
from .permissions import IsAdminOrReadOnly

User = get_user_model()


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('id')
    serializer_class = UserSerializer
    filterset_class = UserFilter
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    ordering_fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'department', 'date_of_birth']
    ordering = ['id']
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class StatusViewSet(viewsets.ModelViewSet):
    queryset = Status.objects.all()
    serializer_class = StatusSerializer
    filterset_fields = ['code']


class DestinationViewSet(viewsets.ModelViewSet):
    queryset = Destination.objects.all()
    serializer_class = DestinationSerializer
    filterset_fields = ['country', 'city']


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    filterset_fields = ['code']


class TripViewSet(viewsets.ModelViewSet):
    queryset = Trip.objects.all().select_related('author', 'destination', 'status').prefetch_related('employees')
    filterset_class = TripFilter
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    ordering_fields = ['id', 'title', 'start_date', 'end_date', 'created_at']
    ordering = ['-start_date']

    def get_serializer_class(self):
        if self.action in ('list', 'retrieve'):
            return TripListSerializer
        return TripSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all().select_related('trip', 'category')
    serializer_class = ExpenseSerializer
    filterset_class = ExpenseFilter

    @action(detail=True, methods=['get'], url_path='download-receipt')
    def download_receipt(self, request, pk=None):
        expense = self.get_object()
        if not expense.receipt:
            return Response(status=404)
        # Вернём файл как вложение, чтобы браузер предлагал сохранить
        return FileResponse(
            expense.receipt.open('rb'),
            as_attachment=True,
            filename=expense.receipt.name.split('/')[-1],
        )


class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all().select_related('trip')
    serializer_class = BookingSerializer
    filterset_class = BookingFilter


class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.all().select_related('trip', 'author')
    serializer_class = ReportSerializer
    filterset_class = ReportFilter

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all().select_related('user').order_by('-created_at')
    serializer_class = AuditLogSerializer
    filterset_fields = ['user', 'action']


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all().select_related('trip', 'report', 'uploaded_by')
    serializer_class = DocumentSerializer
    filterset_class = DocumentFilter

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)
