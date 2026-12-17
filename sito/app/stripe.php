<?php
/* OnlyKustom: pagamenti Stripe (Checkout ospitato da Stripe, il sito non vede mai i dati della carta).
   Pubblicazione: importo BLOCCATO sulla carta (capture_method=manual), addebitato all'approvazione, annullato al rifiuto.
   Rinnovo: addebito subito (l'annuncio è già stato approvato). */
declare(strict_types=1);

function stripe(string $metodo, string $percorso, array $dati = []): array
{
    if (cfg('stripe.simula')) return stripe_simulato($metodo, $percorso, $dati);
    $ch = curl_init('https://api.stripe.com/v1/' . $percorso . ($metodo === 'GET' && $dati ? '?' . http_build_query($dati) : ''));
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD => cfg('stripe.chiave_segreta') . ':',
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => ['Stripe-Version: 2024-06-20'],
    ]);
    if ($metodo === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($dati));
    }
    $r = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $errc = curl_error($ch);
    curl_close($ch);
    $j = json_decode((string)$r, true);
    if ($code >= 400 || !is_array($j)) {
        error_log('Stripe ' . $percorso . ': ' . ($errc ?: $r));
        throw new RuntimeException($j['error']['message'] ?? 'Stripe non risponde.');
    }
    return $j;
}

/* crea il pagamento e la pagina Stripe Checkout; restituisce l'indirizzo a cui mandare chi paga */
function avvia_pagamento(array $a, int $giorni, string $tipo, array $u): string
{
    $t = cfg('tariffe')[$giorni] ?? null;
    if (!$t) errore('Durata non valida.');
    q('INSERT INTO pagamenti (annuncio_id, utente_id, tipo, giorni, importo) VALUES (?,?,?,?,?)', [$a['id'], $u['id'], $tipo, $giorni, $t['importo']]);
    $pid = (int)db()->lastInsertId();
    $base = cfg('url');
    $d = [
        'mode' => 'payment',
        'locale' => 'it',
        'customer_email' => $u['email'],
        'client_reference_id' => (string)$pid,
        'metadata[pagamento]' => (string)$pid,
        'metadata[annuncio]' => (string)$a['numero'],
        'line_items[0][quantity]' => 1,
        'line_items[0][price_data][currency]' => 'eur',
        'line_items[0][price_data][unit_amount]' => $t['importo'],
        'line_items[0][price_data][product_data][name]' => ($tipo === 'rinnovo' ? 'Rinnovo annuncio' : 'Annuncio') . ' OnlyKustom n. ' . pad3((int)$a['numero']) . ', ' . $t['etichetta'],
        'payment_intent_data[metadata][pagamento]' => (string)$pid,
        'payment_intent_data[description]' => 'OnlyKustom annuncio n. ' . pad3((int)$a['numero']),
        'success_url' => $base . '/pagamento/ok?s={CHECKOUT_SESSION_ID}',
        'cancel_url' => $base . '/pagamento/annullato?n=' . pad3((int)$a['numero']),
    ];
    if ($tipo === 'pubblicazione') $d['payment_intent_data[capture_method]'] = 'manual';
    try {
        $s = stripe('POST', 'checkout/sessions', $d);
    } catch (Throwable $e) {
        q("UPDATE pagamenti SET stato='fallito' WHERE id=?", [$pid]);
        errore('Il pagamento non è disponibile in questo momento. Riprova tra poco.', 502);
    }
    q('UPDATE pagamenti SET stripe_session=? WHERE id=?', [$s['id'], $pid]);
    return $s['url'];
}

