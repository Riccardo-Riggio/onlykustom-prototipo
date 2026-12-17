<?php
/* OnlyKustom: funzioni di base (configurazione, database, sessione, sicurezza). */
declare(strict_types=1);

const OK_ROOT = __DIR__ . '/..';

function cfg(?string $k = null)
{
    static $c = null;
    if ($c === null) {
        $f = __DIR__ . '/config.php';
        if (!is_file($f)) {
            http_response_code(500);
            exit('Manca app/config.php: copia app/config.example.php e compila i valori.');
        }
        $c = require $f;
    }
    if ($k === null) return $c;
    $v = $c;
    foreach (explode('.', $k) as $p) $v = $v[$p] ?? null;
    return $v;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $d = cfg('db');
    $dsn = $d['dsn'] ?? ('mysql:host=' . $d['host'] . ';dbname=' . $d['nome'] . ';charset=utf8mb4');
    $pdo = new PDO($dsn, $d['utente'] ?? null, $d['password'] ?? null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    if (str_starts_with($dsn, 'mysql')) $pdo->exec("SET time_zone = '+01:00'");
    return $pdo;
}

function q(string $sql, array $p = []): PDOStatement
{
    $s = db()->prepare($sql);
    $s->execute($p);
    return $s;
}
function riga(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r ?: null; }
function righe(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function valore(string $sql, array $p = []) { $v = q($sql, $p)->fetchColumn(); return $v === false ? null : $v; }
function ora(): string { return date('Y-m-d H:i:s'); }

function avvia_sessione(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('ok_s');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function utente(): ?array
{
    avvia_sessione();
    if (empty($_SESSION['uid'])) return null;
    static $u = false;
    if ($u === false) $u = riga('SELECT id,nome,email,telefono,ruolo FROM utenti WHERE id=?', [$_SESSION['uid']]);
    return $u ?: null;
}
function e_admin(): bool { $u = utente(); return $u && $u['ruolo'] === 'admin'; }

function entra(int $id): void
{
    avvia_sessione();
    session_regenerate_id(true);
    $_SESSION['uid'] = $id;
    q('UPDATE utenti SET ultimo_accesso=? WHERE id=?', [ora(), $id]);
}
function esci(): void
{
    avvia_sessione();
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function json(array $d, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function errore(string $msg, int $code = 400, array $campi = []): never
{
    json(['ok' => false, 'errore' => $msg, 'campi' => (object)$campi], $code);
}

function verifica_csrf(): void
{
    avvia_sessione();
    $t = $_SERVER['HTTP_X_CSRF'] ?? ($_POST['_csrf'] ?? '');
    if (!is_string($t) || !hash_equals($_SESSION['csrf'], $t)) errore('Sessione scaduta: ricarica la pagina e riprova.', 403);
}

/* dati inviati: JSON oppure multipart (con foto) */
function input(): array
{
    static $in = null;
    if ($in !== null) return $in;
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (str_contains($ct, 'application/json')) $in = json_decode(file_get_contents('php://input') ?: '[]', true) ?: [];
    else $in = $_POST;
    return $in;
}
function campo(string $k, int $max = 2000): string
{
    $v = input()[$k] ?? '';
    if (!is_scalar($v)) return '';
    $v = trim(str_replace("\r\n", "\n", (string)$v));
    return mb_substr($v, 0, $max);
}
function intero(string $k): ?int
{
    $v = preg_replace('/\D/', '', campo($k, 20));
    return $v === '' ? null : (int)$v;
}

/* limite di tentativi: max $n in $min minuti per chiave */
function limite(string $chiave, int $n, int $min): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $k = $chiave . ':' . $ip;
    $c = (int)valore('SELECT COUNT(*) FROM tentativi WHERE chiave=? AND quando > ?', [$k, date('Y-m-d H:i:s', time() - $min * 60)]);
    if ($c >= $n) errore('Troppi tentativi. Riprova tra qualche minuto.', 429);
    q('INSERT INTO tentativi (chiave, quando) VALUES (?,?)', [$k, ora()]);
    if (random_int(1, 50) === 1) q('DELETE FROM tentativi WHERE quando < ?', [date('Y-m-d H:i:s', time() - 86400)]);
}

function h(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function pad3(int $n): string { return str_pad((string)$n, 3, '0', STR_PAD_LEFT); }
function euro_cent(int $c): string { return number_format($c / 100, 2, ',', '.') . ' €'; }
function euro(int $n): string { return number_format($n, 0, ',', '.') . ' €'; }

function slugify(string $s): string
{
    $s = mb_strtolower($s);
    $s = strtr($s, ['à' => 'a', 'á' => 'a', 'è' => 'e', 'é' => 'e', 'ì' => 'i', 'í' => 'i', 'ò' => 'o', 'ó' => 'o', 'ù' => 'u', 'ú' => 'u', '’' => '', "'" => '']);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    return trim(substr($s, 0, 80), '-') ?: 'moto';
}
