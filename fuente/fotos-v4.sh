#!/bin/zsh
# Prepara las 14 fotos de la V4 (23-dic-2026), hechas con las telas de la primera colección.
# Las originales están en iCloud: RUMBO/Negocio_mama/v4-2026-12-23/paquete-recibido.
# id, archivo y recorte (x y w h). Los recortes quitan el logo «Caná Atelier» rojo que
# llevan las fotos 01 a 08 (la web usa el logo en ocre). La 01 es un montaje de cinco
# manteles: se parte en cinco y los nombres van como texto en la web.
D="$HOME/Library/Mobile Documents/com~apple~CloudDocs/RUMBO/Negocio_mama/v4-2026-12-23/paquete-recibido"
O="$HOME/Developer/cana-web/img/v4"
mkdir -p "$O"
while read -r id src crop; do
  [[ -z "$id" || "$id" == \#* ]] && continue
  args=(-quiet -q 80 -m 6 -metadata none)
  [[ -n "$crop" ]] && args+=(-crop ${=crop})
  w=$(sips -g pixelWidth "$D/$src" | awk '/pixelWidth/{print $2}')
  [[ -n "$crop" ]] && w=${${=crop}[3]}
  (( w > 1400 )) && args+=(-resize 1400 0)
  cwebp $args "$D/$src" -o "$O/$id.webp" || echo "FALLO $id"
done <<'LISTA'
c-mantel-monos Cana_Atelier_01.jpg 0 0 560 436
c-mantel-rayas-ocre Cana_Atelier_01.jpg 985 0 551 436
c-mantel-espiga Cana_Atelier_01.jpg 0 516 512 434
c-mantel-rayas-azules Cana_Atelier_01.jpg 527 516 485 434
c-mantel-lodden Cana_Atelier_01.jpg 1029 516 507 434
c-individuales-coleccion Cana_Atelier_02.jpg 0 235 1536 789
c-individuales-rectos Cana_Atelier_03.jpg 0 128 1536 896
c-mantel-flores-salvia Cana_Atelier_04.jpg 0 150 1536 874
c-individual-monos Cana_Atelier_05.jpg 0 160 1536 864
c-servilleta-verde Cana_Atelier_06.jpg 0 150 1536 874
c-mantel-monos-salvia Cana_Atelier_07.jpg 0 128 1536 896
c-servilleta-rayas Cana_Atelier_08.jpg 0 145 1536 879
c-mar-rayas-azules Cana_Atelier_09.jpg
c-mar-rayas-ocre Cana_Atelier_10.jpg
c-mar-espiga Cana_Atelier_11.jpg
c-mar-playa Cana_Atelier_12.jpg
c-mar-flores-atardecer Cana_Atelier_13.jpg
c-mar-monos-atardecer Cana_Atelier_14.jpg
LISTA
