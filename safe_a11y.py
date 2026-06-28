import os
import re

def process_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception:
        return
        
    original = content

    # Add id and aria-describedby to <p className="...">...{errors.field.message}...</p>
    def error_repl(m):
        field_name = m.group(1)
        tag_open = m.group(2)
        inner = m.group(3)
        tag_close = m.group(4)
        if 'id=' not in tag_open:
            return f"{{errors.{field_name} && <{tag_open[1:]} id=\"{field_name}-error\"{inner}{tag_close}}}"
        return m.group(0)

    # Match {errors.field_name && <p ...>...{errors.field_name.message}...</p>}
    content = re.sub(r'\{errors\.([a-zA-Z0-9_]+)\s*&&\s*(<(?:p|span)[^>]*>)(.*?\{errors\.\1\.message\}.*?)(</(?:p|span)>)\}', error_repl, content, flags=re.DOTALL)

    # Add htmlFor to <label>...</label> \n <Input id="field_name"
    def label_repl(m):
        label_tag = m.group(1)
        label_content = m.group(2)
        input_block = m.group(3)
        field_name = m.group(4)
        if 'htmlFor' not in label_tag:
            if label_tag.startswith('<label'):
                new_label = label_tag.replace('<label', f'<label htmlFor="{field_name}"', 1)
            else:
                new_label = label_tag.replace('<Label', f'<Label htmlFor="{field_name}"', 1)
            return new_label + label_content + input_block + field_name
        return m.group(0)

    content = re.sub(r'(<(?:label|Label)[^>]*>)(.*?</(?:label|Label)>)(\s*<Input[^>]*?id=[\'"])([a-zA-Z0-9_]+)', label_repl, content, flags=re.DOTALL)
    
    # Add aria-describedby to <Input id="field_name"
    def input_repl(m):
        input_tag = m.group(1)
        field_name = m.group(2)
        if 'aria-describedby' not in input_tag:
            return input_tag.replace(f'id="{field_name}"', f'id="{field_name}" aria-describedby={{errors.{field_name} ? "{field_name}-error" : undefined}}')
        return m.group(0)
    
    content = re.sub(r'(<Input[^>]*?id=[\'"]([a-zA-Z0-9_]+)[\'"][^>]*>)', input_repl, content, flags=re.DOTALL)


    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Patched: {filepath}")

for root, _, files in os.walk('admin-web/src'):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))
