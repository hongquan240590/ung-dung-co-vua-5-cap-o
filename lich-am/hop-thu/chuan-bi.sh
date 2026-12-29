#!/bin/bash
# Chép thuật toán lịch từ app sang; có tham số thì gom bộ mã để đưa lên Netlify vào thư mục đó
set -euo pipefail; cd "$(dirname "$0")"
{ sed '/^if (typeof module/d' ../lunar.js; echo 'export default Lunar;'; } > lib/lunar.mjs
[ $# = 0 ] || { mkdir -p "$1"; cp -r package.json package-lock.json netlify.toml netlify lib public "$1"/; }
