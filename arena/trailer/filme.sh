#!/bin/bash
cd "$(dirname "$0")/../dist/trailer"; FF=${FFMPEG:-$(command -v ffmpeg)}
$FF -hide_banner -loglevel error -y -framerate 24 -i quadros/%05d.jpg -i trilha.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset ${PRESET:-medium} -crf ${CRF:-23} -tune film -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "volume=-1.2dB,aresample=192000,alimiter=limit=0.72:level=0:attack=2:release=60,aresample=48000" -c:a aac -b:a 320k -shortest -movflags +faststart kaisen-x.mp4 && ls -lh kaisen-x.mp4
