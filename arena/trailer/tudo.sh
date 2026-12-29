#!/bin/bash
# Renderiza todos os planos do filme, em 3 filas. Uso: ./tudo.sh fila (1, 2 ou 3)
cd "$(dirname "$0")"; m(){ echo "$2" | tr ' ' '\n' | sed "s/^/$1./" | paste -sd,; }
case $1 in
1) node render.mjs gelo.a,$(m antes "a b c"),$(m fim "a b c");;
2) node render.mjs $(m antes "d e f g h i j"),$(m duelo "a b c d e f g");;
3) node render.mjs $(m duelo "h i j k l"),$(m mundos "palma1 palma2 maki yuuta kashimo inumaki geto nanami higuruma ishigori dagon toji gakuganji hakari junpei momo mai yuki hazenoki panda uraume choso hana"),$(m fim "d e")
   node render.mjs fim.t --w 760 --h 1080; node render.mjs $(for i in $(seq -w 1 41); do echo elenco.c$i; done | paste -sd,) --w 360 --h 540;;
esac
