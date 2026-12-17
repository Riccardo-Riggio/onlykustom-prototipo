<?php
/* OnlyKustom: azioni chiamate dalle pagine (fetch). Risposte JSON. */
declare(strict_types=1);

function api(string $p, string $metodo): never
{
    // webhook Stripe: niente sessione né CSRF, conta la firma
    if ($p === 'stripe/webhook' && $metodo === 'POST') api_webhook();

    if ($metodo !== 'POST') errore('Metodo non consentito.', 405);
    verifica_csrf();

    if (preg_match('#^telefono/(\d+)$#', $p, $m)) api_telefono((int)$m[1]);
    if (preg_match('#^visita/(\d+)$#', $p, $m)) api_visita((int)$m[1]);
    if (preg_match('#^segnala/(\d+)$#', $p, $m)) api_segnala((int)$m[1]);

    switch ($p) {
        case 'accedi': api_accedi();
        case 'esci': esci(); json(['ok' => true, 'csrf' => $_SESSION['csrf']]);
        case 'controlla-email': api_controlla_email();
        case 'password-dimenticata': api_password_dimenticata();
        case 'password-nuova': api_password_nuova();
        case 'me': api_me();
        case 'annunci': api_nuovo_annuncio();
    }
    if (preg_match('#^annunci/(\d+)/(modifica|rinnova|paga)$#', $p, $m)) {
        $u = utente() ?? errore('Accedi per continuare.', 401);
        $a = riga('SELECT * FROM annunci WHERE numero=? AND utente_id=?', [(int)$m[1], $u['id']]) ?? errore('Annuncio non trovato.', 404);
        if ($m[2] === 'modifica') api_modifica($a, false);
        if ($m[2] === 'rinnova') api_rinnova($a, $u);
        if ($m[2] === 'paga') api_paga($a, $u);
    }
    if (str_starts_with($p, 'admin/')) api_admin(substr($p, 6));
    errore('Indirizzo non trovato.', 404);
}

/* ---------- pubblico ---------- */

function api_telefono(int $n): never
{
    $a = riga("SELECT id, telefono FROM annunci WHERE numero=? AND stato='online'", [$n]) ?? errore('Annuncio non trovato.', 404);
    limite('tel', 60, 10);
    conta((int)$a['id'], 'telefono');
    json(['ok' => true, 'tel' => $a['telefono']]);
}

function api_visita(int $n): never
{
    $a = riga("SELECT id, utente_id FROM annunci WHERE numero=? AND stato='online'", [$n]);
    $u = utente();
    $bot = preg_match('/bot|crawl|spider|preview/i', $_SERVER['HTTP_USER_AGENT'] ?? '');
    avvia_sessione();
    $k = 'vis' . $n;
    if ($a && !$bot && empty($_SESSION[$k]) && !($u && ($u['id'] == $a['utente_id'] || $u['ruolo'] === 'admin'))) {
        $_SESSION[$k] = 1;
        conta((int)$a['id'], 'visite');
    }
    json(['ok' => true]);
}

function api_segnala(int $n): never
{
    $a = riga("SELECT id FROM annunci WHERE numero=? AND stato='online'", [$n]) ?? errore('Annuncio non trovato.', 404);
    $mot = campo('motivo', 500);
    $em = campo('email', 190);
    if (mb_strlen($mot) < 5) errore('Scrivi il motivo.', 422, ['motivo' => 'Scrivi il motivo.']);
    if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) errore('Email non valida.', 422, ['email' => 'Scrivi un indirizzo email valido.']);
    limite('seg', 5, 60);
    q('INSERT INTO segnalazioni (annuncio_id, motivo, email) VALUES (?,?,?)', [$a['id'], $mot, $em ?: null]);
    $to = cfg('email.proprietario');
    if ($to && !str_contains($to, 'DA INSERIRE')) invia_email($to, 'Segnalazione annuncio n. ' . pad3($n), "Motivo: $mot\nDa: " . ($em ?: 'utente anonimo') . "\n\n" . cfg('url') . '/admin/segnalazioni');
    json(['ok' => true]);
}

/* ---------- account ---------- */

function api_accedi(): never
{
    $em = mb_strtolower(campo('email', 190));
    $pw = (string)(input()['password'] ?? '');
    if (!filter_var($em, FILTER_VALIDATE_EMAIL)) errore('Scrivi un indirizzo email valido.', 422, ['email' => 'Scrivi un indirizzo email valido.']);
    limite('login', 10, 15);
    $u = riga('SELECT id, password_hash, ruolo FROM utenti WHERE email=?', [$em]);
    if (!$u || !password_verify($pw, $u['password_hash'])) errore('Email o password non corrette.', 401, ['password' => 'Email o password non corrette.']);
    $admin = !empty(input()['admin']);
    if ($admin && $u['ruolo'] !== 'admin') errore('Questo account non può entrare nel pannello.', 403, ['email' => 'Account senza accesso al pannello.']);
    entra((int)$u['id']);
    json(['ok' => true, 'ruolo' => $u['ruolo']]);
}

