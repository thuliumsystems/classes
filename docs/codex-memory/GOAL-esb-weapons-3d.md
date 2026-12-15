# GOAL: módulos 3D de field strip para o Weapons Lane do ESB

Objetivo: para cada arma desmontável do Weapons Lane, um módulo no ESB Trainer (`esb/trainer/`) com o mesmo padrão do M240B: modelo 3D procedural com grupos `part_*`, ordem de desmontagem vinda de fonte PÚBLICA, módulo 2D de ordem, textos parafraseados.

## Regras
- Fonte só de publicação com distribuição pública (FM/TC/TM "Approved for public release"). Nunca usar o TM 9-1005-313-10 (Distribution C) nem copiar texto/figuras de manuais restritos. PDFs restritos ficam em `esb/` ignorados pelo git.
- Cada passo carrega `source` (publicação + parágrafo). Sem fonte confirmada, o módulo fica marcado "verificar".
- Seguir o padrão do M240B: `models/<arma>.js` (build() -> {root}), `data/modules/<arma>-fieldstrip.json`, `<arma>-order.json`, entradas no `catalog.json`; prompts começam com "Remove" (a remontagem troca por "Install").
- Prompt e timer ficam FORA do canvas (já feito).
- Subir o rodapé (regra de versão) e o doc de continuidade a cada entrega.

## Armas (slideshow, Weapons Lane) e fonte candidata
| Arma | Desmontável | Fonte pública candidata | Estado |
|---|---|---|---|
| M240B | sim | FM 3-22.68 par. 3-7 | FEITO (3D + 2D) |
| M249 | sim | FM 3-22.68 cap. 2, par. 2-6 | FEITO (3D + 2D) |
| M17/M18 | sim | TM 9-1005-470-23&P tem Distribution C (restrito); TC 3-23.35 (público) cobre só a M9 | BLOQUEADO: precisa de fonte pública do M17 (ou usar o que o slideshow tem, marcado verificar) |
| M320 | só DNS | TM 3-22.31 (2010, público), Apêndice C | FEITO só 2D: a fonte pública descreve apenas limpar + retirar o DNS, sem field strip |
| M4/M16A4 | sim | TM 9-1005-319-23&P (público), paras 2-12/2-13 | FEITO só 2D. 3D pendente: peças aninhadas (carrier dentro do upper) exigem suporte do viewer; passos de separar receivers vêm do guia de bolso, marcar verificar |
| M2 .50 | headspace/timing | FM 3-22.65 — fonte ainda não localizada | a pesquisar |
| AT4, M67, Claymore | não (sem field strip) | só quiz/2D de emprego | fora do 3D |

## Critério de pronto (por arma)
1. Ordem confere com a fonte citada (parágrafo no `source`).
2. 3D: desmonta e remonta na ordem, 0 erros, deriva ~0, sem sobreposição na bandeja.
3. 2D: concluir na ordem dá 0 erros.
4. Testado em viewport estreito (HUD fora do canvas).
5. Publicado e conferido no ar.
