#!/bin/sh
set -eu
cd "$(dirname "$0")"
zip -X -q -FS ../ten-cases.zip case-0[2-9].png case-1[01].png
zip -X -q -FS ../cases-12-20.zip case-1[2-9].png case-20.png
unzip -t ../ten-cases.zip
unzip -t ../cases-12-20.zip
