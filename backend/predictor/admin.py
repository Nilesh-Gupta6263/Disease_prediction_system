from django.contrib import admin
from .models import PredictionHistory


@admin.register(PredictionHistory)
class PredictionHistoryAdmin(admin.ModelAdmin):
    list_display = ('owner', 'id', 'prediction', 'model_version', 'created_at')

    search_fields = ('prediction',)

    list_filter = ('created_at', 'model_version')

    ordering = ('-created_at',)

    readonly_fields = ('created_at', 'model_version')