function api_controlla_email(): never
{
    $em = mb_strtolower(campo('email', 190));
    if (!filter_var($em, FILTER_VALIDATE_EMAIL)) errore('Scrivi un indirizzo email valido.', 422, ['email' => 'Scrivi un indirizzo email valido.']);
    limite('chk', 30, 10);
    $c = valore('SELECT 1 FROM utenti WHERE email=?', [$em]);
    json(['ok' => true, 'esiste' => (bool)$c]);
}

function api_password_dimenticata(): never
{
    $em = mb_strtolower(campo('email', 190));
    if (!filter_var($em, FILTER_VALIDATE_EMAIL)) errore('Scrivi un indirizzo email valido.', 422, ['email' => 'Scrivi un indirizzo email valido.']);
    limite('reset', 5, 60);
    $u = riga('SELECT id, nome FROM utenti WHERE email=?', [$em]);
    if ($u) {
        $t = bin2hex(random_bytes(32));
        q('UPDATE utenti SET reset_token=?, reset_scade=? WHERE id=?', [hash('sha256', $t), date('Y-m-d H:i:s', time() + 3600), $u['id']]);
        email_venditore((int)$u['id'], 'Nuova password OnlyKustom', "per scegliere una nuova password apri questo link entro un'ora:\n" . cfg('url') . '/password/' . $t . "\n\nSe non l'hai chiesto tu, ignora questa email.");
    }
    json(['ok' => true]); // stessa risposta anche se l'email non esiste
}

