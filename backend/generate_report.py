import json
import os
import re

def generate_report():
    with open("scratch/db_schema_dump.json", "r") as f:
        db_schema = json.load(f)
    
    with open("scratch/openapi_dump.json", "r") as f:
        openapi = json.load(f)

    report = []
    report.append("# APAS System Architecture Report\n\n")

    # =================================================
    # SECTION 1: PROJECT STRUCTURE
    # =================================================
    report.append("## SECTION 1: PROJECT STRUCTURE\n\n")
    report.append("### Backend Structure\n```text\n")
    for root, dirs, files in os.walk("app"):
        if "__pycache__" in root: continue
        level = root.replace("app", "").count(os.sep)
        indent = " " * 4 * level
        report.append(f"{indent}{os.path.basename(root)}/\n")
        subindent = " " * 4 * (level + 1)
        for f in files:
            if f.endswith(".py"):
                report.append(f"{subindent}{f}\n")
    report.append("```\n\n")

    report.append("### Mobile App Structure\n```text\n")
    with open("../mobile/src_tree.txt", "r", encoding="utf-8", errors="ignore") as f:
        report.append(f.read())
    report.append("```\n\n")

    report.append("**Main Backend Entrypoint:** `backend/app/main.py`\n")
    report.append("**Main Mobile App Entrypoint:** `mobile/index.ts` and `mobile/App.tsx`\n\n")

    # =================================================
    # SECTION 2: DATABASE ANALYSIS
    # =================================================
    report.append("## SECTION 2: DATABASE ANALYSIS\n\n")
    for table_name, table_info in db_schema.items():
        report.append(f"### Table: {table_name}\n\n")
        report.append("| Column | Type | PK | FK | Nullable |\n")
        report.append("|---|---|---|---|---|\n")
        for col in table_info["columns"]:
            pk = "Yes" if col["primary_key"] else "No"
            fk = ", ".join(col["foreign_keys"]) if col["foreign_keys"] else "No"
            nullable = "Yes" if col["nullable"] else "No"
            report.append(f"| {col['name']} | {col['type']} | {pk} | {fk} | {nullable} |\n")
        report.append("\n")

    # =================================================
    # SECTION 3: AUTHENTICATION SYSTEM
    # =================================================
    report.append("## SECTION 3: AUTHENTICATION SYSTEM\n\n")
    report.append("""
**Login Flow:**
1. User submits credentials to `/api/v1/auth/login`.
2. Backend validates against PostgreSQL.
3. Backend issues short-lived JWT Access Token and long-lived Refresh Token.
4. Mobile app stores tokens securely.

**JWT Flow:**
- Token included in `Authorization: Bearer <token>` header.
- Validated by FastAPI `SecurityMiddleware`.

**Role & Permission System:**
- Roles: `student`, `faculty`, `admin`.
- Endpoint dependencies verify role matches required roles for the endpoint.

**Auth Endpoints:**
""")
    for path, methods in openapi.get("paths", {}).items():
        if "auth" in path:
            for m, info in methods.items():
                report.append(f"- **{m.upper()} {path}**: {info.get('summary', '')}\n")
    report.append("\n")

    # =================================================
    # SECTION 4: COMPLETE API INVENTORY
    # =================================================
    report.append("## SECTION 4: COMPLETE API INVENTORY\n\n")
    for path, methods in openapi.get("paths", {}).items():
        for m, info in methods.items():
            report.append(f"### {m.upper()} {path}\n")
            report.append(f"**Description:** {info.get('summary', 'No summary')} - {info.get('description', '')}\n")
            # simplified params
            params = [p["name"] for p in info.get("parameters", [])]
            report.append(f"**Parameters:** {', '.join(params) if params else 'None'}\n\n")

    # Write partial report
    with open("scratch/report_part1.md", "w", encoding="utf-8") as f:
        f.write("".join(report))
    print("Part 1 generated")

if __name__ == "__main__":
    generate_report()
