CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(30)  NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user'
);

CREATE TABLE IF NOT EXISTS incidents (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  location    VARCHAR(80)  NOT NULL,
  category    VARCHAR(30)  NOT NULL,
  priority    VARCHAR(10)  NOT NULL DEFAULT 'moyenne',
  status      VARCHAR(10)  NOT NULL DEFAULT 'nouveau',
  description TEXT         NOT NULL DEFAULT '',
  created_by  VARCHAR(30)  NOT NULL DEFAULT 'admin',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO incidents (title, location, category, priority, status) VALUES
  ('Projecteur en panne', 'Salle B12', 'materiel', 'haute', 'nouveau'),
  ('Pas de connexion Internet', 'Labo 3', 'reseau', 'haute', 'en_cours'),
  ('Clavier défectueux', 'Labo 1', 'materiel', 'basse', 'resolu');
