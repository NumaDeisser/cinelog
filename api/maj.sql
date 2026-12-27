SET NAMES utf8mb4;
USE cinelog;

ALTER TABLE films
  ADD type ENUM('film','serie') NOT NULL DEFAULT 'film',
  ADD statut ENUM('vu','a_voir') NOT NULL DEFAULT 'vu';

INSERT INTO films (genre_id, titre, realisateur, annee, type, statut)
SELECT g.id, s.titre, s.createur, s.annee, 'serie', s.statut FROM (
  SELECT 'Science-fiction' AS genre, 'Stranger Things' AS titre, 'Les frères Duffer' AS createur, 2016 AS annee, 'vu' AS statut
  UNION ALL SELECT 'Comédie', 'The Office', 'Greg Daniels', 2005, 'a_voir'
  UNION ALL SELECT 'Thriller', 'Breaking Bad', 'Vince Gilligan', 2008, 'vu'
  UNION ALL SELECT 'Animation', 'Arcane', 'Christian Linke et Alex Yee', 2021, 'a_voir'
) AS s JOIN genres g ON g.nom = s.genre;
