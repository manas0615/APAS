import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content
    
    # 1. Add id to inputs missing them
    # Matches: <Input {...register('field_name')} ... />
    def input_repl(m):
        full_match = m.group(0)
        field_name = m.group(1)
        if 'id=' not in full_match:
            return full_match.replace('<Input ', f'<Input id="{field_name}" aria-describedby={{errors.{field_name} ? "{field_name}-error" : undefined}} ')
        else:
            if 'aria-describedby' not in full_match:
                return full_match.replace('<Input ', f'<Input aria-describedby={{errors.{field_name} ? "{field_name}-error" : undefined}} ')
            return full_match
    
    content = re.sub(r'<Input\s+(?:[^>]*?)\{\.\.\.register\([\'"]([a-zA-Z0-9_]+)[\'"][^\)]*\)\}[^>]*>', input_repl, content)

    # 2. Add id to error spans
    # Matches: {errors.field_name && <span className="...">{errors.field_name.message}</span>}
    def error_repl(m):
        field_name = m.group(1)
        span_tag = m.group(2)
        if 'id=' not in span_tag:
            return f"{{errors.{field_name} && <span id=\"{field_name}-error\" " + span_tag[5:]
        return m.group(0)

    content = re.sub(r'\{errors\.([a-zA-Z0-9_]+)\s*&&\s*(<span[^>]*>\{errors\.\1\.message\}</span>)\}', error_repl, content)

    # 3. Add htmlFor to labels missing them. Often they precede the Input.
    # It's tricky to do universally, but let's check for <Label> missing htmlFor.
    # If the file has id="..." we want to ensure Label has htmlFor.
    # We will do a manual pass for CreateClassModal etc. if this fails.

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Patched: {filepath}")

for root, _, files in os.walk('admin-web/src'):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))
