#!/bin/bash
# غيّر اسم التطبيق في كل مكان: ./rename.sh "الاسم الجديد"
NEW="$1"
if [ -z "$NEW" ]; then echo "usage: ./rename.sh NAME"; exit 1; fi
cd "$(dirname "$0")"
python3 - "$NEW" <<'PY'
import sys, re, io
new = sys.argv[1]
def sub(path, pattern, repl):
    s = io.open(path, encoding='utf-8').read()
    s2 = re.sub(pattern, repl, s, count=1)
    if s2 == s:
        print('!! لم يتغير:', path)
    io.open(path, 'w', encoding='utf-8').write(s2)
sub('res/values/strings.xml', r'<string name="app_name">[^<]*</string>', '<string name="app_name">%s</string>' % new)
sub('assets/brand.js', r"window\.APP_NAME = '[^']*'", "window.APP_NAME = '%s'" % new)
sub('assets/index.html', r'<h1 id="appName">[^<]*</h1>', '<h1 id="appName">%s</h1>' % new)
sub('assets/index.html', r'<title>[^<]*</title>', '<title>%s</title>' % new)
sub('site/index.html', r"window\.APP_NAME = '[^']*'", "window.APP_NAME = '%s'" % new)
sub('site/index.html', r'<h1 id="appName">[^<]*</h1>', '<h1 id="appName">%s</h1>' % new)
print('الاسم الجديد:', new, '— بعد كده شغّل ./build.sh')
PY
