import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    original = content

    # The previous script stripped the trailing } for error messages.
    # We will find instances of `</p>\n` or `</span>\n` that are part of an error message missing the closing brace.
    # It replaced `{errors.xxx && <p ...>...</p>}` with `{errors.xxx && <p id="...">...</p>` (missing `}`)
    
    # We just need to replace `</p>\n` with `</p>}\n` IF it is missing the `}`. But only if it's inside an `{errors...` block.
    # A simpler way: Find `{errors.[a-zA-Z0-9_]+ && <[a-zA-Z]+[^>]*>.*?</[a-zA-Z]+>` which doesn't have `}` at the end.
    
    def brace_repl(m):
        full_match = m.group(0)
        return full_match + "}"

    content = re.sub(r'\{errors\.[a-zA-Z0-9_]+ && <(?:p|span)[^>]*>.*?</(?:p|span)>', brace_repl, content)
    
    # But wait, my previous regex was:
    # re.sub(r'\{errors\.([a-zA-Z0-9_]+)\s*&&\s*(<(?:p|span)[^>]*>\{errors\.\1\.message\}</(?:p|span)>)\}', ...)
    # So if it didn't put the `}` back, it's missing.
    # Let's just fix it properly by replacing </p> with </p>} or </span>} where they are missing.
    # More safely, let's just find lines that have `{errors.` and `<p` but end with `</p>` or `</span>` instead of `}`.
    
    new_lines = []
    for line in content.split('\n'):
        if '{errors.' in line and ('</p>' in line or '</span>' in line):
            line = line.rstrip()
            if line.endswith('</p>') or line.endswith('</span>'):
                line = line + '}'
        new_lines.append(line)
    
    content = '\n'.join(new_lines)

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Patched: {filepath}")

for root, _, files in os.walk('admin-web/src'):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))
