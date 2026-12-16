#!/bin/zsh
# Prepara las fotos de la V3 desde el paquete de Caná (Descargas, 16-dic-2026):
# id, archivo del paquete y recorte (x y w h). mesa-3d.webp es una captura de la mesa 3D.
# recorte (x y w h) opcional, máx. 1400 px de ancho, WebP calidad 80.
D=/Users/jorgediegogarcia/Downloads/Cana_Atelier_V3_Todo_para_Jorge
O=/Users/jorgediegogarcia/Developer/cana-web/img/v3
mkdir -p $O
while read -r id src crop; do
  [[ -z "$id" || "$id" == \#* ]] && continue
  args=(-quiet -q 80 -m 6 -metadata none)
  [[ -n "$crop" ]] && args+=(-crop ${=crop})
  w=$(sips -g pixelWidth "$D/$src" | awk '/pixelWidth/{print $2}')
  [[ -n "$crop" ]] && w=${${=crop}[3]}
  (( w > 1400 )) && args+=(-resize 1400 0)
  cwebp $args "$D/$src" -o "$O/$id.webp" || echo "FALLO $id"
done <<'LISTA'
h-hortensias 01_Historia/01_V26_p02_img24.jpg 0 0 356 243
h-lino-rayas 01_Historia/01_V26_p02_img24.jpg 365 0 356 243
h-remate 01_Historia/01_V26_p02_img24.jpg 365 251 172 244
h-terracota-rayas 01_Historia/01_V26_p02_img24.jpg 545 251 176 244
h-otono 01_Historia/02_V26_p02_img26.jpg 0 0 534 420
h-toscana 01_Historia/03_V26_p02_img28.jpg
t-aprobada 02_Tejidos/00_Nueva_aprobada.jpg
t-anillas 02_Tejidos/01_V26_p10_img69.jpg
t-trio 02_Tejidos/02_V26_p10_img70.jpg
t-remallado-ocre 02_Tejidos/03_V26_p07_img54.jpg 20 115 737 453
m-rosa 03_Manteleria/02_V26_p05_img42.jpg 0 185 878 575
m-salvia-cenital 03_Manteleria/03_V26_p05_img43.jpg
m-terracota 03_Manteleria/05_V26_p10_img66.jpg
m-agua 03_Manteleria/06_V26_p10_img67.jpg
a-etiqueta-rayas 04_Acabados/03_V26_p07_img55.jpg 25 25 950 515
a-etiqueta 04_Acabados/05_V26_p04_img40.jpg 0 0 756 1024
a-bordado 04_Acabados/05_V26_p04_img40.jpg 780 0 756 1024
a-taller-telas 04_Acabados/04_V26_p07_img56.jpg 40 30 480 600
a-taller-coser 04_Acabados/04_V26_p07_img56.jpg 560 30 480 600
a-taller-pruebas 04_Acabados/04_V26_p07_img56.jpg 1075 125 480 545
kb-coleccion 05_Key_Biscayne/01_V7_p03_img7.jpg
kb-blanca-azul 05_Key_Biscayne/02_V7_p04_img10.jpg
kb-flecos-azul 05_Key_Biscayne/03_V7_p04_img11.jpg
kb-raya-azul 05_Key_Biscayne/04_V7_p04_img12.jpg
kb-enrollada-azul 05_Key_Biscayne/05_V7_p04_img13.jpg
kb-terracota 05_Key_Biscayne/06_V7_p05_img15.jpg
kb-azul 05_Key_Biscayne/07_V7_p05_img16.jpg
kb-salvia 05_Key_Biscayne/08_V7_p05_img17.jpg
kb-coral-piscina 05_Key_Biscayne/09_V7_p06_img19.jpg
kb-amarillas 05_Key_Biscayne/10_V7_p07_img21.jpg
kb-pareo 05_Key_Biscayne/11_V7_p08_img57.jpg
kb-coctel 05_Key_Biscayne/12_V7_p09_img63.jpg
kb-barco 05_Key_Biscayne/13_V7_p10_img66.jpg
kb-ocean-club 05_Key_Biscayne/15_V7_p12_img28.jpg
kb-casa-silva 05_Key_Biscayne/16_V7_p14_img32.jpg
kb-the-cleat 05_Key_Biscayne/17_V7_p14_img33.jpg
kb-kazumi-mantel 05_Key_Biscayne/18_V7_p15_img35.jpg
kb-kazumi-individual 05_Key_Biscayne/19_V7_p15_img36.jpg
p-aprobada 06_Packaging/00_Nueva_aprobada.jpg
p-etiquetas 06_Packaging/01_V6_p01_img4.jpg
p-tags-olivo 06_Packaging/02_V6_p02_img6.jpg 520 40 740 740
p-tags-palmera 06_Packaging/03_V6_p03_img8.jpg 520 40 740 740
p-pegatinas 06_Packaging/04_V6_p05_img30.jpg 0 232 1536 546
p-bolsas 06_Packaging/06_V6_p07_img43.jpg 445 10 700 700
p-tarjeta 06_Packaging/07_V6_p08_img49.jpg 0 0 1536 727
pr-hotel 07_Profesionales/01_V26_p13_img76.jpg 30 165 735 540
pr-restaurante 07_Profesionales/01_V26_p13_img76.jpg 800 160 655 548
pr-interioristas 07_Profesionales/02_V26_p13_img77.jpg 28 22 730 545
pr-eventos 07_Profesionales/02_V26_p13_img77.jpg 803 22 735 545
pr-amarillo 07_Profesionales/03_V26_p13_img78.jpg 20 20 1084 804
LISTA
