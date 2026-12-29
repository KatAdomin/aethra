#!/bin/bash
# ver.sh "plano:q1,q2 plano:q3" [largura] [amostras]: quadros soltos, em 4 processos, numa folha só.
cd "$(dirname "$0")"; O=../dist/trailer/prova; A=($1); for k in 0 1 2 3; do (for ((i=k;i<${#A[@]};i+=4)); do p=${A[$i]%%:*}; q=${A[$i]##*:}; echo "$p@$q"; done | sort -t@ -k2 | awk -F@ '{if($2!=a){if(a)print b" "a;a=$2;b=$1}else b=b","$1}END{if(a)print b" "a}' | while read p q; do timeout 110 node render.mjs $p --at $q --w ${2:-640} --n ${3:-2} --out $O 2>&1 | grep -A3 FALHOU; done; true) & done; wait; python3 folha.py $1
