<?php
/* OnlyKustom: pannello del proprietario (solo utenti con ruolo admin). */
declare(strict_types=1);

function api_admin(string $p): never
{
    if (!e_admin()) errore('Accesso riservato.', 403);

    if ($p === 'dati') api_admin_dati();
    if ($p === 'nuovo') api_admin_nuovo();
    if (preg_match('#^(\d+)/(approva|rifiuta|sospendi|riattiva|elimina|modifica)$#', $p, $m)) {
        $a = annuncio_per_numero((int)$m[1]) ?? errore('Annuncio non trovato.', 404);
        match ($m[2]) {
            'approva' => api_admin_approva($a),
            'rifiuta' => api_admin_rifiuta($a),
            'sospendi' => stato_admin($a, 'sospeso'),
            'riattiva' => stato_admin($a, 'online'),
            'elimina' => stato_admin($a, 'eliminato'),
            'modifica' => api_modifica($a, true),
        };
    }
    if (preg_match('#^segnalazioni/(\d+)/archivia$#', $p, $m)) {
        q("UPDATE segnalazioni SET stato='archiviata' WHERE id=?", [(int)$m[1]]);
        json(['ok' => true]);
    }
    errore('Indirizzo non trovato.', 404);
}

function api_admin_dati(): never
{
    $da = righe("SELECT a.*, p.importo, p.giorni pg, p.bloccato_il, u.email FROM annunci a
        JOIN pagamenti p ON p.annuncio_id=a.id AND p.tipo='pubblicazione' AND p.stato='bloccato'
        LEFT JOIN utenti u ON u.id=a.utente_id WHERE a.stato='in_approvazione' ORDER BY p.bloccato_il");
    $pen = array_map(function ($a) {
        $x = per_pagina($a, true);
        $x['inviato'] = date('d/m/Y, H:i', strtotime($a['bloccato_il']));
        $x['chi'] = $a['venditore'] . ($a['email'] ? ' (' . $a['email'] . ')' : '');
        $x['imp'] = euro_cent((int)$a['importo']);
        $x['dur'] = cfg('tariffe')[(int)$a['pg']]['etichetta'] ?? ((int)$a['pg'] . ' giorni');
        // Stripe tiene il blocco sulla carta 7 giorni: qui si avvisa con margine
        $x['hold'] = max(0, 7 - intdiv(time() - strtotime($a['bloccato_il']), 86400));
        return $x;
    }, $da);

    $L = righe("SELECT * FROM annunci WHERE stato IN ('online','sospeso','scaduto') ORDER BY numero DESC");
    $ann = array_map(function ($a) {
        $x = per_pagina($a, true) + totali_visite((int)$a['id']);
        $x['in_scadenza'] = $a['stato'] === 'online' && $a['scade_il'] && strtotime($a['scade_il']) < time() + 3 * 86400;
        return $x;
    }, $L);

    $seg = righe("SELECT s.id, s.motivo, s.email, s.creato, a.numero, a.titolo, a.stato, a.slug FROM segnalazioni s JOIN annunci a ON a.id=s.annuncio_id WHERE s.stato='aperta' ORDER BY s.creato DESC");
    $seg = array_map(fn($s) => ['id' => (int)$s['id'], 'n' => (int)$s['numero'], 'mod' => $s['titolo'], 'url' => url_annuncio($s), 'stato' => $s['stato'], 'mot' => $s['motivo'], 'da' => $s['email'] ?: 'utente anonimo', 'd' => date('d/m', strtotime($s['creato']))], $seg);

    $inc = riga("SELECT COALESCE(SUM(importo),0) t, COUNT(*) n FROM pagamenti WHERE stato='addebitato' AND aggiornato >= DATE_FORMAT(CURDATE(),'%Y-%m-01')");
    $vis = (int)valore("SELECT COALESCE(SUM(visite),0) FROM visite WHERE giorno >= DATE_FORMAT(CURDATE(),'%Y-%m-01')");
    json(['ok' => true, 'pen' => $pen, 'annunci' => $ann, 'seg' => $seg, 'incassi' => euro_cent((int)$inc['t']), 'pagati' => (int)$inc['n'], 'visite' => $vis]);
}

function api_admin_approva(array $a): never
{
    if ($a['stato'] !== 'in_approvazione') errore('L\'annuncio non è in attesa di approvazione.');
    $p = riga("SELECT * FROM pagamenti WHERE annuncio_id=? AND tipo='pubblicazione' AND stato='bloccato' ORDER BY id DESC LIMIT 1", [$a['id']]) ?? errore('Nessun pagamento bloccato per questo annuncio.');
    try { addebita($p); }
    catch (Throwable $e) {
        errore('Stripe non ha addebitato il pagamento: ' . $e->getMessage() . ' Il blocco potrebbe essere scaduto: chi vende dovrà pagare di nuovo.', 502);
    }
    $g = (int)$p['giorni'];
    q("UPDATE pagamenti SET stato='addebitato' WHERE id=?", [$p['id']]);
    q("UPDATE annunci SET stato='online', pubblicato_il=?, scade_il=?, durata_giorni=?, motivo_rifiuto=NULL WHERE id=?", [ora(), date('Y-m-d H:i:s', time() + $g * 86400), $g, $a['id']]);
    if ($a['utente_id']) email_venditore((int)$a['utente_id'], 'Il tuo annuncio è online: n. ' . pad3((int)$a['numero']),
        "abbiamo approvato il tuo annuncio \"{$a['titolo']}\": adesso è online fino al " . date('d/m/Y', time() + $g * 86400) . '. Abbiamo addebitato ' . euro_cent((int)$p['importo']) . ".\n\n"
        . 'Eccolo: ' . cfg('url') . url_annuncio($a) . "\n\nChi è interessato ti chiama al " . $a['telefono'] . '.');
    json(['ok' => true]);
}

function api_admin_rifiuta(array $a): never
{
    if ($a['stato'] !== 'in_approvazione') errore('L\'annuncio non è in attesa di approvazione.');
    $mot = campo('motivo', 255);
    $p = riga("SELECT * FROM pagamenti WHERE annuncio_id=? AND tipo='pubblicazione' AND stato='bloccato' ORDER BY id DESC LIMIT 1", [$a['id']]);
    if ($p) { annulla_blocco($p); q("UPDATE pagamenti SET stato='annullato' WHERE id=?", [$p['id']]); }
    q("UPDATE annunci SET stato='rifiutato', motivo_rifiuto=? WHERE id=?", [$mot ?: null, $a['id']]);
    if ($a['utente_id']) email_venditore((int)$a['utente_id'], 'Annuncio non approvato: n. ' . pad3((int)$a['numero']),
        "non possiamo pubblicare il tuo annuncio \"{$a['titolo']}\"." . ($mot ? "\n\nMotivo: $mot" : '') . "\n\nIl blocco sulla carta è annullato: non ti addebitiamo nulla. Puoi modificare l'annuncio e inviarlo di nuovo dall'area personale: " . cfg('url') . '/account');
    json(['ok' => true]);
}

function stato_admin(array $a, string $s): never
{
    if ($s === 'online' && $a['stato'] !== 'sospeso') errore('Si riattivano solo gli annunci sospesi.');
    q('UPDATE annunci SET stato=? WHERE id=?', [$s, $a['id']]);
    json(['ok' => true]);
}

/* annuncio caricato dal proprietario: gratis, va online subito, anche senza scadenza */
function api_admin_nuovo(): never
{
    [$d, $e] = campi_annuncio(true);
    $dur = campo('durata', 10);
    $giorni = $dur === 'nessuna' ? null : (int)$dur;
    if ($giorni !== null && !isset(cfg('tariffe')[$giorni])) $e['durata'] = 'Scegli la durata.';
    $files = file_caricati();
    if (!$files) $e['foto'] = 'Aggiungi almeno una foto.';
    if ($e) errore('Controlla i campi segnati.', 422, $e);
    $u = utente();
    $n = prossimo_numero();
    q('INSERT INTO annunci (numero, slug, utente_id, titolo, prezzo, marca, modello, anno, cilindrata, km, stile, provincia, regione, descrizione, telefono, venditore, stato, durata_giorni, pubblicato_il, scade_il)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [$n, slugify($d['titolo']), $u['id'], $d['titolo'], $d['prezzo'], $d['marca'], $d['modello'], $d['anno'], $d['cilindrata'], $d['km'], $d['stile'], $d['provincia'], $d['regione'], $d['descrizione'], $d['telefono'],
         campo('venditore', 120) ?: 'OnlyKustom', 'online', $giorni, ora(), $giorni ? date('Y-m-d H:i:s', time() + $giorni * 86400) : null]);
    $id = (int)db()->lastInsertId();
    aggiungi_foto($id, $files);
    json(['ok' => true, 'url' => url_annuncio(riga('SELECT * FROM annunci WHERE id=?', [$id]))]);
}
