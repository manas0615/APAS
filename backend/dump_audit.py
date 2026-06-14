import json
import sys
import os

# Add backend to path
from app.main import app as fastapi_app
from app.db.engine import Base
import app.models

def dump_openapi():
    openapi_schema = fastapi_app.openapi()
    with open("scratch/openapi_dump.json", "w") as f:
        json.dump(openapi_schema, f, indent=2)
    print("OpenAPI dumped to scratch/openapi_dump.json")

def dump_db_schema():
    schema = {}
    for table_name, table in Base.metadata.tables.items():
        columns = []
        for col in table.columns:
            columns.append({
                "name": col.name,
                "type": str(col.type),
                "primary_key": col.primary_key,
                "foreign_keys": [fk.target_fullname for fk in col.foreign_keys],
                "nullable": col.nullable
            })
        
        schema[table_name] = {
            "columns": columns
        }
    
    with open("scratch/db_schema_dump.json", "w") as f:
        json.dump(schema, f, indent=2)
    print("DB schema dumped to scratch/db_schema_dump.json")

if __name__ == "__main__":
    if not os.path.exists("scratch"):
        os.makedirs("scratch")
    dump_openapi()
    dump_db_schema()
