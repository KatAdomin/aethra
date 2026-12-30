#!/bin/bash
# Junta quadros e trilha no MP4. Antes: cantor.py, grava.mjs, render.sh, trilha.py. Uso: filme.sh [saida.mp4]
cd "$(dirname "$0")"; D=../../dist/tv; mkdir -p $D/quadros
if [ -z "$SO_MP4" ]; then P=${PROCS:-4}; Q=$((3552 / P)); for i in $(seq 0 $((P - 1))); do node comp.mjs --from $((i * Q)) --to $(((i + 1) * Q)) & done; wait; fi
ffmpeg -y -hide_banner -loglevel error -framerate 24 -i $D/quadros/%05d.jpg -i $D/trilha.wav -c:v libx264 -preset slow -crf ${CRF:-19} -maxrate 14M -bufsize 28M -pix_fmt yuv420p -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -shortest "${1:-$D/kaisen-x-lancamento.mp4}"
