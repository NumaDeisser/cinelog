<?php

require_once 'filmService.php';

header('Content-Type: application/json; charset=utf-8');
//CORS : autorise la PWA (autre adresse) à appeler l'API
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

//Envoie le statut HTTP et le JSON, puis arrête le script
function reply($status, $data = null){
    http_response_code($status);
    if($data !== null) echo json_encode($data);
    exit;
}

//Vérifie les champs d'un film
function checkFilm($data){
    foreach(['titre', 'realisateur', 'annee', 'genre_id'] as $key){
        if(empty($data[$key])) reply(400, ['error' => "Champ manquant : $key"]);
    }
    if(!ctype_digit((string)$data['annee']) || $data['annee'] < 1888 || $data['annee'] > 2100){
        reply(400, ['error' => 'Année invalide']);
    }
    if(!in_array($data['type'] ?? 'film', ['film', 'serie'], true)) reply(400, ['error' => 'Type invalide']);
    if(!in_array($data['statut'] ?? 'vu', ['vu', 'a_voir'], true)) reply(400, ['error' => 'Statut invalide']);
    if(!empty($data['affiche_url']) && !preg_match('#^https?://#', $data['affiche_url'])){
        reply(400, ['error' => "L'adresse de l'affiche doit commencer par http"]);
    }
    if(!FilmService::genreExists($data['genre_id'])) reply(400, ['error' => 'Genre inconnu']);
}

//Renvoie le film ou une erreur 400 / 404
function findFilm($id){
    if(!$id) reply(400, ['error' => 'Paramètre id manquant']);
    $film = FilmService::getOne($id);
    if(!$film) reply(404, ['error' => 'Film introuvable']);
    return $film;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;
$id = $_GET['id'] ?? null;

try{
    switch($method){

        case 'OPTIONS': //Requête de vérification du navigateur (CORS)
            reply(204);

        case 'GET':
            if($action == 'getFilms') reply(200, FilmService::getAll());
            if($action == 'getFilm') reply(200, findFilm($id));
            if($action == 'getGenres') reply(200, FilmService::getGenres());
            if($action == 'getFilmsByGenre'){
                if(!$id || !FilmService::genreExists($id)) reply(404, ['error' => 'Genre introuvable']);
                reply(200, FilmService::getByGenre($id));
            }
            if($action == 'getCritiques'){
                findFilm($id);
                reply(200, FilmService::getCritiques($id));
            }
            break;

        case 'POST':
            if($action == 'addFilm'){
                checkFilm($_POST);
                reply(201, ['id' => FilmService::add($_POST)]);
            }
            if($action == 'addCritique'){
                findFilm($id);
                $note = $_POST['note'] ?? '';
                if(empty($_POST['auteur']) || !in_array($note, ['1','2','3','4','5'], true)){
                    reply(400, ['error' => 'Auteur requis et note de 1 à 5']);
                }
                reply(201, ['id' => FilmService::addCritique($id, $_POST)]);
            }
            break;

        case 'PUT':
            if($action == 'updateFilm'){
                findFilm($id);
                parse_str(file_get_contents('php://input'), $data);
                checkFilm($data);
                FilmService::update($id, $data);
                reply(200, FilmService::getOne($id));
            }
            break;

        case 'DELETE':
            if($action == 'deleteFilm'){
                findFilm($id);
                FilmService::delete($id);
                reply(204);
            }
            break;

        default:
            reply(405, ['error' => 'Méthode non autorisée']);
    }
    reply(400, ['error' => 'Action inconnue']);
}catch(PDOException $e){
    reply(500, ['error' => 'Erreur de base de données']);
}
