"""
API URL Routing for Stratton All Media (SAM)
"""

from django.urls import path
from .views import (
    HealthCheckView,
    SupportedPlatformsView,
    ExtractMediaView,
    BatchExtractMediaView,
    DirectStreamProxyView,
)

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='api-health'),
    path('platforms/', SupportedPlatformsView.as_view(), name='api-platforms'),
    path('extract/', ExtractMediaView.as_view(), name='api-extract'),
    path('batch-extract/', BatchExtractMediaView.as_view(), name='api-batch-extract'),
    path('stream/', DirectStreamProxyView.as_view(), name='api-stream-proxy'),
]
