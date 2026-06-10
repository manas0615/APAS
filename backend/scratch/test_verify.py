from app.core.security import pwd_context
try:
    print(pwd_context.verify("admin123", "admin123"))
except Exception as e:
    print("Error:", repr(e))
