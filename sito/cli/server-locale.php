<?php
/* Prova in locale senza Apache: php -S localhost:8080 cli/server-locale.php (dalla cartella sito/) */
$p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/(app|install|cli)(/|$)#', $p)) { http_response_code(403); exit; }
if ($p !== '/' && is_file(__DIR__ . '/..' . $p)) return false;
require __DIR__ . '/../index.php';
