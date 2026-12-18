from django.urls import path
from .views import (SymptomListView, PredictView, HistoryListView, HistoryDetailView,
                    HealthChatView, HealthChatStreamView, PredictionExplanationView,
                    RegistrationView, CurrentUserView, LoginView, RefreshView,
                    LogoutView)
urlpatterns = [
    path('auth/register/', RegistrationView.as_view()),
    path('auth/login/', LoginView.as_view()),
    path('auth/refresh/', RefreshView.as_view()),
    path('auth/logout/', LogoutView.as_view()),
    path('auth/me/', CurrentUserView.as_view()),
    path('symptoms/', SymptomListView.as_view()),
    path('predict/', PredictView.as_view()),
    path('history/', HistoryListView.as_view()),
    path('history/<int:pk>/', HistoryDetailView.as_view()),
    path('ai/chat/', HealthChatView.as_view()),
    path('ai/chat/stream/', HealthChatStreamView.as_view()),
    path('ai/explain-prediction/', PredictionExplanationView.as_view()),
]
