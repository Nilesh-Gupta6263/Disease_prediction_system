from rest_framework import serializers

from .models import PredictionHistory

from django.contrib.auth import get_user_model, password_validation

from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework_simplejwt.settings import api_settings as jwt_api_settings

from rest_framework_simplejwt.tokens import RefreshToken, TokenError

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    # username = serializers.CharField(max_length=150, trim_whitespace=True)
    # email = serializers.EmailField(max_length=254, trim_whitespace=True)
    password = serializers.CharField(
        write_only=True, trim_whitespace=False, style={'input_type': 'password'})
    password_confirm = serializers.CharField(
        write_only=True, trim_whitespace=False, style={'input_type': 'password'})

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'password_confirm']

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                'A user with this username already exists.')
        return value

    def validate_email(self, value):
        value = value.strip()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                'A user with this email already exists.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError(
                {'password_confirm': 'Passwords do not match.'})
        candidate = User(username=attrs['username'], email=attrs['email'])
        try:
            password_validation.validate_password(
                attrs['password'], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {'password': list(exc.messages)}) from None
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        return User.objects.create_user(**validated_data)


class UserIdentitySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']
        read_only_fields = fields


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(write_only=True, trim_whitespace=True)

    def validate_refresh(self, value):
        try:
            token = RefreshToken(value)
        except TokenError:
            raise serializers.ValidationError(
                'Refresh token is invalid or expired.') from None

        request = self.context['request']
        
        token_user_id = token.get(jwt_api_settings.USER_ID_CLAIM)

        if str(token_user_id) != str(request.user.pk):
            raise serializers.ValidationError(
                'Refresh token does not belong to the authenticated user.')

        self.token = token
        return value

    def save(self, **kwargs):
        self.token.blacklist()


class PredictionInputSerializer(serializers.Serializer):
    symptoms = serializers.ListField(child=serializers.CharField(
        max_length=120, allow_blank=False), min_length=2, max_length=40)


class PredictionHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = PredictionHistory
        fields = ['id', 'symptoms', 'prediction',
                  'candidates', 'model_version', 'created_at']
        read_only_fields = fields


class ChatMessageSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=("user", "assistant"))
    content = serializers.CharField(
        max_length=2000, allow_blank=False, trim_whitespace=True)


class HealthChatSerializer(serializers.Serializer):
    messages = serializers.ListField(
        child=ChatMessageSerializer(), min_length=1, max_length=7)

    def validate_messages(self, messages):
        if messages[-1]["role"] != "user":
            raise serializers.ValidationError(
                "The last conversation message must be a user question.")
        if sum(len(item["content"]) for item in messages) > 4000:
            raise serializers.ValidationError(
                "Conversation is too long. Start a new chat.")
        return messages


class PredictionExplanationSerializer(serializers.Serializer):
    prediction = serializers.CharField(
        max_length=160, allow_blank=False, trim_whitespace=True)
    symptoms = serializers.ListField(
        child=serializers.CharField(max_length=120, allow_blank=False),
        required=False, default=list, max_length=40,
    )
