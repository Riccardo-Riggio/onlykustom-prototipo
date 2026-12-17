<?php
/* OnlyKustom: unico punto d'ingresso. .htaccess manda qui tutto ciò che non è un file. */
declare(strict_types=1);

require __DIR__ . '/app/core.php';
require __DIR__ . '/app/annunci.php';
require __DIR__ . '/app/foto.php';
require __DIR__ . '/app/email.php';
require __DIR__ . '/app/stripe.php';
require __DIR__ . '/app/api.php';
require __DIR__ . '/app/admin.php';
require __DIR__ . '/app/pagina.php';

date_default_timezone_set('Europe/Rome');
if (cfg('debug')) { ini_set('display_errors', '1'); error_reporting(E_ALL); }

$percorso = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if (str_starts_with($percorso, '/api/')) api(substr($percorso, 5), $metodo);

    // vecchi indirizzi WordPress: /rtcl_listing/slug/ -> /moto/NNN-slug
    if (preg_match('#^/rtcl_listing/([^/]+)/?$#', $percorso, $m)) {
        $a = riga('SELECT * FROM annunci WHERE wp_slug=?', [$m[1]]);
        header('Location: ' . ($a && $a['stato'] === 'online' ? url_annuncio($a) : '/moto'), true, 301);
        exit;
    }
    $vecchi = ['/listings' => '/moto', '/listing-form' => '/vendi', '/my-account' => '/account', '/listing-category/moto-custom' => '/moto'];
    if (isset($vecchi[rtrim($percorso, '/')])) { header('Location: ' . $vecchi[rtrim($percorso, '/')], true, 301); exit; }

    // ritorno da Stripe Checkout
    if ($percorso === '/pagamento/ok') {
        $sid = (string)($_GET['s'] ?? '');
        $p = null;
        if (preg_match('/^cs_[A-Za-z0-9_]+$/', $sid)) { try { $p = conferma_sessione($sid); } catch (Throwable $e) { error_log((string)$e); } }
        header('Location: /account?' . ($p && $p['tipo'] === 'rinnovo' ? 'rinnovato=1' : 'inviato=1'), true, 303);
        exit;
    }
    if ($percorso === '/pagamento/annullato') { header('Location: /account?annullato=1', true, 303); exit; }

    if ($percorso === '/robots.txt') {
        header('Content-Type: text/plain; charset=utf-8');
        echo cfg('indicizza') ? "User-agent: *\nDisallow: /api/\nDisallow: /account\nDisallow: /admin\nSitemap: " . cfg('url') . "/sitemap.xml\n" : "User-agent: *\nDisallow: /\n";
        exit;
    }
    if ($percorso === '/sitemap.xml') {
        header('Content-Type: application/xml; charset=utf-8');
        echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        foreach (['/', '/moto', '/vendi', '/domande'] as $u) echo '<url><loc>' . h(cfg('url') . $u) . '</loc></url>';
        foreach (righe("SELECT numero, slug, aggiornato FROM annunci WHERE stato='online' AND (scade_il IS NULL OR scade_il > NOW())") as $a)
            echo '<url><loc>' . h(cfg('url') . url_annuncio($a)) . '</loc><lastmod>' . date('Y-m-d', strtotime($a['aggiornato'])) . '</lastmod></url>';
        echo '</urlset>';
        exit;
    }
    if ($percorso === '/cron') { require __DIR__ . '/app/cron.php'; cron_web(); }
    if ($percorso === '/installa' && is_dir(__DIR__ . '/install')) { define('OK_TEST', true); require __DIR__ . '/app/installa.php'; installa(); }

    avvia_sessione();
    mostra_pagina($percorso);
} catch (Throwable $e) {
    error_log('OnlyKustom: ' . $e);
    if (str_starts_with($percorso, '/api/')) json(['ok' => false, 'errore' => 'Qualcosa non ha funzionato. Riprova tra poco.'], 500);
    http_response_code(500);
    echo cfg('debug') ? '<pre>' . h((string)$e) . '</pre>' : 'Qualcosa non ha funzionato. Riprova tra poco.';
}
