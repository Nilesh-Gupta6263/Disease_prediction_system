import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR/'.env')
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', 'unsafe-development-key-change-me')
DEBUG = os.getenv('DEBUG', '1').lower() in {'1', 'true', 'yes'}
ALLOWED_HOSTS = [v.strip() for v in os.getenv(
    'ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
    if v.strip()]


INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'predictor']


MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',

    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]


ROOT_URLCONF = 'config.urls'


TEMPLATES = [
    {'BACKEND': 'django.template.backends.django.DjangoTemplates',
     'DIRS': [],
     'APP_DIRS': True,
     'OPTIONS': {'context_processors': [
         'django.template.context_processors.request', 'django.contrib.auth.context_processors.auth', 'django.contrib.messages.context_processors.messages']}
     }
]
WSGI_APPLICATION = 'config.wsgi.application'


if os.getenv('DB_NAME'):

    DATABASES = {'default': {'ENGINE': 'django.db.backends.mysql',
                             'NAME': os.environ['DB_NAME'], 'USER': os.getenv('DB_USER', ''), 'PASSWORD': os.getenv('DB_PASSWORD', ''),
                             'HOST': os.getenv('DB_HOST', '127.0.0.1'),
                             'PORT': os.getenv('DB_PORT', '3306'),
                             'OPTIONS': {'charset': 'utf8mb4'}}}
else:
    DATABASES = {'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR/'db.sqlite3'}
    }

    LANGUAGE_CODE = 'en-us'
    TIME_ZONE = 'UTC'
    USE_I18N = True
    USE_TZ = True
    DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'


CORS_ALLOWED_ORIGINS = [
    v.strip()
    for v in os.getenv(
        'CORS_ALLOWED_ORIGINS',
        'http://localhost:5173,http://localhost:5174'
    ).split(',')
    if v.strip()
]

CORS_ALLOW_CREDENTIALS = True

REST_FRAMEWORK = {
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.AllowAny'],
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],

    'DEFAULT_THROTTLE_CLASSES': ['rest_framework.throttling.AnonRateThrottle'],

    'DEFAULT_THROTTLE_RATES': {'anon': '60/hour'}
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': False,
}

AUTH_REFRESH_COOKIE_NAME = 'disease_refresh'
AUTH_REFRESH_COOKIE_PATH = '/api/auth/'
AUTH_REFRESH_COOKIE_SAMESITE = 'Lax'
AUTH_REFRESH_COOKIE_SECURE = not DEBUG

STATIC_URL = 'static/'

STATIC_ROOT = BASE_DIR/'staticfiles'

# Gemini settings: credentials remain backend-only and model can be changed via .env.'


# GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '').strip()

# GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash').strip()

# GEMINI_TIMEOUT_MS = int(os.getenv('GEMINI_TIMEOUT_MS', '20000'))

# GEMINI_MAX_OUTPUT_TOKENS = int(os.getenv('GEMINI_MAX_OUTPUT_TOKENS', '384'))


# freellmapi

FREELLMAPI_API_KEY = os.getenv('FREELLMAPI_API_KEY', '').strip()

FREELLMAPI_BASE_URL = os.getenv(
    'FREELLMAPI_BASE_URL',
    'http://localhost:3001/v1'
).strip()

FREELLMAPI_MODEL = os.getenv('FREELLMAPI_MODEL', 'auto').strip()

AI_MAX_OUTPUT_TOKENS = int(
    os.getenv('AI_MAX_OUTPUT_TOKENS', '384')
)


REST_FRAMEWORK['DEFAULT_THROTTLE_CLASSES'].append(
    'rest_framework.throttling.ScopedRateThrottle'
)

REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['ai'] = '12/hour'
