#!/usr/bin/env python3
"""BorneoTrek ES Module Graph Verifier & Production Bundler (npm run build equivalent)."""
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
ENTRY = os.path.join(ROOT, 'src', 'main.js')
CSS_ENTRY = os.path.join(ROOT, 'src', 'styles', 'main.css')
CATALOG_FILE = os.path.join(ROOT, 'src', 'data', 'catalog.js')
CAR_ASSETS_DIR = os.path.join(ROOT, 'assets', 'cars')
DIST_DIR = os.path.join(ROOT, 'dist')
PNG_MAGIC = b'\x89PNG\r\n\x1a\n'
REQUIRED_CAR_ANGLES = ('rear', 'rear34', 'side', 'front34')


def strip_js_comments_and_strings(code):
    """Strip comments and string/template literals for structural brace/import checks."""
    out = []
    i, n = 0, len(code)
    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ''
        if ch == '/' and nxt == '/':
            while i < n and code[i] != '\n':
                i += 1
        elif ch == '/' and nxt == '*':
            start_pos = i
            i += 2
            closed = False
            while i + 1 < n:
                if code[i] == '*' and code[i + 1] == '/':
                    closed = True
                    i += 2
                    break
                if code[i] == '\n':
                    out.append('\n')
                i += 1
            if not closed:
                ln = code[:start_pos].count('\n') + 1
                raise SyntaxError(f"Line {ln}: Unterminated block comment '/*'")
        elif ch == '*' and nxt == '/':
            ln = code[:i].count('\n') + 1
            raise SyntaxError(f"Line {ln}: Unexpected closing block comment '*/'")
        elif ch in ("'", '"', '`'):
            quote = ch
            out.append(quote)
            i += 1
            while i < n and code[i] != quote:
                if code[i] == '\\':
                    i += 2
                else:
                    if code[i] == '\n':
                        out.append('\n')
                    i += 1
            out.append(quote)
            i += 1
        else:
            out.append(ch)
            i += 1
    return ''.join(out)


def check_balanced_delimiters(filepath, code):
    cleaned = strip_js_comments_and_strings(code)
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    line_no = 1
    for ch in cleaned:
        if ch == '\n':
            line_no += 1
        elif ch in '([{':
            stack.append((ch, line_no))
        elif ch in ')]}':
            if not stack or stack[-1][0] != pairs[ch]:
                raise SyntaxError(f"{filepath}:{line_no}: Unmatched '{ch}'")
            stack.pop()
    if stack:
        ch, ln = stack[-1]
        raise SyntaxError(f"{filepath}:{ln}: Unclosed '{ch}'")


def collect_exports(code):
    exports = set()
    for m in re.finditer(r'\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_$]+)', code):
        exports.add(m.group(1))
    for m in re.finditer(r'\bexport\s*\{([^}]+)\}', code):
        for item in m.group(1).split(','):
            parts = item.strip().split()
            if 'as' in parts:
                exports.add(parts[-1])
            elif parts:
                exports.add(parts[0])
    if re.search(r'\bexport\s+default\b', code):
        exports.add('default')
    return exports


def parse_imports(code):
    imports = []
    pattern = re.compile(r'\bimport\s+([\s\S]*?)\s+from\s+[\'"]([^\'"]+)[\'"]\s*;?')
    for m in pattern.finditer(code):
        spec_str = m.group(1).strip()
        rel_path = m.group(2).strip()
        names = []
        if spec_str.startswith('{') and spec_str.endswith('}'):
            inner = spec_str[1:-1]
            for part in inner.split(','):
                tok = part.strip()
                if not tok:
                    continue
                orig = tok.split(' as ')[0].strip()
                names.append(orig)
        elif spec_str.startswith('*'):
            pass
        else:
            if '{' in spec_str:
                default_part, brace_part = spec_str.split('{', 1)
                if default_part.strip().rstrip(','):
                    names.append('default')
                inner = brace_part.rsplit('}', 1)[0]
                for part in inner.split(','):
                    tok = part.strip()
                    if tok:
                        names.append(tok.split(' as ')[0].strip())
            else:
                names.append('default')
        imports.append((names, rel_path, m.span()))
    for m in re.finditer(r'^\s*import\s+[\'"]([^\'"]+)[\'"]\s*;?', code, flags=re.M):
        imports.append(([], m.group(1).strip(), m.span()))
    return imports