/* chiamata dal webhook e dalla pagina di ritorno: registra l'esito della sessione Checkout */
function conferma_sessione(string $sid): ?array
{
    $p = riga('SELECT * FROM pagamenti WHERE stripe_session=?', [$sid]);
    if (!$p) return null;
    if ($p['stato'] !== 'creato') return $p;
    $s = stripe('GET', 'checkout/sessions/' . urlencode($sid), ['expand[]' => 'payment_intent']);
    $pi = $s['payment_intent'] ?? null;
    if (!$pi) return $p;
    $a = riga('SELECT * FROM annunci WHERE id=?', [$p['annuncio_id']]);
    db()->beginTransaction();
    $p = riga('SELECT * FROM pagamenti WHERE id=? FOR UPDATE', [$p['id']]);
    if ($p['stato'] !== 'creato') { db()->commit(); return $p; }
    if ($p['tipo'] === 'pubblicazione' && $pi['status'] === 'requires_capture') {
        q("UPDATE pagamenti SET stato='bloccato', stripe_pi=?, bloccato_il=? WHERE id=?", [$pi['id'], ora(), $p['id']]);
        q("UPDATE annunci SET stato='in_approvazione', durata_giorni=? WHERE id=? AND stato IN ('in_pagamento','rifiutato')", [$p['giorni'], $a['id']]);
        db()->commit();
        email_proprietario_nuovo($a, $p);
        email_venditore((int)$p['utente_id'], 'Annuncio ricevuto: n. ' . pad3((int)$a['numero']),
            "abbiamo ricevuto il tuo annuncio \"{$a['titolo']}\".\n\n"
            . 'Il pagamento di ' . euro_cent((int)$p['importo']) . " è solo bloccato sulla carta: lo addebitiamo quando approviamo l'annuncio, di solito entro 24 ore. Se non lo approviamo, il blocco si annulla e non paghi nulla.\n\n"
            . 'Segui lo stato da qui: ' . cfg('url') . '/account');
    } elseif ($p['tipo'] === 'rinnovo' && $pi['status'] === 'succeeded') {
        q("UPDATE pagamenti SET stato='addebitato', stripe_pi=? WHERE id=?", [$pi['id'], $p['id']]);
        estendi_annuncio($a, (int)$p['giorni']);
        db()->commit();
        $a = riga('SELECT * FROM annunci WHERE id=?', [$a['id']]);
        email_venditore((int)$p['utente_id'], 'Annuncio rinnovato: n. ' . pad3((int)$a['numero']),
            "il tuo annuncio \"{$a['titolo']}\" è rinnovato fino al " . date('d/m/Y', strtotime($a['scade_il'])) . '. Abbiamo addebitato ' . euro_cent((int)$p['importo']) . '.');
    } else {
        db()->commit();
    }
    return riga('SELECT * FROM pagamenti WHERE id=?', [$p['id']]);
}

/* rinnovo: la nuova durata parte dalla scadenza se l'annuncio è ancora online, altrimenti da oggi */
function estendi_annuncio(array $a, int $giorni): void
{
    $da = ($a['stato'] === 'online' && $a['scade_il'] && strtotime($a['scade_il']) > time()) ? strtotime($a['scade_il']) : time();
    q("UPDATE annunci SET stato=IF(stato IN ('scaduto','online'),'online',stato), scade_il=?, durata_giorni=?, avviso_scadenza=NULL, pubblicato_il=IF(stato='scaduto',?,pubblicato_il) WHERE id=?",
        [date('Y-m-d H:i:s', $da + $giorni * 86400), $giorni, ora(), $a['id']]);
}

function addebita(array $p): void { stripe('POST', 'payment_intents/' . urlencode($p['stripe_pi']) . '/capture'); }
function annulla_blocco(array $p): void
{
    try { stripe('POST', 'payment_intents/' . urlencode($p['stripe_pi']) . '/cancel'); }
    catch (Throwable $e) { /* già annullato o scaduto da Stripe */ }
}

/* webhook: verifica la firma Stripe-Signature (t=...,v1=...) */
function evento_stripe(): array
{
    $corpo = file_get_contents('php://input') ?: '';
    $sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
    $t = null; $v1 = [];
    foreach (explode(',', $sig) as $parte) {
        [$k, $v] = array_pad(explode('=', $parte, 2), 2, '');
        if ($k === 't') $t = (int)$v;
        if ($k === 'v1') $v1[] = $v;
    }
    $atteso = hash_hmac('sha256', $t . '.' . $corpo, (string)cfg('stripe.segreto_webhook'));
    $ok = $t && abs(time() - $t) < 600 && array_filter($v1, fn($x) => hash_equals($atteso, $x));
    if (!$ok) errore('Firma non valida.', 400);
    return json_decode($corpo, true) ?: [];
}

/* SOLO PER PROVE IN LOCALE ('simula' => true in config.php): risposte finte, nessun contatto con Stripe */
function stripe_simulato(string $metodo, string $percorso, array $dati): array
{
    if ($percorso === 'checkout/sessions') {
        $id = 'cs_sim_' . $dati['metadata[pagamento]'];
        return ['id' => $id, 'url' => cfg('url') . '/pagamento/ok?s=' . $id];
    }
    if (str_starts_with($percorso, 'checkout/sessions/')) {
        $p = riga('SELECT * FROM pagamenti WHERE stripe_session=?', [substr($percorso, 18)]);
        return ['id' => $p['stripe_session'], 'payment_intent' => ['id' => 'pi_sim_' . $p['id'], 'status' => $p['tipo'] === 'rinnovo' ? 'succeeded' : 'requires_capture']];
    }
    return ['ok' => true];
}
