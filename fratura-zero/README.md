# Fratura Zero

Hero shooter 3D original em terceira pessoa para navegador (PC e celular). **Fase 1 em andamento: ainda não é jogável.**

- `shared/`: simulação pura (movimento, colisão, heróis, arena), usada por cliente e servidor. Testada.
- `client/src/render/`: luz, céu, partículas, níveis gráficos e construtor de malhas. Ainda não testado no navegador.
- Faltam: desenho da arena, modelos dos heróis, câmera, controles, menus, áudio e servidor.

Testes: `npm test` (Node 18 ou mais novo).

Bibliotecas incluídas: Three.js 0.188 (MIT) e fontes Saira (OFL).
