<?php
/* OnlyKustom: email dalle caselle Aruba (SMTP autenticato su SSL, porta 465). Testi brevi, solo testo. */
declare(strict_types=1);

function invia_email(string $a, string $oggetto, string $testo): bool
{
    $c = cfg('email');
    $firma = "\n\n--\nOnlyKustom\n" . cfg('url');
    $corpo = $testo . $firma;
    if (!empty($c['registro'])) { // prova in locale: scrive le email in un file invece di spedirle
        file_put_contents($c['registro'], "A: $a\nOggetto: $oggetto\n\n$corpo\n\n=====\n", FILE_APPEND);
        return true;
    }
    try {
        return smtp_invia($c, $a, $oggetto, $corpo);
    } catch (Throwable $e) {
        error_log('OnlyKustom email: ' . $e->getMessage());
        return false;
    }
}

function smtp_invia(array $c, string $a, string $oggetto, string $corpo): bool
{
    $s = @stream_socket_client('ssl://' . $c['smtp_host'] . ':' . $c['smtp_porta'], $en, $es, 20);
    if (!$s) throw new RuntimeException("connessione SMTP: $es");
    stream_set_timeout($s, 20);
    $leggi = function () use ($s) {
        $r = '';
        while (($l = fgets($s, 515)) !== false) { $r .= $l; if (isset($l[3]) && $l[3] === ' ') break; }
        return $r;
    };
    $cmd = function (string $x, string $atteso) use ($s, $leggi) {
        fwrite($s, $x . "\r\n");
        $r = $leggi();
        if (!str_starts_with($r, $atteso)) throw new RuntimeException('SMTP: ' . trim($r));
        return $r;
    };
    $leggi();
    $dominio = parse_url(cfg('url'), PHP_URL_HOST) ?: 'localhost';
    $cmd("EHLO $dominio", '250');
    $cmd('AUTH LOGIN', '334');
    $cmd(base64_encode($c['smtp_utente']), '334');
    $cmd(base64_encode($c['smtp_password']), '235');
    $cmd('MAIL FROM:<' . $c['mittente'] . '>', '250');
    $cmd('RCPT TO:<' . $a . '>', '250');
    $cmd('DATA', '354');
    $h = [
        'Date: ' . date('r'),
        'From: =?UTF-8?B?' . base64_encode($c['nome_mittente']) . '?= <' . $c['mittente'] . '>',
        'To: <' . $a . '>',
        'Subject: =?UTF-8?B?' . base64_encode($oggetto) . '?=',
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $dominio . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    $msg = implode("\r\n", $h) . "\r\n\r\n" . chunk_split(base64_encode($corpo));
    fwrite($s, $msg . "\r\n.\r\n");
    $r = $leggi();
    if (!str_starts_with($r, '250')) throw new RuntimeException('SMTP: ' . trim($r));
    fwrite($s, "QUIT\r\n");
    fclose($s);
    return true;
}

/* --- testi delle email --- */

function email_proprietario_nuovo(array $a, array $pag): void
{
    $to = cfg('email.proprietario');
    if (!$to || str_contains($to, 'DA INSERIRE')) return;
    invia_email($to, 'Nuovo annuncio da approvare: n. ' . pad3((int)$a['numero']) . ' ' . $a['titolo'],
        "C'è un nuovo annuncio da approvare.\n\n"
        . 'Annuncio n. ' . pad3((int)$a['numero']) . ': ' . $a['titolo'] . "\n"
        . 'Prezzo: ' . euro((int)$a['prezzo']) . "\n"
        . 'Venditore: ' . $a['venditore'] . ', ' . $a['telefono'] . "\n"
        . 'Pagamento: ' . euro_cent((int)$pag['importo']) . ' bloccato sulla carta, non ancora addebitato.' . "\n\n"
        . "Approva o rifiuta entro 5 giorni, poi il blocco sulla carta scade:\n" . cfg('url') . '/admin/approva');
}

function email_venditore(int $utente, string $oggetto, string $testo): void
{
    $u = riga('SELECT nome,email FROM utenti WHERE id=?', [$utente]);
    if ($u) invia_email($u['email'], $oggetto, 'Ciao ' . explode(' ', $u['nome'])[0] . ",\n\n" . $testo);
}
