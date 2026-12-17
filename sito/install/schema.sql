-- OnlyKustom: schema MySQL (Aruba, MySQL 8 / MariaDB). Caricare da phpMyAdmin.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS utenti (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  telefono VARCHAR(40) NULL,
  ruolo ENUM('venditore','admin') NOT NULL DEFAULT 'venditore',
  reset_token CHAR(64) NULL,
  reset_scade DATETIME NULL,
  creato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_accesso DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Campi dell'annuncio uguali al sito attuale (plugin Classified Listing):
-- titolo, categoria, prezzo, marca, modello, anno di immatricolazione, cilindrata (cc),
-- chilometraggio (km), stile della moto, provincia, regione, descrizione, foto, telefono, venditore.
CREATE TABLE IF NOT EXISTS annunci (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero INT UNSIGNED NOT NULL UNIQUE,
  slug VARCHAR(190) NOT NULL,
  utente_id INT UNSIGNED NULL,
  titolo VARCHAR(190) NOT NULL,
  categoria VARCHAR(60) NOT NULL DEFAULT 'Moto custom',
  prezzo INT UNSIGNED NOT NULL,
  marca VARCHAR(60) NULL,
  modello VARCHAR(120) NULL,
  anno SMALLINT UNSIGNED NULL,
  cilindrata SMALLINT UNSIGNED NULL,
  km INT UNSIGNED NULL,
  stile VARCHAR(60) NULL,
  provincia VARCHAR(80) NULL,
  regione VARCHAR(60) NOT NULL,
  descrizione TEXT NULL,
  telefono VARCHAR(40) NOT NULL,
  venditore VARCHAR(120) NOT NULL,
  stato ENUM('in_pagamento','in_approvazione','online','rifiutato','sospeso','scaduto','eliminato') NOT NULL DEFAULT 'in_pagamento',
  durata_giorni SMALLINT UNSIGNED NULL,      -- NULL = senza scadenza (solo annunci del pannello)
  pubblicato_il DATETIME NULL,
  scade_il DATETIME NULL,
  avviso_scadenza DATETIME NULL,             -- email "scade tra 3 giorni" inviata
  motivo_rifiuto VARCHAR(255) NULL,
  wp_id INT UNSIGNED NULL,                   -- id sul vecchio sito WordPress
  wp_slug VARCHAR(190) NULL,                 -- per i redirect /rtcl_listing/slug/
  creato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  aggiornato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY (stato), KEY (utente_id), KEY (wp_slug),
  CONSTRAINT fk_ann_ut FOREIGN KEY (utente_id) REFERENCES utenti(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS foto (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  annuncio_id INT UNSIGNED NOT NULL,
  file VARCHAR(190) NOT NULL,               -- percorso sotto /uploads (senza -l/-s .webp)
  ordine SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  KEY (annuncio_id, ordine),
  CONSTRAINT fk_foto_ann FOREIGN KEY (annuncio_id) REFERENCES annunci(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pagamenti Stripe: pubblicazione = importo bloccato (capture manuale) e addebitato all'approvazione;
-- rinnovo = addebito immediato.
CREATE TABLE IF NOT EXISTS pagamenti (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  annuncio_id INT UNSIGNED NOT NULL,
  utente_id INT UNSIGNED NULL,
  tipo ENUM('pubblicazione','rinnovo') NOT NULL,
  giorni SMALLINT UNSIGNED NOT NULL,
  importo INT UNSIGNED NOT NULL,            -- centesimi
  stripe_session VARCHAR(255) NULL,
  stripe_pi VARCHAR(255) NULL,
  stato ENUM('creato','bloccato','addebitato','annullato','fallito') NOT NULL DEFAULT 'creato',
  bloccato_il DATETIME NULL,
  creato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  aggiornato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY (annuncio_id), KEY (stripe_session), KEY (stripe_pi),
  CONSTRAINT fk_pag_ann FOREIGN KEY (annuncio_id) REFERENCES annunci(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Visite e "numero mostrato", un contatore per giorno
CREATE TABLE IF NOT EXISTS visite (
  annuncio_id INT UNSIGNED NOT NULL,
  giorno DATE NOT NULL,
  visite INT UNSIGNED NOT NULL DEFAULT 0,
  telefono INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (annuncio_id, giorno),
  CONSTRAINT fk_vis_ann FOREIGN KEY (annuncio_id) REFERENCES annunci(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS segnalazioni (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  annuncio_id INT UNSIGNED NOT NULL,
  motivo VARCHAR(500) NOT NULL,
  email VARCHAR(190) NULL,
  stato ENUM('aperta','archiviata') NOT NULL DEFAULT 'aperta',
  creato DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY (stato),
  CONSTRAINT fk_seg_ann FOREIGN KEY (annuncio_id) REFERENCES annunci(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Limite ai tentativi (accesso, segnalazioni, registrazioni)
CREATE TABLE IF NOT EXISTS tentativi (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chiave VARCHAR(190) NOT NULL,
  quando DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY (chiave, quando)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Eventi Stripe già elaborati (il webhook può arrivare due volte)
CREATE TABLE IF NOT EXISTS eventi_stripe (
  id VARCHAR(255) PRIMARY KEY,
  ricevuto DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
