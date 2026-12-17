<?php
/* OnlyKustom: annunci (lettura, formato per le pagine, elenchi dei campi). */
declare(strict_types=1);

/* Voci dei campi copiate dal sito attuale onlykustom.it (filtri del plugin Classified Listing, 17/12/2026) */
const MARCHE = ['Aprilia', 'BMW', 'BSA', 'Buell', 'Ducati', 'Harley-Davidson', 'Honda', 'Husqvarna', 'Indian', 'Kawasaki', 'KTM', 'Moto Guzzi', 'Moto Morini', 'MV Agusta', 'Norton', 'Royal Enfield', 'Suzuki', 'Triumph', 'Victory', 'Yamaha', 'Altra marca'];
const STILI = ['Bobber', 'Café racer', 'Chopper', 'Cruiser', 'Bagger', 'Scrambler', 'Tracker', 'Brat style', 'Custom', 'Originale di serie', 'Altro'];
const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', 'Valle d\'Aosta', 'Veneto'];

function url_annuncio(array $a): string { return '/moto/' . pad3((int)$a['numero']) . '-' . $a['slug']; }

/* foto: /uploads/<file>-l.webp (grande) e -s.webp (miniatura) */
function foto_annuncio(int $id): array
{
    return array_column(righe('SELECT file FROM foto WHERE annuncio_id=? ORDER BY ordine, id', [$id]), 'file');
}

/* "1 mese fa", come sul sito attuale */
function tempo_fa(?string $d): string
{
    if (!$d) return '';
    $s = time() - strtotime($d);
    if ($s < 3600) return 'pochi minuti fa';
    if ($s < 86400) { $n = intdiv($s, 3600); return $n == 1 ? '1 ora fa' : "$n ore fa"; }
    $g = intdiv($s, 86400);
    if ($g < 7) return $g == 1 ? '1 giorno fa' : "$g giorni fa";
    if ($g < 30) { $n = intdiv($g, 7); return $n == 1 ? '1 settimana fa' : "$n settimane fa"; }
    if ($g < 365) { $n = intdiv($g, 30); return $n == 1 ? '1 mese fa' : "$n mesi fa"; }
    $n = intdiv($g, 365); return $n == 1 ? '1 anno fa' : "$n anni fa";
}

/* formato usato dal JavaScript delle pagine (stessi nomi del prototipo) */
function per_pagina(array $a, bool $privato = false): array
{
    $gal = foto_annuncio((int)$a['id']);
    $o = [
        'n' => (int)$a['numero'],
        'url' => url_annuncio($a),
        'mod' => $a['titolo'],
        'p' => (int)$a['prezzo'],
        'q' => tempo_fa($a['pubblicato_il']),
        'cat' => $a['categoria'],
        'mar' => $a['marca'],
        'mo2' => $a['modello'],
        'anno' => $a['anno'] !== null ? (int)$a['anno'] : null,
        'cc' => $a['cilindrata'] !== null ? (int)$a['cilindrata'] : null,
        'km' => $a['km'] !== null ? (int)$a['km'] : null,
        'sti' => $a['stile'],
        'prov' => $a['provincia'],
        'reg' => $a['regione'],
        'd' => $a['descrizione'],
        'ven' => $a['venditore'],
        'gal' => $gal,
    ];
    if ($privato) {
        $o += [
            'id' => (int)$a['id'],
            'stato' => $a['stato'],
            'tel' => $a['telefono'],
            'scade' => $a['scade_il'],
            'pubblicato' => $a['pubblicato_il'],
            'durata' => $a['durata_giorni'] !== null ? (int)$a['durata_giorni'] : null,
            'motivo' => $a['motivo_rifiuto'],
        ];
    }
    return $o;
}

function annunci_online(): array
{
    $r = righe("SELECT * FROM annunci WHERE stato='online' AND (scade_il IS NULL OR scade_il > NOW()) ORDER BY pubblicato_il DESC, numero DESC");
    return array_map('per_pagina', $r);
}

function annuncio_per_numero(int $n): ?array { return riga('SELECT * FROM annunci WHERE numero=?', [$n]); }

function prossimo_numero(): int { return (int)valore('SELECT COALESCE(MAX(numero),0)+1 FROM annunci'); }

/* visite degli ultimi N giorni, per le barre dell'area personale */
function visite_giorni(int $id, int $giorni = 14): array
{
    $r = righe('SELECT giorno, visite FROM visite WHERE annuncio_id=? AND giorno > DATE_SUB(CURDATE(), INTERVAL ? DAY)', [$id, $giorni]);
    $m = array_column($r, 'visite', 'giorno');
    $o = [];
    for ($i = $giorni - 1; $i >= 0; $i--) $o[] = (int)($m[date('Y-m-d', strtotime("-$i day"))] ?? 0);
    return $o;
}
function totali_visite(int $id, int $giorni = 30): array
{
    $r = riga('SELECT COALESCE(SUM(visite),0) v, COALESCE(SUM(telefono),0) t FROM visite WHERE annuncio_id=? AND giorno > DATE_SUB(CURDATE(), INTERVAL ? DAY)', [$id, $giorni]);
    return ['visite' => (int)$r['v'], 'telefono' => (int)$r['t']];
}
function conta(int $id, string $col): void
{
    $col = $col === 'telefono' ? 'telefono' : 'visite';
    q("INSERT INTO visite (annuncio_id, giorno, $col) VALUES (?, CURDATE(), 1) ON DUPLICATE KEY UPDATE $col = $col + 1", [$id]);
}

/* controlla i campi dell'annuncio (venditore e pannello) */
function campi_annuncio(bool $admin = false): array
{
    $e = [];
    $d = [
        'titolo' => campo('titolo', 120),
        'prezzo' => intero('prezzo'),
        'marca' => campo('marca', 60) ?: null,
        'modello' => campo('modello', 120) ?: null,
        'anno' => intero('anno'),
        'cilindrata' => intero('cilindrata'),
        'km' => intero('km'),
        'stile' => campo('stile', 60) ?: null,
        'provincia' => campo('provincia', 80) ?: null,
        'regione' => campo('regione', 60),
        'descrizione' => campo('descrizione', 5000),
        'telefono' => campo('telefono', 40),
    ];
    if ($d['titolo'] === '') $e['titolo'] = 'Scrivi il titolo.';
    if (!$d['prezzo']) $e['prezzo'] = 'Scrivi il prezzo che chiedi.';
    if ($d['marca'] !== null && !in_array($d['marca'], MARCHE, true)) $e['marca'] = 'Scegli la marca dall\'elenco.';
    if ($d['stile'] !== null && !in_array($d['stile'], STILI, true)) $e['stile'] = 'Scegli lo stile dall\'elenco.';
    if (!in_array($d['regione'], REGIONI, true)) $e['regione'] = 'Scegli la regione.';
    if ($d['anno'] !== null && ($d['anno'] < 1900 || $d['anno'] > (int)date('Y') + 1)) $e['anno'] = 'Controlla l\'anno.';
    if (strlen(preg_replace('/\D/', '', $d['telefono'])) < 9) $e['telefono'] = 'Scrivi il numero a cui chiamarti.';
    return [$d, $e];
}
