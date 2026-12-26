# Prova independent de càmera i QR (0.1.0)

Puja els fitxers descomprimits a l'arrel del repositori GitHub. Settings > Pages > Deploy from a branch > main > /(root) > Save. Obre el web HTTPS publicat, no la vista de codi de GitHub. No hi ha cap connexió a Apps Script ni dades institucionals. No utilitzis QR o fotos sensibles en aquesta prova.

## Motor QR

S'intenta utilitzar BarcodeDetector, si el navegador admet QR. En cas contrari es busca `jsQR.js` local. El ZIP no inclou aquesta biblioteca de tercers: no ha estat possible recuperar-la durant la preparació. Pots obtenir-la de https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.js i desar-la amb el nom exacte `jsQR.js` al mateix directori. També pots extreure el JavaScript de la teva biblioteca existent BibliotecaEscanerQR.html (sense les etiquetes script). Si la redistribueixes, inclou la llicència Apache 2.0 i els avisos originals de https://github.com/cozmo/jsQR. No es carrega cap CDN en temps d'execució.

## Proves

1. Activa càmera, concedeix permís i comprova vídeo.
2. Prem Escanejar QR automàticament i enfoca un QR fictici. El resultat ha d'aparèixer sense disparador; la càmera s'atura.
3. Torna a activar càmera, prem Capturar fotografia i comprova la previsualització.
4. Prova separadament el selector natiu i la galeria.
5. Envia el diagnòstic i els resultats (no fotos ni codis reals).

El codi no obre enllaços QR ni puja imatges. GitHub serveix els fitxers estàtics i pot registrar metadades de visita. La integració amb l'inventari queda fora d'aquesta prova.
