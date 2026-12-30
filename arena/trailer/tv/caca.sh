#!/bin/bash
# caca.sh: três filas de partidas simuladas, uma por modo/personagem; resultados em dist/tv/caca
cd "$(dirname "$0")"; C=../../dist/tv/caca; mkdir -p $C; q(){ echo "{\"mode\":\"$1\",\"map\":\"$2\",\"hero\":\"character$3\",\"seed\":$4}"; }; S=${1:-70}
node caca.mjs $C/1$S.json 80 "$(q capture map03 20 $S)" "$(q capture map03 34 $((S+1)))" "$(q capture map03 31 $((S+2)))" "$(q escort map02 02 $S)" "$(q escort map02 28 $((S+1)))" > $C/1$S.txt 2>&1 &
node caca.mjs $C/2$S.json 80 "$(q escort map02 24 $((S+2)))" "$(q altar map04 01 $S)" "$(q altar map04 16 $((S+1)))" "$(q altar map04 05 $((S+2)))" "$(q zones map01 12 $S)" > $C/2$S.txt 2>&1 &
node caca.mjs $C/3$S.json 80 "$(q zones map01 40 $((S+1)))" "$(q zones map01 04 $((S+2)))" "$(q elimination map04 18 $S)" "$(q elimination map01 06 $((S+1)))" "$(q rounds map03 26 $((S+2)))" "$(q rounds map02 41 $S)" > $C/3$S.txt 2>&1 &
wait
