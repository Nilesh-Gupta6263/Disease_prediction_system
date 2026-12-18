from django.db import migrations,models
class Migration(migrations.Migration):
 initial=True
 dependencies=[]
 operations=[migrations.CreateModel(name='PredictionHistory',fields=[('id',models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name='ID')),('symptoms',models.JSONField()),('prediction',models.CharField(max_length=160)),('candidates',models.JSONField(default=list)),('model_version',models.CharField(blank=True,max_length=80)),('created_at',models.DateTimeField(auto_now_add=True,db_index=True))],options={'ordering':['-created_at']})]
