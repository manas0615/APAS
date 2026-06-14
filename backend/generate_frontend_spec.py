import json
import os

def generate_frontend_spec():
    with open("scratch/openapi_dump.json", "r") as f:
        openapi = json.load(f)

    schemas = openapi.get("components", {}).get("schemas", {})
    
    report = []
    report.append("# Frontend Integration Specification\n\n")
    report.append("This document outlines the API payloads, schemas, and existing TypeScript interfaces for the key Admin Web Dashboard modules.\n\n")

    # Categories we want to extract
    categories = {
        "Admin & User Management": ["StudentCreate", "StudentResponse", "FacultyCreate", "FacultyResponse", "AdminResponse", "PaginatedStudentResponse", "PaginatedFacultyResponse"],
        "Device Management": ["DeviceRegistryResponse", "PaginatedDeviceResponse"],
        "Session Audit": ["AttendanceSessionResponse", "AttendanceRecordResponse", "PaginatedSessionResponse", "SessionLiveStatsResponse", "SessionReportResponse"],
        "Analytics": ["InstitutionalAnalyticsResponse", "DepartmentAnalyticsResponse", "FacultyAnalyticsResponse", "StudentAnalyticsResponse", "ClassroomAnalyticsResponse"],
        "Early Warning": ["EarlyWarningAlertResponse", "PaginatedAlertResponse", "AlertResolveRequest"],
        "Reports": ["FacultyReportDataResponse", "StudentReportDataResponse"]
    }
    
    report.append("## 1. Backend OpenAPI Schemas\n\n")
    
    for category, schema_names in categories.items():
        report.append(f"### {category}\n\n")
        
        for name in schema_names:
            if name in schemas:
                schema_def = schemas[name]
                report.append(f"#### {name}\n")
                if "description" in schema_def:
                    report.append(f"**Description**: {schema_def['description']}\n\n")
                
                report.append("**Schema:**\n```json\n")
                # Format properties nicely
                properties = schema_def.get("properties", {})
                formatted_props = {}
                for prop_name, prop_details in properties.items():
                    prop_type = prop_details.get("type", prop_details.get("anyOf", "unknown"))
                    if isinstance(prop_type, list):
                        prop_type = [t.get("type") if isinstance(t, dict) else t for t in prop_type]
                    if "format" in prop_details:
                        prop_type = f"{prop_type} ({prop_details['format']})"
                    if "$ref" in prop_details:
                        prop_type = f"Ref: {prop_details['$ref'].split('/')[-1]}"
                    if prop_details.get("type") == "array" and "items" in prop_details:
                        if "$ref" in prop_details["items"]:
                            prop_type = f"Array of {prop_details['items']['$ref'].split('/')[-1]}"
                        else:
                            prop_type = f"Array of {prop_details['items'].get('type')}"
                            
                    formatted_props[prop_name] = prop_type
                
                report.append(json.dumps(formatted_props, indent=2))
                report.append("\n```\n\n")
                
                # Example Payload from OpenAPI or generated
                example = schema_def.get("example", "No example provided in OpenAPI.")
                if example != "No example provided in OpenAPI.":
                    report.append("**Example Payload:**\n```json\n")
                    report.append(json.dumps(example, indent=2))
                    report.append("\n```\n\n")
            else:
                # Sometimes Pydantic names them slightly differently in OpenAPI
                # We'll just note it if not found, or maybe it doesn't exist
                # Let's search by substring
                found = False
                for s_name, s_def in schemas.items():
                    if name.lower() in s_name.lower():
                        report.append(f"#### {s_name}\n")
                        report.append("**Schema:**\n```json\n")
                        report.append(json.dumps(s_def.get("properties", {}), indent=2))
                        report.append("\n```\n\n")
                        found = True
                if not found:
                    report.append(f"#### {name}\n*Schema not explicitly named in OpenAPI or dynamically generated.*\n\n")

    report.append("---\n\n## 2. Existing TypeScript Interfaces (Mobile App)\n\n")
    report.append("These interfaces are already defined in the React Native mobile app and can be ported directly to the Web Dashboard.\n\n")
    
    ts_dir = "../mobile/src/types"
    if os.path.exists(ts_dir):
        for ts_file in os.listdir(ts_dir):
            if ts_file.endswith(".ts"):
                report.append(f"### `types/{ts_file}`\n```typescript\n")
                with open(os.path.join(ts_dir, ts_file), "r", encoding="utf-8") as f:
                    report.append(f.read())
                report.append("\n```\n\n")

    artifact_path = r"C:\Users\Dell\.gemini\antigravity\brain\6d252536-1dcf-4193-8038-54a82ea22125\frontend_integration_spec.md"
    with open(artifact_path, "w", encoding="utf-8") as f:
        f.write("".join(report))
        
    print(f"Spec fully generated at {artifact_path}")

if __name__ == "__main__":
    generate_frontend_spec()
