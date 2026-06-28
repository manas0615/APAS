import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    original = content

    # 1. Add id to error p/span tags
    def error_repl(m):
        field_name = m.group(1)
        tag = m.group(2)
        if 'id=' not in tag:
            # tag is something like <p className="..."> or <span className="...">
            return f"{{errors.{field_name} && <{tag[1:2]} id=\"{field_name}-error\" " + tag[2:]
        return m.group(0)

    # Match {errors.field && <p ...>...} or <span ...>
    content = re.sub(r'\{errors\.([a-zA-Z0-9_]+)\s*&&\s*(<(?:p|span)[^>]*>\{errors\.\1\.message\}</(?:p|span)>)\}', error_repl, content)

    # 2. Add htmlFor to label/Label tags that precede an Input with an id.
    # Actually, simpler: replace <label> or <Label> with htmlFor matching the input that comes next.
    # It's better to just do a simple regex if they follow a pattern: 
    # <label ...>Field Name</label> \n <Input id="field_name"
    def label_repl(m):
        label_tag = m.group(1) # e.g. <label className="...">
        label_content = m.group(2)
        input_block = m.group(3) # up to the id="field"
        field_name = m.group(4)
        if 'htmlFor' not in label_tag:
            # insert htmlFor
            if label_tag.startswith('<label'):
                new_label = label_tag.replace('<label', f'<label htmlFor="{field_name}"')
            else:
                new_label = label_tag.replace('<Label', f'<Label htmlFor="{field_name}"')
            return new_label + label_content + input_block + field_name
        return m.group(0)

    # Match <label ...>...</label>...<Input id="field_name"
    content = re.sub(r'(<(?:label|Label)[^>]*>)(.*?</(?:label|Label)>)(\s*<Input[^>]*?id=[\'"])([a-zA-Z0-9_]+)', label_repl, content, flags=re.DOTALL)

    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Patched: {filepath}")

for root, _, files in os.walk('admin-web/src'):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))
