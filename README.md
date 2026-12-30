# Sigillum Noctis

Een oude heksensite voor op de beamer. Gasten tekenen een sigil, sturen hem in met hun telefoon, en hij verschijnt gloeiend op het scherm.

- `index.html`: de pagina voor telefoons. Zelf tekenen, een foto maken, of een foto of screenshot kiezen.
- `scherm.html`: het scherm voor de beamer. De QR-code wijst vanzelf naar het adres waar de site staat.

## Op het scherm

| Toets | Wat |
|---|---|
| klik op een sigil, of ← → | fullscreen en bladeren |
| Esc | terug |
| Delete, twee keer | deze sigil weghalen |
| B, of de onzichtbare knop linksonder | beheer: geheime code, weghalen, alles downloaden, geluid |

## Instellen

1. Vervang in `database.sql` de tekst `KIES-EEN-CODE` door een geheime code en draai het bestand in de SQL Editor van een Supabase-project. Zet die code niet op GitHub.
2. Vul in `config.js` de naam, de project-URL en de publishable key in. Zonder die gegevens draait de site in een proefstand op één apparaat.

Er is geen bouwstap. Lettertype: Almendra (OFL). QR-code: qrcode-generator van Kazuhiko Arase (MIT).