function api_password_nuova(): never
{
    $t = campo('token', 64);
    $pw = (string)(input()['password'] ?? '');
    if (strlen($pw) < 8) errore('Servono almeno 8 caratteri.', 422, ['password' => 'Servono almeno 8 caratteri.']);
    $u = riga('SELECT id FROM utenti WHERE reset_token=? AND reset_scade > ?', [hash('sha256', $t), ora()]) ?? errore('Il link è scaduto. Chiedine uno nuovo.', 410);
    q('UPDATE utenti SET password_hash=?, reset_token=NULL, reset_scade=NULL WHERE id=?', [password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
    entra((int)$u['id']);
    json(['ok' => true]);
}

/* dati dell'area personale */
function api_me(): never
{
    $u = utente();
    if (!$u) json(['ok' => true, 'utente' => null]);
    $L = righe("SELECT * FROM annunci WHERE utente_id=? AND stato<>'eliminato' ORDER BY creato DESC", [$u['id']]);
    $o = [];
    foreach ($L as $a) {
        $x = per_pagina($a, true) + totali_visite((int)$a['id']);
        $x['giorni'] = visite_giorni((int)$a['id']);
        $p = riga("SELECT importo, giorni, stato FROM pagamenti WHERE annuncio_id=? AND tipo='pubblicazione' ORDER BY id DESC LIMIT 1", [$a['id']]);
        $x['pag'] = $p ? ['importo' => euro_cent((int)$p['importo']), 'stato' => $p['stato']] : null;
        $o[] = $x;
    }
    json(['ok' => true, 'utente' => ['nome' => $u['nome'], 'email' => $u['email'], 'telefono' => $u['telefono'], 'ruolo' => $u['ruolo']], 'annunci' => $o]);
}

/* ---------- annunci del venditore ---------- */

function api_nuovo_annuncio(): never
{
    $u = utente();
    $e = [];
    if (!$u) { // passaggio 1: account
        $nome = campo('nome', 120);
        $em = mb_strtolower(campo('email', 190));
        $pw = (string)(input()['password'] ?? '');
        if ($nome === '') $e['nome'] = 'Scrivi nome e cognome.';
        if (!filter_var($em, FILTER_VALIDATE_EMAIL)) $e['email'] = 'Scrivi un indirizzo email valido.';
        elseif (valore('SELECT 1 FROM utenti WHERE email=?', [$em])) $e['email'] = 'Esiste già un account con questa email: accedi.';
        if (strlen($pw) < 8) $e['password'] = 'Servono almeno 8 caratteri.';
        if (empty(input()['condizioni'])) $e['condizioni'] = 'Accetta le condizioni per continuare.';
    }
    [$d, $e2] = campi_annuncio();
    $e += $e2;
    $giorni = intero('durata');
    if (!isset(cfg('tariffe')[$giorni])) $e['durata'] = 'Scegli la durata.';
    $files = file_caricati();
    if (!$files) $e['foto'] = 'Aggiungi almeno una foto.';
    if ($e) errore('Controlla i campi segnati.', 422, $e);
    limite('nuovo', 10, 60);

    if (!$u) {
        q('INSERT INTO utenti (nome, email, password_hash, telefono) VALUES (?,?,?,?)', [$nome, $em, password_hash($pw, PASSWORD_DEFAULT), $d['telefono']]);
        entra((int)db()->lastInsertId());
        $u = utente();
    }
    $n = prossimo_numero();
    q('INSERT INTO annunci (numero, slug, utente_id, titolo, prezzo, marca, modello, anno, cilindrata, km, stile, provincia, regione, descrizione, telefono, venditore, stato, durata_giorni)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [$n, slugify($d['titolo']), $u['id'], $d['titolo'], $d['prezzo'], $d['marca'], $d['modello'], $d['anno'], $d['cilindrata'], $d['km'], $d['stile'], $d['provincia'], $d['regione'], $d['descrizione'], $d['telefono'], $u['nome'], 'in_pagamento', $giorni]);
    $id = (int)db()->lastInsertId();
    aggiungi_foto($id, $files);
    $a = riga('SELECT * FROM annunci WHERE id=?', [$id]);
    json(['ok' => true, 'pagamento' => avvia_pagamento($a, $giorni, 'pubblicazione', $u)]);
}

/* modifica: venditore (sul suo annuncio) e pannello. Le modifiche vanno online subito. */
function api_modifica(array $a, bool $admin): never
{
    [$d, $e] = campi_annuncio($admin);
    if ($e) errore('Controlla i campi segnati.', 422, $e);
    $ven = $admin ? (campo('venditore', 120) ?: $a['venditore']) : $a['venditore'];
    q('UPDATE annunci SET titolo=?, prezzo=?, marca=?, modello=?, anno=?, cilindrata=?, km=?, stile=?, provincia=?, regione=?, descrizione=?, telefono=?, venditore=? WHERE id=?',
        [$d['titolo'], $d['prezzo'], $d['marca'], $d['modello'], $d['anno'], $d['cilindrata'], $d['km'], $d['stile'], $d['provincia'], $d['regione'], $d['descrizione'], $d['telefono'], $ven, $a['id']]);
    // ordine e rimozione delle foto: "ordine" = elenco dei file da tenere, nell'ordine scelto
    $tieni = input()['ordine'] ?? null;
    if (is_string($tieni)) $tieni = json_decode($tieni, true);
    $attuali = foto_annuncio((int)$a['id']);
    if (is_array($tieni)) {
        $tieni = array_values(array_intersect($tieni, $attuali));
        foreach (array_diff($attuali, $tieni) as $f) { q('DELETE FROM foto WHERE annuncio_id=? AND file=?', [$a['id'], $f]); elimina_file_foto($f); }
        foreach ($tieni as $i => $f) q('UPDATE foto SET ordine=? WHERE annuncio_id=? AND file=?', [$i, $a['id'], $f]);
        $attuali = $tieni;
    }
    $nuove = array_slice(file_caricati(), 0, max(0, FOTO_MAX - count($attuali)));
    aggiungi_foto((int)$a['id'], $nuove, count($attuali));
    if (!foto_annuncio((int)$a['id'])) errore('Serve almeno una foto.', 422, ['foto' => 'Serve almeno una foto.']);
    json(['ok' => true]);
}

function api_rinnova(array $a, array $u): never
{
    if (!in_array($a['stato'], ['online', 'scaduto'], true)) errore('Questo annuncio non si può rinnovare adesso.');
    json(['ok' => true, 'pagamento' => avvia_pagamento($a, intero('durata') ?? 0, 'rinnovo', $u)]);
}

/* pagamento non completato o blocco scaduto: si riprova dall'area personale */
function api_paga(array $a, array $u): never
{
    if (!in_array($a['stato'], ['in_pagamento', 'rifiutato'], true)) errore('Questo annuncio non è in attesa di pagamento.');
    json(['ok' => true, 'pagamento' => avvia_pagamento($a, (int)($a['durata_giorni'] ?: 21), 'pubblicazione', $u)]);
}

/* ---------- webhook Stripe ---------- */

function api_webhook(): never
{
    $ev = evento_stripe();
    try { q('INSERT INTO eventi_stripe (id) VALUES (?)', [$ev['id'] ?? '']); }
    catch (PDOException $e) { json(['ok' => true, 'doppio' => true]); }
    $o = $ev['data']['object'] ?? [];
    switch ($ev['type'] ?? '') {
        case 'checkout.session.completed':
            conferma_sessione($o['id']);
            break;
        case 'checkout.session.expired':
            q("UPDATE pagamenti SET stato='fallito' WHERE stripe_session=? AND stato='creato'", [$o['id']]);
            break;
        case 'payment_intent.canceled': // blocco scaduto (7 giorni) o annullato
            $p = riga('SELECT * FROM pagamenti WHERE stripe_pi=?', [$o['id']]);
            if ($p && $p['stato'] === 'bloccato') {
                q("UPDATE pagamenti SET stato='annullato' WHERE id=?", [$p['id']]);
                $a = riga('SELECT * FROM annunci WHERE id=?', [$p['annuncio_id']]);
                if ($a && $a['stato'] === 'in_approvazione') {
                    q("UPDATE annunci SET stato='in_pagamento' WHERE id=?", [$a['id']]);
                    email_venditore((int)$p['utente_id'], 'Pagamento da ripetere: annuncio n. ' . pad3((int)$a['numero']),
                        "il blocco sulla carta per il tuo annuncio \"{$a['titolo']}\" è scaduto prima della nostra approvazione e non ti è stato addebitato nulla. Ci scusiamo per l'attesa.\n\nPuoi ripetere il pagamento da qui: " . cfg('url') . '/account');
                }
            }
            break;
    }
    json(['ok' => true]);
}
