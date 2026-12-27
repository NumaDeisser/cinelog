SET NAMES utf8mb4;
CREATE DATABASE cinelog CHARACTER SET utf8mb4;
USE cinelog;

CREATE TABLE genres (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE films (
  id INT AUTO_INCREMENT PRIMARY KEY,
  genre_id INT NOT NULL,
  titre VARCHAR(150) NOT NULL,
  realisateur VARCHAR(100) NOT NULL,
  annee SMALLINT NOT NULL,
  synopsis TEXT,
  affiche_url VARCHAR(255),
  FOREIGN KEY (genre_id) REFERENCES genres(id)
);

CREATE TABLE critiques (
  id INT AUTO_INCREMENT PRIMARY KEY,
  film_id INT NOT NULL,
  auteur VARCHAR(50) NOT NULL,
  note TINYINT NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire TEXT,
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (film_id) REFERENCES films(id) ON DELETE CASCADE
);

INSERT INTO genres (nom) VALUES ('Science-fiction'), ('Comédie');

INSERT INTO films (genre_id, titre, realisateur, annee) VALUES
  (1, 'Interstellar', 'Christopher Nolan', 2014),
  (2, 'Le Dîner de cons', 'Francis Veber', 1998);

INSERT INTO critiques (film_id, auteur, note, commentaire) VALUES
  (1, 'Numa', 5, 'Exemple de critique');
