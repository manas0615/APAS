import secrets

def main():
    print("APAS JWT Secrets Generator")
    print("--------------------------")
    print("Please add the following variables to your .env file:\n")
    
    jwt_secret = secrets.token_hex(64)
    jwt_refresh_secret = secrets.token_hex(64)
    
    print(f"JWT_SECRET={jwt_secret}")
    print(f"JWT_REFRESH_SECRET={jwt_refresh_secret}")
    
if __name__ == "__main__":
    main()
