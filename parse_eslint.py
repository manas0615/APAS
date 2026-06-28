import subprocess
import json

result = subprocess.run("npx eslint . --ext .tsx,.ts --format json", shell=True, cwd="admin-web", capture_output=True, text=True)

try:
    data = json.loads(result.stdout)
    for f in data:
        for m in f['messages']:
            print(f"{f['filePath']}:{m['line']}:{m['column']} - {m['message']} ({m.get('ruleId', 'unknown')})")
except Exception as e:
    print("Error parsing json", e)
