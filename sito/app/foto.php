<?php
/* OnlyKustom: foto caricate. Ogni foto diventa due WebP: -l (lato lungo 1600 px) e -s (600 px, miniature e card). */
declare(strict_types=1);

const FOTO_MAX = 20;
const FOTO_PESO_MAX = 15 * 1024 * 1024;

function cartella_upload(): string { return OK_ROOT . '/uploads'; }

/* elenco dei file caricati in un campo multiplo (name="foto[]") */
function file_caricati(string $campo = 'foto'): array
{
    $f = $_FILES[$campo] ?? null;
    if (!$f || !is_array($f['name'])) return [];
    $o = [];
    foreach ($f['name'] as $i => $n) {
        if (($f['error'][$i] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) continue;
        $o[] = ['name' => $n, 'tmp' => $f['tmp_name'][$i], 'err' => $f['error'][$i], 'size' => $f['size'][$i]];
    }
    return array_slice($o, 0, FOTO_MAX);
}

function salva_foto(array $f): string
{
    if ($f['err'] !== UPLOAD_ERR_OK) errore('Una foto non è stata caricata. Riprova.');
    if ($f['size'] > FOTO_PESO_MAX) errore('Una foto pesa più di 15 MB.');
    if (!is_uploaded_file($f['tmp']) && !defined('OK_TEST')) errore('Foto non valida.');
    $info = @getimagesize($f['tmp']);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) errore('Le foto devono essere JPG, PNG o WebP.');
    $img = match ($info[2]) {
        IMAGETYPE_JPEG => imagecreatefromjpeg($f['tmp']),
        IMAGETYPE_PNG => imagecreatefrompng($f['tmp']),
        IMAGETYPE_WEBP => imagecreatefromwebp($f['tmp']),
    };
    if (!$img) errore('Foto non leggibile.');
    // foto da telefono: rispetta l'orientamento
    if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
        $o = @exif_read_data($f['tmp'])['Orientation'] ?? 1;
        if ($o == 3) $img = imagerotate($img, 180, 0);
        elseif ($o == 6) $img = imagerotate($img, -90, 0);
        elseif ($o == 8) $img = imagerotate($img, 90, 0);
    }
    $rel = date('Y/m') . '/' . bin2hex(random_bytes(8));
    $dir = cartella_upload() . '/' . date('Y/m');
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    foreach (['l' => 1600, 's' => 600] as $suf => $lato) {
        $w = imagesx($img); $h = imagesy($img);
        $k = min(1, $lato / max($w, $h));
        $nw = (int)round($w * $k); $nh = (int)round($h * $k);
        $t = imagecreatetruecolor($nw, $nh);
        imagecopyresampled($t, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
        imagewebp($t, cartella_upload() . "/$rel-$suf.webp", $suf === 'l' ? 80 : 75);
        imagedestroy($t);
    }
    imagedestroy($img);
    return $rel;
}

function aggiungi_foto(int $annuncio, array $files, int $ordine = 0): void
{
    foreach ($files as $f) q('INSERT INTO foto (annuncio_id, file, ordine) VALUES (?,?,?)', [$annuncio, salva_foto($f), $ordine++]);
}

function elimina_file_foto(string $rel): void
{
    if (!str_contains($rel, '..')) foreach (['l', 's'] as $s) @unlink(cartella_upload() . "/$rel-$s.webp");
}
