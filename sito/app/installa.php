<?php
/* OnlyKustom: installazione una tantum, da browser (l'hosting Aruba di base non ha la riga di comando).
   https://www.onlykustom.it/installa?chiave=<chiave_cron>
   1. crea le tabelle (install/schema.sql)
   2. crea l'account del proprietario (ruolo admin)
   3. importa i 31 annunci del sito attuale con le foto (install/annunci-onlykustom-it.json + install/foto/)
   Si può rilanciare: salta ciò che esiste già. Finita l'installazione, cancellare la cartella install/. */
declare(strict_types=1);

function installa(): never
{
    $k = (string)($_GET['chiave'] ?? $_POST['chiave'] ?? '');
    if (str_contains((string)cfg('chiave_cron'), 'DA_INSERIRE') || !hash_equals((string)cfg('chiave_cron'), $k)) { http_response_code(403); exit('Chiave mancante o sbagliata.'); }
    header('Content-Type: text/html; charset=utf-8');
    $log = [];

    // 1. tabelle
    $sql = file_get_contents(OK_ROOT . '/install/schema.sql');
    foreach (array_filter(array_map('trim', explode(';', preg_replace('/^--.*$/m', '', $sql)))) as $st) db()->exec($st);
    $log[] = 'Tabelle pronte.';

    // 2. proprietario
    $admin = valore("SELECT COUNT(*) FROM utenti WHERE ruolo='admin'");
    if (!$admin && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $em = mb_strtolower(trim((string)($_POST['email'] ?? '')));
        $pw = (string)($_POST['password'] ?? '');
        if (filter_var($em, FILTER_VALIDATE_EMAIL) && strlen($pw) >= 12) {
            q("INSERT INTO utenti (nome, email, password_hash, ruolo) VALUES ('OnlyKustom', ?, ?, 'admin')", [$em, password_hash($pw, PASSWORD_DEFAULT)]);
            $admin = 1;
            $log[] = 'Account del proprietario creato.';
        } else $log[] = 'Email non valida o password sotto i 12 caratteri.';
    }
    if (!$admin) {
        echo '<p>' . implode('<br>', array_map('h', $log)) . '</p><form method="post"><input type="hidden" name="chiave" value="' . h($k) . '"><p>Account del proprietario (pannello /admin)</p><p><input name="email" type="email" placeholder="Email"></p><p><input name="password" type="password" placeholder="Password (almeno 12 caratteri)"></p><p><button>Crea</button></p></form>';
        exit;
    }

    // 3. annunci del sito attuale: a blocchi di circa 20 secondi (i limiti di tempo di Aruba), la pagina si ricarica da sola
    $f = OK_ROOT . '/install/annunci-onlykustom-it.json';
    if (is_file($f)) {
        $t0 = microtime(true);
        $L = json_decode(file_get_contents($f), true);
        $fatti = array_map('intval', array_column(righe('SELECT wp_id FROM annunci WHERE wp_id IS NOT NULL'), 'wp_id'));
        $resto = array_values(array_filter($L, fn($a) => !in_array((int)$a['wp_id'], $fatti, true)));
        // il venditore attuale ha un account con password casuale: la sceglie con "Password dimenticata?" dopo aver messo la sua email vera
        $ven = valore('SELECT id FROM utenti WHERE email=?', ['venditore-importato@onlykustom.it']);
        if (!$ven && $resto) {
            q('INSERT INTO utenti (nome, email, password_hash, telefono) VALUES (?,?,?,?)', ['Pasquale Bizzarri', 'venditore-importato@onlykustom.it', password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT), $L[0]['telefono'] ?? '']);
            $ven = (int)db()->lastInsertId();
        }
        $n = 0;
        foreach ($resto as $a) {
            if (microtime(true) - $t0 > 20) break;
            db()->beginTransaction();
            q('INSERT INTO annunci (numero, slug, utente_id, titolo, categoria, prezzo, regione, descrizione, telefono, venditore, stato, durata_giorni, pubblicato_il, scade_il, wp_id, wp_slug)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                [$a['numero'], slugify($a['titolo']), $ven, $a['titolo'], $a['categoria'], $a['prezzo'], $a['regione'], $a['descrizione'], $a['telefono'], $a['venditore'], 'online', null, $a['pubblicato_il'], null, $a['wp_id'], $a['wp_slug']]);
            $id = (int)db()->lastInsertId();
            $i = 0;
            foreach ($a['foto'] as $nome) {
                $src = OK_ROOT . '/install/foto/' . $nome;
                if (!is_file($src)) continue;
                q('INSERT INTO foto (annuncio_id, file, ordine) VALUES (?,?,?)', [$id, salva_foto(['tmp' => $src, 'err' => UPLOAD_ERR_OK, 'size' => filesize($src), 'name' => $nome]), $i++]);
            }
            db()->commit();
            $n++;
        }
        $mancano = count($resto) - $n;
        $log[] = "Annunci importati adesso: $n. Ne mancano: $mancano.";
        if ($mancano > 0) {
            echo '<meta http-equiv="refresh" content="1"><p>' . implode('<br>', array_map('h', $log)) . '</p><p>Continuo da solo, non chiudere la pagina.</p>';
            exit;
        }
    }

    echo '<p>' . implode('<br>', array_map('h', $log)) . '</p><p>Fatto. Adesso cancella la cartella install/ dal server.</p>';
    exit;
}
