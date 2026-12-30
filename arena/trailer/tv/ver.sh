#!/bin/bash
# ver.sh "plano:q1,q2 plano:q3" [largura] [amostras]: quadros soltos em 16:9, 4 processos, tudo numa folha.
cd "$(dirname "$0")/.."; O=../dist/tv/prova; W=${2:-640}; A=($1); rm -f $O/folha.jpg
for k in 0 1 2 3; do (for ((i=k;i<${#A[@]};i+=4)); do p=${A[$i]%%:*}; q=${A[$i]##*:}; rm -rf $O/$p; timeout 170 node render.mjs $p --at $q --w $W --h $((W*9/16)) --n ${3:-2} --out $O 2>&1 | grep -v "quadros, montou"; done; true) & done; wait; python3 folha.py --o $O $1
