from app.core.security import hash_password

try:
    print(hash_password("admin123"))
except Exception as e:
    print("Error:", repr(e))
