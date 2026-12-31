# Sigillum Noctis

**Teken een sigil op je telefoon en laat hem gloeiend verschijnen op het grote scherm.**
Een oude heksensite voor een oud-en-nieuwfeest.

<p align="center">
  <a href="https://roman-james.github.io/Sigillum-Noctis/"><img src="docs/knop-gast.png" width="300" alt="Stuur je sigil in"></a>
  <a href="https://roman-james.github.io/Sigillum-Noctis/scherm.html"><img src="docs/knop-scherm.png" width="300" alt="Open het scherm"></a>
</p>

![Het scherm met twaalf gloeiende sigils en een QR-code](docs/scherm.jpg)

## Zo werkt het

1. Open **het scherm** op de laptop die aan de beamer hangt en klik op *Open de poort*.
2. Gasten scannen de **QR-code** met hun telefoon.
3. Ze tekenen een sigil, of maken een foto van hun sigil op papier, en vullen hun naam in.
4. Een paar seconden later verschijnt hij op het scherm.

## Op de telefoon

![Drie schermen: beginpagina, tekenen en de voorspelling na het insturen](docs/telefoon.jpg)

- Zelf tekenen in acht kleuren, vrij, gespiegeld of in een cirkel
- Een foto of screenshot insturen, die verandert in gloeiende lijnen
- Na het insturen een voorspelling, je sigil laten opgloeien op het scherm, en hem bewaren of delen

## Op het scherm

| Toets | Wat hij doet |
|:---:|---|
| <kbd>spatie</kbd> | Menu openen en sluiten |
| <kbd>F</kbd> | Volledig scherm |
| <kbd>M</kbd> | Geluid aan of uit |
| <kbd>←</kbd> <kbd>→</kbd> | Een sigil groot bekijken en bladeren. Klikken kan ook |
| <kbd>Esc</kbd> | Terug |
| <kbd>Delete</kbd> twee keer | De sigil die groot openstaat weghalen |

| Eén sigil groot | Het menu |
|---|---|
| ![Eén sigil groot in beeld](docs/sigil.jpg) | ![Het menu met opties en alle sigils](docs/menu.jpg) |

In het menu kun je ook alle sigils downloaden, een poster maken en sigils weghalen. Dat kan op elke laptop die het scherm opent.

<details>
<summary><b>Zelf installeren</b></summary>

De site bestaat uit losse bestanden zonder bouwstap en draait op GitHub Pages. De sigils staan in een gratis Supabase-project.

1. Vervang in `database.sql` de tekst `KIES-EEN-CODE` door een eigen geheime code. Draai het bestand daarna in de SQL Editor van Supabase. Zet je code niet op GitHub.
2. Vul in `config.js` de naam, de project-URL en de publishable key in. Zonder die gegevens werkt de site als proef op één apparaat.
3. Open het scherm één keer als `scherm.html#jouw-code`. Die laptop onthoudt de code en mag altijd sigils weghalen. Andere laptops mogen dat ook zolang de rij `elke-laptop` in de tabel `beheer` staat.

| Bestand | Wat |
|---|---|
| `index.html`, `telefoon.js` | De pagina voor gasten |
| `scherm.html`, `scherm.js` | Het scherm voor de beamer |
| `achtergrond.js`, `stijl.css` | De bewegende achtergrond en de vormgeving |
| `spreuken.js` | De voorspellingen |
| `geluid.js` | Het geluid |
| `database.sql` | De tabellen en functies in Supabase |

</details>

<sub>Lettertypes: Almendra en Jacquard 24 (OFL). QR-code: qrcode-generator van Kazuhiko Arase (MIT).</sub>
