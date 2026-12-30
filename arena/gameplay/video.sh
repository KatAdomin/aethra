#!/bin/bash
# Junta os quadros montados com o som. Uso: ./video.sh
cd "$(dirname "$0")/../dist/gameplay"; FF=${FFMPEG:-$(command -v ffmpeg)}
$FF -hide_banner -loglevel error -y -framerate 60 -i quadros/%05d.jpg -i trilha.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset ${PRESET:-medium} -crf ${CRF:-22} -maxrate 9M -bufsize 18M -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "volume=-1.2dB,aresample=192000,alimiter=limit=0.72:level=0:attack=2:release=60,aresample=48000" -c:a aac -b:a 320k -shortest -movflags +faststart kaisen-x-gameplay.mp4 && ls -lh kaisen-x-gameplay.mp4
