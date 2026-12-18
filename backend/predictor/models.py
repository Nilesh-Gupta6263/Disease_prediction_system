from django.db import models
from django.conf import settings


class PredictionHistory(models.Model):
    # Nullable solely to preserve pre-authentication rows as unassigned legacy data.
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='prediction_history',
        null=True,
        blank=True,
    )
    symptoms = models.JSONField()
    prediction = models.CharField(max_length=160)
    candidates = models.JSONField(default=list)
    model_version = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
