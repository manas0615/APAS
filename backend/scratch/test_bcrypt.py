from app.core.security import pwd_context

hash_str = "$2b$12$17j9HHmE92KD2emuVNPNdO1sv/89N2/AgrDLnJ2wLsWHlZPthK9su"
try:
    print(pwd_context.verify("admin123", hash_str))
except Exception as e:
    print("Error:", repr(e))
