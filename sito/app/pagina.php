<?php
/* OnlyKustom: guscio HTML di ogni pagina. Il contenuto lo disegna assets/app.js (stessa grafica del prototipo);
   qui il server mette titolo, descrizione, Open Graph, dati strutturati e i dati degli annunci. */
declare(strict_types=1);

const TITOLI = [
    '' => 'OnlyKustom: compra e vendi moto custom e Harley-Davidson tra privati',
    'moto' => 'Moto custom e Harley-Davidson usate in vendita, OnlyKustom',
    'vendi' => 'Vendi la tua moto, OnlyKustom',
    'pubblica' => 'Pubblica il tuo annuncio, OnlyKustom',
    'domande' => 'Domande frequenti, OnlyKustom',
    'accedi' => 'Accedi, OnlyKustom',
    'legale' => 'Note legali, OnlyKustom',
    'account' => 'I tuoi annunci, OnlyKustom',
    'password' => 'Nuova password, OnlyKustom',
    'admin' => 'Pannello, OnlyKustom',
];
const DESCRIZIONE = 'Compra e vendi moto custom e Harley-Davidson da privato a privato. Annunci con foto, prezzo, anno e regione; pubblichi la tua moto da 9,99 €.';

function mostra_pagina(string $percorso): never
{
    $seg = explode('/', trim($percorso, '/'));
    $p = $seg[0] ?? '';
    $stato = 200;
    $titolo = TITOLI[$p] ?? null;
    $desc = DESCRIZIONE;
    $og = null;
    $ld = null;
    $canon = cfg('url') . ($p === '' ? '/' : '/' . trim($percorso, '/'));
    $privata = in_array($p, ['account', 'admin', 'password', 'pagamento'], true);

    if ($p === 'moto' && isset($seg[1])) {
        $n = (int)$seg[1];
        $a = $n ? riga("SELECT * FROM annunci WHERE numero=? AND stato='online' AND (scade_il IS NULL OR scade_il > NOW())", [$n]) : null;
        if ($a) {
            if ('/' . trim($percorso, '/') !== url_annuncio($a)) { header('Location: ' . url_annuncio($a), true, 301); exit; }
            $titolo = $a['titolo'] . ' in vendita, OnlyKustom';
            $desc = $a['titolo'] . ', ' . euro((int)$a['prezzo']) . ', ' . $a['regione'] . '. Moto custom in vendita su OnlyKustom.';
            $foto = foto_annuncio((int)$a['id']);
            $og = $foto ? cfg('url') . '/uploads/' . $foto[0] . '-l.webp' : null;
            $ld = [
                '@context' => 'https://schema.org', '@type' => 'Product', 'name' => $a['titolo'],
                'description' => mb_substr((string)$a['descrizione'], 0, 500), 'image' => $og,
                'offers' => ['@type' => 'Offer', 'price' => (int)$a['prezzo'], 'priceCurrency' => 'EUR', 'availability' => 'https://schema.org/InStock', 'url' => $canon],
            ];
            if ($a['marca']) $ld['brand'] = ['@type' => 'Brand', 'name' => $a['marca']];
        } else {
            $titolo = null;
        }
    }
    if ($p === 'pagamento') $titolo = 'Pagamento, OnlyKustom';
    if ($titolo === null) { $stato = 404; $titolo = 'Pagina non trovata, OnlyKustom'; }

    $u = utente();
    $dati = [
        'moto' => annunci_online(),
        'utente' => $u ? ['nome' => $u['nome'], 'ruolo' => $u['ruolo']] : null,
        'csrf' => $_SESSION['csrf'],
        'campi' => ['marche' => MARCHE, 'stili' => STILI, 'regioni' => REGIONI],
        'tariffe' => array_map(fn($t) => ['euro' => euro_cent($t['importo']), 'etichetta' => $t['etichetta']], cfg('tariffe')),
        'azienda' => cfg('azienda'),
    ];
    $noindex = !cfg('indicizza') || $privata || $stato === 404;

    http_response_code($stato);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: SAMEORIGIN');
    $kit = cfg('adobe_kit');
    ?>
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($titolo) ?></title>
<meta name="description" id="mdesc" content="<?= h($desc) ?>">
<?php if ($noindex): ?><meta name="robots" content="noindex, nofollow">
<?php else: ?><link rel="canonical" href="<?= h($canon) ?>">
<?php endif; ?>
<meta property="og:site_name" content="OnlyKustom">
<meta property="og:title" content="<?= h($titolo) ?>">
<meta property="og:description" content="<?= h($desc) ?>">
<meta property="og:url" content="<?= h($canon) ?>">
<meta property="og:locale" content="it_IT">
<?php if ($og): ?><meta property="og:type" content="product"><meta property="og:image" content="<?= h($og) ?>">
<?php else: ?><meta property="og:type" content="website">
<?php endif; ?>
<link rel="icon" href="/img/favicon.svg?v=2" type="image/svg+xml">
<?php if ($kit): ?><link rel="stylesheet" href="https://use.typekit.net/<?= h($kit) ?>.css">
<?php endif; ?>
<link rel="stylesheet" href="/assets/site.css?v=<?= filemtime(OK_ROOT . '/assets/site.css') ?>">
<?php if ($ld): ?><script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
<?php endif; ?>
</head>
<body><?php
    // apertura con la ruota alata: solo alla prima pagina aperta (come nel prototipo, dove non si ricaricava)
    $esterno = parse_url($_SERVER['HTTP_REFERER'] ?? '', PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '');
    if (!$privata && $esterno) readfile(__DIR__ . '/viste/apertura.html');
    echo "\n";
    readfile(__DIR__ . '/viste/testata.html');
    ?>
<main id="main" tabindex="-1"><?php if ($p === '' || $p === 'moto'): ?><noscript><ul><?php foreach ($dati['moto'] as $m): ?><li><a href="<?= h($m['url']) ?>"><?= h($m['mod']) ?>, <?= h(euro($m['p'])) ?>, <?= h($m['reg']) ?></a></li><?php endforeach; ?></ul></noscript><?php endif; ?></main>
<footer id="footer"></footer>
<div class="mbar" id="mbar" hidden></div>
<script>window.OK=<?= json_encode($dati, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?>;</script>
<script src="/assets/storie.js?v=<?= filemtime(OK_ROOT . '/assets/storie.js') ?>"></script>
<script src="/assets/app.js?v=<?= filemtime(OK_ROOT . '/assets/app.js') ?>"></script>
</body>
</html>
<?php
    exit;
}
