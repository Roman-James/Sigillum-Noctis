# Sigillum Noctis

Een oude heksensite voor op de beamer. Gasten tekenen een sigil, sturen hem in met hun telefoon, en hij verschijnt gloeiend op het scherm.

- `index.html`: de pagina voor telefoons. Zelf tekenen, een foto maken, of een foto of screenshot kiezen.
- `scherm.html`: het scherm voor de beamer. De QR-code wijst vanzelf naar het adres waar de site staat.

## Op het scherm

| Toets | Wat |
|---|---|
| Esc | menu: geluid, achtergrond, beeldbuis, QR-code, downloaden, poster, weghalen |
| F | volledig scherm |
| M | geluid aan of uit |
| klik op een sigil, of ← → | sigil groot en bladeren |
| Delete, twee keer | deze sigil weghalen |

## Instellen

1. Vervang in `database.sql` de tekst `KIES-EEN-CODE` door een geheime code en draai het bestand in de SQL Editor van een Supabase-project. Zet die code niet op GitHub. Open het scherm daarna één keer als `scherm.html#jouw-code`: die laptop onthoudt het en mag sigils weghalen.
2. Vul in `config.js` de naam, de project-URL en de publishable key in. Zonder die gegevens draait de site in een proefstand op één apparaat.

Er is geen bouwstap. Lettertypes: Almendra en Jacquard 24 (OFL). QR-code: qrcode-generator van Kazuhiko Arase (MIT).
