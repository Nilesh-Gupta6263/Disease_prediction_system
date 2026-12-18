import logging
import json
from django.conf import settings
from django.http import StreamingHttpResponse
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import PredictionHistory
from .serializers import (PredictionInputSerializer, PredictionHistorySerializer, HealthChatSerializer,
                          PredictionExplanationSerializer, UserRegistrationSerializer, UserIdentitySerializer, LogoutSerializer,)

from .services import get_predictor
from .freellmapi_service import (
    answer_chat, stream_chat, explain_prediction, FreeLLMAPINotConfigured, FreeLLMAPIServiceError,
    FreeLLMAPIUpstreamError,)

logger = logging.getLogger(__name__)


class RegistrationView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserIdentitySerializer(user).data, status=status.HTTP_201_CREATED)


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserIdentitySerializer(request.user).data)


def set_refresh_cookie(response, token):
    response.set_cookie(
        settings.AUTH_REFRESH_COOKIE_NAME,
        str(token),
        max_age=int(
            settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()),
        httponly=True,
        secure=settings.AUTH_REFRESH_COOKIE_SECURE,
        samesite=settings.AUTH_REFRESH_COOKIE_SAMESITE,
        path=settings.AUTH_REFRESH_COOKIE_PATH,
    )


class LoginView(TokenObtainPairView):
    serializer_class = TokenObtainPairSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tokens = serializer.validated_data
        response = Response(
            {'access': tokens['access']}, status=status.HTTP_200_OK)
        set_refresh_cookie(response, tokens['refresh'])
        return response


class RefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
        if not refresh:
            return Response({'detail': 'Refresh session is missing. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)

        serializer = TokenRefreshSerializer(data={'refresh': refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError:
            return Response({'detail': 'Refresh session is invalid or expired. Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED)
        tokens = serializer.validated_data
        rotated_refresh = tokens.pop('refresh', None)
        response = Response(tokens, status=status.HTTP_200_OK)
        if rotated_refresh:
            set_refresh_cookie(response, rotated_refresh)
        return response


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
        if refresh:
            serializer = LogoutSerializer(
                data={'refresh': refresh}, context={'request': request}
            )
            serializer.is_valid(raise_exception=True)
            serializer.save()
        response = Response(status=status.HTTP_205_RESET_CONTENT)
        response.delete_cookie(
            settings.AUTH_REFRESH_COOKIE_NAME,
            path=settings.AUTH_REFRESH_COOKIE_PATH,
            samesite=settings.AUTH_REFRESH_COOKIE_SAMESITE,
        )
        return response


class SymptomListView(APIView):
    def get(self, request):
        p = get_predictor()
        return Response({'symptoms': p.symptoms, 'model_available': p.available})


class PredictView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        s = PredictionInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        p = get_predictor()
        if not p.available:
            return Response({'detail': 'Model is not trained. Follow the README training instructions.', 'code': 'model_unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        try:
            result = p.predict(s.validated_data['symptoms'])
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        saved = PredictionHistory.objects.create(
            owner=request.user,
            symptoms=result['symptoms'], prediction=result['prediction'], candidates=result['candidates'], model_version=result['model_version'])
        result['history_id'] = saved.pk
        return Response(result)


class HistoryListView(generics.ListAPIView):
    serializer_class = PredictionHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PredictionHistory.objects.filter(owner=self.request.user)[:100]


class HistoryDetailView(generics.DestroyAPIView):
    serializer_class = PredictionHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PredictionHistory.objects.filter(owner=self.request.user)


class FreeLLMAPIAPIView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'ai'

    @staticmethod
    def failure_response(exc):
        if isinstance(exc, FreeLLMAPINotConfigured):
            return Response({'detail': 'AI assistant is not configured. Add FREELLMAPI_API_KEY to backend/.env.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        if isinstance(exc, TimeoutError):
            return Response({'detail': 'The AI service took too long. Please try again.'}, status=status.HTTP_504_GATEWAY_TIMEOUT)
        if isinstance(exc, FreeLLMAPIUpstreamError):
            if exc.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
                return Response(
                    {'detail': 'The configured AI provider request limit was reached. Please try again later.',
                        'code': 'ai_provider_limit'},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            if exc.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
                return Response(
                    {'detail': 'The AI provider is temporarily unavailable. Please try again shortly.',
                        'code': 'ai_provider_unavailable'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
            if exc.status_code == status.HTTP_504_GATEWAY_TIMEOUT:
                return Response(
                    {'detail': 'The AI provider took too long to respond. Please try again shortly.',
                        'code': 'ai_provider_timeout'},
                    status=status.HTTP_504_GATEWAY_TIMEOUT,
                )
        logger.warning('AI provider response unavailable (%s)',
                       type(exc).__name__)
        return Response({'detail': 'The AI service is temporarily unavailable. Please try again shortly.'}, status=status.HTTP_502_BAD_GATEWAY)


class HealthChatView(FreeLLMAPIAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = HealthChatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            answer = answer_chat(serializer.validated_data['messages'])
        except (FreeLLMAPINotConfigured, TimeoutError, FreeLLMAPIServiceError) as exc:
            return self.failure_response(exc)
        return Response({'answer': answer, 'disclaimer': 'Educational information only; AI responses may contain errors and are not a diagnosis.'})


class HealthChatStreamView(FreeLLMAPIAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = HealthChatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        messages = serializer.validated_data['messages']

        def events():
            try:
                for text in stream_chat(messages):
                    yield json.dumps({'type': 'chunk', 'text': text}) + '\n'
                yield json.dumps({
                    'type': 'done',
                    'disclaimer': 'Educational information only; AI responses may contain errors and are not a diagnosis.',
                }) + '\n'
            except (FreeLLMAPINotConfigured, TimeoutError, FreeLLMAPIServiceError) as exc:
                failure = self.failure_response(exc)
                yield json.dumps({
                    'type': 'error',
                    'detail': failure.data.get('detail', 'The AI assistant is temporarily unavailable.'),
                    'code': failure.data.get('code', 'ai_unavailable'),
                }) + '\n'

        response = StreamingHttpResponse(
            events(), content_type='application/x-ndjson; charset=utf-8')
        response['Cache-Control'] = 'no-cache, no-transform'
        response['X-Accel-Buffering'] = 'no'
        return response


class PredictionExplanationView(FreeLLMAPIAPIView):
    def post(self, request):
        serializer = PredictionExplanationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            answer = explain_prediction(data['prediction'], data['symptoms'])
        except (FreeLLMAPINotConfigured, TimeoutError, FreeLLMAPIServiceError) as exc:
            return self.failure_response(exc)
        return Response({'answer': answer, 'disclaimer': 'This explanation does not verify, validate, or change the original model prediction.'})
