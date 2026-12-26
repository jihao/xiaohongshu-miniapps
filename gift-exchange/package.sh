#!/bin/sh
# 在本目录的 web/ 内从零创建离线包，不扫描调试页所在的父目录。
set -eu
cd "$(dirname "$0")"
node test.cjs
cd web
export COPYFILE_DISABLE=1
temp=$(mktemp -d ../package.XXXXXX)
output="$temp/gift-exchange.zip"
trap 'rm -f "$output"; rmdir "$temp"' EXIT
zip -Xq "$output" index.html mini_tool.json game.js main.js collection.js platform.js \
  game.css chapters.css collection.css art/*.png art/*.webp art/*.svg
unzip -tq "$output"
mv "$output" ../gift-exchange.zip
wc -c ../gift-exchange.zip
