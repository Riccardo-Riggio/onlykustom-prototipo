<?php
/*
 * OnlyKustom: configurazione.
 * Copia questo file in app/config.php e compila i valori. app/config.php NON va nel repository.
 * Le voci con DA INSERIRE sono i segnaposto che mancano (Aruba, Stripe, dati aziendali).
 */
return [
    // Indirizzo pubblico del sito, senza barra finale
    'url' => 'https://www.onlykustom.it',

    // true solo in prova: mostra gli errori PHP a schermo
    'debug' => false,

    // false = pagine con noindex (finché il sito non è pubblicato davvero)
    'indicizza' => false,

    // Database MySQL Aruba (pannello Aruba > Hosting Linux > Database MySQL)
    'db' => [
        'host' => 'DA INSERIRE',          // per esempio 31.11.39.xx oppure localhost
        'nome' => 'DA INSERIRE',          // per esempio Sql1234567_1
        'utente' => 'DA INSERIRE',
        'password' => 'DA INSERIRE',
    ],

    // Email: caselle Aruba, inviate via SMTP autenticato
    'email' => [
        'smtp_host' => 'smtps.aruba.it',
        'smtp_porta' => 465,              // SSL
        'smtp_utente' => 'DA INSERIRE',   // per esempio noreply@onlykustom.it
        'smtp_password' => 'DA INSERIRE',
        'mittente' => 'noreply@onlykustom.it',
        'nome_mittente' => 'OnlyKustom',
        // chi riceve gli avvisi dei nuovi annunci da approvare
        'proprietario' => 'DA INSERIRE',
    ],

    // Stripe: chiavi di TEST finché non si decide di andare online (dashboard.stripe.com > Sviluppatori > Chiavi API)
    'stripe' => [
        'chiave_segreta' => 'sk_test_DA_INSERIRE',
        'segreto_webhook' => 'whsec_DA_INSERIRE', // Sviluppatori > Webhook > endpoint https://www.onlykustom.it/api/stripe/webhook
        'simula' => false, // true SOLO per provare in locale senza Stripe: mai sul sito online
    ],

    // Tariffe (centesimi). La prima settimana è in regalo: 2 pagate = 3 online, 4 pagate = 5 online.
    'tariffe' => [
        21 => ['importo' => 999,  'etichetta' => '3 settimane'],
        35 => ['importo' => 1499, 'etichetta' => '5 settimane'],
    ],

    // Chiave per lanciare il cron dall'esterno (Aruba > Pannello > Cron/Attività pianificate)
    'chiave_cron' => 'DA_INSERIRE_STRINGA_LUNGA_CASUALE',

    // Caratteri dei titoli: kit Adobe Fonts con licenza web del cliente (Univers Next Pro Condensed).
    // Vuoto = si usa Mona Sans ospitato sul sito.
    'adobe_kit' => '', // per esempio 'lkm6xrv' (solo con licenza web per onlykustom.it)

    // Dati aziendali e legali (footer, note legali, email)
    'azienda' => [
        'ragione_sociale' => 'DA INSERIRE',
        'sede' => 'DA INSERIRE',
        'piva' => '00000000000',
        'email' => 'DA INSERIRE',
        'pec' => 'DA INSERIRE',
        'contatto_dsa' => 'DA INSERIRE',
    ],
];
