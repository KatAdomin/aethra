#!/bin/bash
# render.sh [processos]: desenha todos os planos em 1920×1080 (dist/tv/planos). Um plano pronto ganha um arquivo .ok e não é refeito.
cd "$(dirname "$0")/.."; export O=../dist/tv/planos; mkdir -p $O
um(){ IFS=: read p n w h <<< "$1"; [ -f $O/$p.ok ] && exit; node render.mjs $p --w ${w:-1920} --h ${h:-1080} --n ${n:-4} --out $O | tee $O/$p.log; grep -q "s/quadro" $O/$p.log && ! grep -q "FALHOU\|ERRO" $O/$p.log && touch $O/$p.ok; }; export -f um
Z=$(seq -f "zap.c%02g:3" 41); M=$(seq -f "mur.c%02g:2:400:226" 41)
printf '%s\n' casa.a:4 sofa.a vinheta.a jornal.a jornal.b jornal.c tempo.a tempo.b sofa.b cozinha.a cozinha.b cozinha.c tribunal.a tribunal.b tribunal.c vendas.a vendas.b sofa.c massinha.a natureza.a novela.a novela.b novela.c novela.d1 novela.d2 novela.d3 karaoke.a ginastica.a auditorio.a auditorio.b auditorio.c briga.a briga.b briga.c vazio.a fim.b:3 fim.c mvp.a $Z $M | xargs -P ${1:-4} -I{} bash -c 'um {}'; um fim.a:4