def verify_and_sync_car_assets():
    if not os.path.isfile(CATALOG_FILE):
        raise FileNotFoundError(f"Missing vehicle catalog: {os.path.relpath(CATALOG_FILE, ROOT)}")
    with open(CATALOG_FILE, 'r', encoding='utf-8') as f:
        catalog_code = f.read()
    car_ids = re.findall(r"rosterIndex\s*:\s*\d+\s*,\s*id\s*:\s*['\"]([a-z0-9_]+)['\"]", catalog_code)
    if not car_ids:
        raise RuntimeError("Could not parse vehicle IDs from src/data/catalog.js")

    shadow_path = os.path.join(CAR_ASSETS_DIR, '_shadow.png')
    if not os.path.isfile(shadow_path) or os.path.getsize(shadow_path) <= 0:
        raise FileNotFoundError("Missing or empty assets/cars/_shadow.png")
    with open(shadow_path, 'rb') as sf:
        if sf.read(8) != PNG_MAGIC:
            raise ValueError("Invalid PNG header in assets/cars/_shadow.png")

    verified_count = 0
    for cid in car_ids:
        for angle in REQUIRED_CAR_ANGLES:
            p = os.path.join(CAR_ASSETS_DIR, cid, f'{angle}.png')
            if not os.path.isfile(p) or os.path.getsize(p) <= 0:
                raise FileNotFoundError(f"Missing or empty Nano Banana asset: assets/cars/{cid}/{angle}.png")
            with open(p, 'rb') as af:
                if af.read(8) != PNG_MAGIC:
                    raise ValueError(f"Invalid PNG header in assets/cars/{cid}/{angle}.png")
            verified_count += 1

    dist_cars_dir = os.path.join(DIST_DIR, 'assets', 'cars')
    os.makedirs(dist_cars_dir, exist_ok=True)
    shutil.copytree(CAR_ASSETS_DIR, dist_cars_dir, dirs_exist_ok=True)
    print(f"ASSETS OK: Verified {verified_count} vehicle PNG sprites + _shadow.png across {len(car_ids)} vehicles -> dist/assets/cars/")


def main():
    if not os.path.exists(ENTRY):
        print(f"ERROR: Missing entry module {ENTRY}", file=sys.stderr)
        sys.exit(1)
    if not os.path.exists(CSS_ENTRY):
        print(f"ERROR: Missing stylesheet {CSS_ENTRY}", file=sys.stderr)
        sys.exit(1)

    visited = {}
    order = []

    def dfs(mod_path, stack):
        mod_path = os.path.normpath(mod_path)
        if mod_path in stack:
            cycle = ' -> '.join(os.path.relpath(p, ROOT) for p in stack + [mod_path])
            raise RuntimeError(f"Circular import detected: {cycle}")
        if mod_path in visited:
            return visited[mod_path]
        if not os.path.isfile(mod_path):
            raise FileNotFoundError(f"Missing imported module: {os.path.relpath(mod_path, ROOT)}")

        with open(mod_path, 'r', encoding='utf-8') as f:
            code = f.read()

        check_balanced_delimiters(os.path.relpath(mod_path, ROOT), code)
        exports = collect_exports(code)
        imports = parse_imports(code)

        for names, rel, _ in imports:
            if not rel.startswith('.'):
                raise RuntimeError(f"{os.path.relpath(mod_path, ROOT)}: Unsupported bare import '{rel}'")
            target = os.path.normpath(os.path.join(os.path.dirname(mod_path), rel))
            target_info = dfs(target, stack + [mod_path])
            for nm in names:
                if nm not in target_info['exports']:
                    raise NameError(
                        f"{os.path.relpath(mod_path, ROOT)} imports '{nm}' from "
                        f"{os.path.relpath(target, ROOT)}, which only exports {sorted(target_info['exports'])}"
                    )

        info = {'path': mod_path, 'code': code, 'exports': exports}
        visited[mod_path] = info
        order.append(info)
        return info

    dfs(ENTRY, [])

    # Check CSS balanced braces
    with open(CSS_ENTRY, 'r', encoding='utf-8') as f:
        css_code = f.read()
    css_clean = re.sub(r'/\*[\s\S]*?\*/', '', css_code)
    if css_clean.count('{') != css_clean.count('}'):
        raise SyntaxError("src/styles/main.css: Unbalanced CSS '{' / '}' braces")

    # Emit bundled verification output to dist/bundle.js
    os.makedirs(DIST_DIR, exist_ok=True)
    bundled_parts = ["(() => {\n'use strict';\n"]
    for info in order:
        rel = os.path.relpath(info['path'], ROOT)
        c = info['code']
        c = re.sub(r'^\s*import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"]\s*;?\s*$', '', c, flags=re.M)
        c = re.sub(r'^\s*import\s+[\'"][^\'"]+[\'"]\s*;?\s*$', '', c, flags=re.M)
        c = re.sub(r'\bexport\s+default\s+', '', c)
        c = re.sub(r'\bexport\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)', '', c)
        c = re.sub(r'\bexport\s*\{[^}]*\}\s*;?', '', c)
        bundled_parts.append(f"/* --- {rel} --- */\n{c}\n")
    bundled_parts.append("})();\n")
    bundle_js = '\n'.join(bundled_parts)
    check_balanced_delimiters('dist/bundle.js', bundle_js)

    with open(os.path.join(DIST_DIR, 'bundle.js'), 'w', encoding='utf-8') as f:
        f.write(bundle_js)

    verify_and_sync_car_assets()
    print(f"BUILD OK: Verified {len(order)} ES modules + CSS ({len(css_code)} bytes) -> dist/bundle.js ({len(bundle_js)} bytes)")


if __name__ == '__main__':
    main()
