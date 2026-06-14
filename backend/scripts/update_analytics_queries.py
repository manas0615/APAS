
import re

with open('backend/app/services/analytics_service.py', 'r') as f:
    content = f.read()

helper = '''
def apply_date_filter(stmt, col, start_date=None, end_date=None):
    if start_date:
        stmt = stmt.where(func.date(col) >= start_date)
    if end_date:
        stmt = stmt.where(func.date(col) <= end_date)
    return stmt

'''

if 'apply_date_filter' not in content:
    content = content.replace('async def get_institutional_analytics', helper + 'async def get_institutional_analytics')

# We need to manually apply this helper to the queries.

