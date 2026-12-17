<?php
/* OnlyKustom: attività pianificate. Da lanciare ogni ora dal pannello Aruba:
   https://www.onlykustom.it/cron?chiave=<chiave_cron>
   - avviso "scade tra 3 giorni" a chi vende
   - annunci scaduti fuori dal sito
   - promemoria al proprietario per gli annunci da approvare con il blocco sulla carta vicino alla scadenza
   - pulizia dei pagamenti abbandonati */
declare(strict_types=1);

function cron_web(): never
{
    $k = (string)($_GET['chiave'] ?? '');
    if (!hash_equals((string)cfg('chiave_cron'), $k) || str_contains((string)cfg('chiave_cron'), 'DA_INSERIRE')) { http_response_code(403); exit('no'); }
    header('Content-Type: text/plain; charset=utf-8');
    echo cron_esegui();
    exit;
}

function cron_esegui(): string
{
    $log = [];

    // 1. avviso tre giorni prima della scadenza
    $L = righe("SELECT * FROM annunci WHERE stato='online' AND scade_il IS NOT NULL AND avviso_scadenza IS NULL AND scade_il BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)");
    foreach ($L as $a) {
        if ($a['utente_id']) email_venditore((int)$a['utente_id'], 'Il tuo annuncio scade il ' . date('d/m', strtotime($a['scade_il'])),
            "il tuo annuncio \"{$a['titolo']}\" esce dal sito il " . date('d/m/Y', strtotime($a['scade_il'])) . ".\n\nSe vuoi lo rinnovi con un clic, 3 o 5 settimane, la prima è sempre in regalo:\n" . cfg('url') . '/account');
        q('UPDATE annunci SET avviso_scadenza=? WHERE id=?', [ora(), $a['id']]);
    }
    $log[] = 'avvisi scadenza: ' . count($L);

    // 2. annunci scaduti
    $n = q("UPDATE annunci SET stato='scaduto' WHERE stato='online' AND scade_il IS NOT NULL AND scade_il <= NOW()")->rowCount();
    $log[] = 'scaduti: ' . $n;

    // 3. blocchi sulla carta vicini alla scadenza (Stripe li annulla dopo 7 giorni): promemoria al proprietario dal 5° giorno
    $P = righe("SELECT a.numero, a.titolo, p.bloccato_il FROM pagamenti p JOIN annunci a ON a.id=p.annuncio_id WHERE p.stato='bloccato' AND a.stato='in_approvazione' AND p.bloccato_il < DATE_SUB(NOW(), INTERVAL 5 DAY)");
    $to = cfg('email.proprietario');
    if ($P && $to && !str_contains($to, 'DA INSERIRE') && date('G') == '9') {
        $t = "Questi annunci aspettano l'approvazione e il blocco sulla carta scade a breve. Se scade, chi vende deve pagare di nuovo.\n\n";
        foreach ($P as $p) $t .= 'n. ' . pad3((int)$p['numero']) . ' ' . $p['titolo'] . ', inviato il ' . date('d/m', strtotime($p['bloccato_il'])) . "\n";
        invia_email($to, 'Annunci da approvare in scadenza', $t . "\n" . cfg('url') . '/admin/approva');
    }
    $log[] = 'blocchi in scadenza: ' . count($P);

    // 4. pagamenti mai completati (pagina Stripe chiusa): dopo 2 giorni
    $n = q("UPDATE pagamenti SET stato='fallito' WHERE stato='creato' AND creato < DATE_SUB(NOW(), INTERVAL 2 DAY)")->rowCount();
    $log[] = 'pagamenti abbandonati: ' . $n;

    return implode("\n", $log) . "\n";
}
