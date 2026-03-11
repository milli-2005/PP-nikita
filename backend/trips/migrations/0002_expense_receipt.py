# Generated manually for Expense.receipt

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('trips', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='expense',
            name='receipt',
            field=models.FileField(blank=True, null=True, upload_to='expense_receipts/%Y/%m/', verbose_name='Чек (PDF/JPG)'),
        ),
    ]
