# OnlyKustom, sito vero

Sito in PHP 8 + MySQL per l'hosting Linux di Aruba, con la stessa grafica del prototipo (`../index.html`). Pagamenti con Stripe Checkout, email dalle caselle Aruba, attività pianificate con il cron di Aruba.

## Come è fatto

- `index.php` riceve tutti gli indirizzi (`.htaccess`). Il server scrive titolo, descrizione, Open Graph, dati strutturati e i dati degli annunci; la pagina la disegna `assets/app.js`, cioè il codice del prototipo collegato al database. I link interni non ricaricano la pagina, come nel prototipo, quindi l'apertura con la ruota alata compare solo alla prima pagina aperta.
- `app/`: configurazione, database, annunci, foto, email, Stripe, pannello, cron. Non è raggiungibile dal web.
- `assets/`: CSS e JavaScript del prototipo, caratteri ospitati sul sito (Geist, Geist Mono, Mona Sans; niente Google Fonts).
- `uploads/`: foto caricate, salvate in WebP in due misure (1600 e 600 px).
- `install/`: tabelle, i 31 annunci del sito attuale con le foto, da cancellare dopo l'installazione.

Indirizzi: `/`, `/moto`, `/moto/031-scrambler-bmw`, `/vendi`, `/pubblica`, `/domande`, `/accedi`, `/account`, `/account/modifica/031`, `/legale`, `/admin`, `/admin/approva`, `/admin/nuovo`, `/admin/segnalazioni`. I vecchi indirizzi WordPress (`/rtcl_listing/slug/`, `/listings/`, `/listing-form/`, `/my-account/`) portano alle pagine nuove con un redirect 301.

## Regole applicate

- Per vendere serve un account (passaggio 1 del modulo). Chi compra non si registra.
- Ogni annuncio arriva al proprietario per email e va online solo quando lo approva da `/admin/approva`.
- Pagamento: all'invio l'importo è solo bloccato sulla carta (Stripe, `capture_method=manual`); all'approvazione viene addebitato, al rifiuto il blocco si annulla. Stripe tiene il blocco 7 giorni: dal 5° giorno il cron ricorda al proprietario gli annunci in attesa. Se il blocco scade, chi vende riceve un'email e ripete il pagamento dall'area personale.
- Tariffe: 9,99 € per 3 settimane e 14,99 € per 5 settimane (la prima settimana è in regalo). Rinnovo dall'area personale, addebitato subito.
- Contatto solo per telefono: il numero arriva dal server al clic su "Mostra il numero" e non è scritto nella pagina. Nessun messaggio dal sito.
- Campi dell'annuncio come sul sito attuale: titolo, categoria (Moto custom), prezzo, marca, modello, anno di immatricolazione, cilindrata (cc), chilometraggio (km), stile della moto, provincia, regione, descrizione, foto, telefono, venditore. Gli elenchi di marche, stili e regioni sono copiati dai filtri di onlykustom.it. I 31 annunci importati hanno esattamente i dati di oggi: titolo, prezzo, regione, descrizione, foto, venditore e telefono; i campi vuoti sul sito attuale restano vuoti.
- Modifiche del venditore online subito (come diceva il prototipo).
- Annunci importati: online senza scadenza, come oggi.

## Messa online su Aruba (quando Riccardo dà l'ok)

1. Nel pannello Aruba: hosting Linux con PHP 8.x, un database MySQL, una casella email (per esempio noreply@onlykustom.it).
2. Copia `app/config.example.php` in `app/config.php` e compila i valori: database, SMTP Aruba (`smtps.aruba.it`, porta 465), email del proprietario, chiavi Stripe di test, una chiave lunga casuale per cron e installazione, dati aziendali.
3. Carica via FTP il contenuto della cartella `sito/` nella cartella del dominio.
4. Apri `https://www.onlykustom.it/installa?chiave=LA_CHIAVE`: crea le tabelle, chiede email e password del proprietario, importa i 31 annunci (a blocchi, la pagina si ricarica da sola). Poi cancella la cartella `install/`.
5. Stripe (modalità test): Sviluppatori > Webhook > aggiungi l'endpoint `https://www.onlykustom.it/api/stripe/webhook` con gli eventi `checkout.session.completed`, `checkout.session.expired`, `payment_intent.canceled`; copia il segreto `whsec_…` in `config.php`.
6. Cron Aruba: ogni ora `https://www.onlykustom.it/cron?chiave=LA_CHIAVE`.
7. Prova tutto con le carte di test Stripe (4242 4242 4242 4242). Quando è tutto a posto: chiavi Stripe live e `'indicizza' => true`.

Il venditore attuale (Pasquale Bizzarri) viene importato con l'email provvisoria `venditore-importato@onlykustom.it`: va sostituita con la sua email vera nel database, poi lui sceglie la password con "Password dimenticata?".

## Prova in locale

```
cd sito
cp app/config.example.php app/config.php   # database locale, 'simula' => true, 'registro' => '/tmp/ok-email.log' in 'email'
php -S localhost:8080 cli/server-locale.php
```

Con `'simula' => true` i pagamenti Stripe sono finti (mai sul sito online) e con `'registro'` le email finiscono in un file invece di partire.

## Da inserire (segnaposto)

- Dati aziendali: ragione sociale, sede, partita IVA, email, PEC, punto di contatto DSA (`config.php`, compaiono nel footer e nelle note legali).
- Testi legali: condizioni, segnalazioni e rimozioni, privacy, cookie, dichiarazione di accessibilità (`/legale`, oggi solo la struttura).
- Piano e accessi Aruba (database, FTP, casella email, cron).
- Account Stripe del cliente (chiavi test e poi live, webhook).
- Licenza web di Univers Next Pro Condensed: con la licenza si mette il kit Adobe in `adobe_kit`; senza, i titoli usano Mona Sans.
- Email vera del venditore attuale.
