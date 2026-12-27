<?php

require_once 'db.php';

class FilmService{

    //Requête commune : le film avec le nom de son genre
    private const SELECT_FILM = "
        SELECT films.*, genres.nom AS genre,
            (SELECT ROUND(AVG(note), 1) FROM critiques WHERE film_id = films.id) AS moyenne
        FROM films
        JOIN genres ON genres.id = films.genre_id
    ";

    public static function getAll(){
        $tmp = getDB()->query(self::SELECT_FILM . " ORDER BY films.titre");
        return $tmp->fetchAll(PDO::FETCH_ASSOC);
    }

    //Renvoie false si le film n'existe pas
    public static function getOne($id){
        $tmp = getDB()->prepare(self::SELECT_FILM . " WHERE films.id = ?");
        $tmp->execute([$id]);
        return $tmp->fetch(PDO::FETCH_ASSOC);
    }

    public static function getGenres(){
        $tmp = getDB()->query("SELECT * FROM genres ORDER BY nom");
        return $tmp->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function genreExists($id){
        $tmp = getDB()->prepare("SELECT id FROM genres WHERE id = ?");
        $tmp->execute([$id]);
        return $tmp->fetch() !== false;
    }

    public static function getByGenre($genreId){
        $tmp = getDB()->prepare(self::SELECT_FILM . " WHERE films.genre_id = ? ORDER BY films.titre");
        $tmp->execute([$genreId]);
        return $tmp->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function getCritiques($filmId){
        $tmp = getDB()->prepare("SELECT * FROM critiques WHERE film_id = ? ORDER BY cree_le DESC");
        $tmp->execute([$filmId]);
        return $tmp->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function add($data){
        $db = getDB();
        $tmp = $db->prepare("
            INSERT INTO films (genre_id, titre, realisateur, annee, synopsis, affiche_url, type, statut)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $tmp->execute(self::values($data));
        return $db->lastInsertId();
    }

    public static function update($id, $data){
        $tmp = getDB()->prepare("
            UPDATE films SET genre_id=?, titre=?, realisateur=?, annee=?, synopsis=?, affiche_url=?, type=?, statut=?
            WHERE id=?
        ");
        $tmp->execute([...self::values($data), $id]);
    }

    public static function delete($id){
        $tmp = getDB()->prepare("DELETE FROM films WHERE id = ?");
        $tmp->execute([$id]);
    }

    public static function addCritique($filmId, $data){
        $db = getDB();
        $tmp = $db->prepare("INSERT INTO critiques (film_id, auteur, note, commentaire) VALUES (?, ?, ?, ?)");
        $tmp->execute([$filmId, $data['auteur'], $data['note'], $data['commentaire'] ?? null]);
        return $db->lastInsertId();
    }

    private static function values($data){
        return [
            $data['genre_id'], $data['titre'], $data['realisateur'], $data['annee'],
            //Un champ vide est enregistré comme NULL
            ($data['synopsis'] ?? '') ?: null, ($data['affiche_url'] ?? '') ?: null,
            $data['type'] ?? 'film', $data['statut'] ?? 'vu'
        ];
    }
}
