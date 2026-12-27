import { useEffect, useState } from 'react'

const API = 'http://localhost/cinelog-api/api.php'

// Appelle l'API et renvoie les données, ou une erreur
function useApi(requete) {
  const [resultat, setResultat] = useState({})

  useEffect(() => {
    let actif = true // évite d'afficher une réponse arrivée trop tard
    fetch(`${API}?${requete}`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`Erreur ${reponse.status}`)
        return reponse.json()
      })
      .then((donnees) => actif && setResultat({ requete, donnees }))
      .catch((e) => actif && setResultat({ requete, erreur: e.message }))
    return () => { actif = false }
  }, [requete])

  // Tant que la réponse ne correspond pas à la demande, on charge
  return resultat.requete === requete ? resultat : {}
}

function Etat({ api }) {
  if (api.erreur) return <p>Impossible de charger : {api.erreur}</p>
  if (!api.donnees) return <p>Chargement…</p>
  return null
}

function Grille({ genreId, ouvrir }) {
  const films = useApi(genreId ? `action=getFilmsByGenre&id=${genreId}` : 'action=getFilms')

  return (
    <>
      <Etat api={films} />
      {films.donnees?.length === 0 && <p>Aucun film dans ce genre.</p>}
      <div className="grille">
        {films.donnees?.map((film) => (
          <button className="carte" key={film.id} onClick={() => ouvrir(film.id)}>
            <h2>{film.titre}</h2>
            <p>{film.realisateur} · {film.annee}</p>
            <span>{film.genre}</span>
          </button>
        ))}
      </div>
    </>
  )
}

function Fiche({ id, retour }) {
  const film = useApi(`action=getFilm&id=${id}`)
  const critiques = useApi(`action=getCritiques&id=${id}`)

  return (
    <>
      <button onClick={retour}>← Retour</button>
      <Etat api={film} />
      {film.donnees && (
        <>
          <h2>{film.donnees.titre}</h2>
          <p>{film.donnees.realisateur} · {film.donnees.annee} · {film.donnees.genre}</p>
          <p>{film.donnees.synopsis ?? 'Pas encore de synopsis.'}</p>
        </>
      )}
      <h3>Critiques</h3>
      <Etat api={critiques} />
      {critiques.donnees?.length === 0 && <p>Aucune critique.</p>}
      {critiques.donnees?.map((c) => (
        <article className="carte" key={c.id}>
          <strong>{c.auteur} · {c.note}/5</strong>
          <p>{c.commentaire}</p>
        </article>
      ))}
    </>
  )
}

export default function App() {
  const [genreId, setGenreId] = useState('')
  const [filmId, setFilmId] = useState(null)
  const genres = useApi('action=getGenres')

  return (
    <main>
      <h1>CinéLog</h1>
      {filmId ? (
        <Fiche id={filmId} retour={() => setFilmId(null)} />
      ) : (
        <>
          <select value={genreId} onChange={(e) => setGenreId(e.target.value)} aria-label="Genre">
            <option value="">Tous les genres</option>
            {genres.donnees?.map((g) => (
              <option key={g.id} value={g.id}>{g.nom}</option>
            ))}
          </select>
          <Grille genreId={genreId} ouvrir={setFilmId} />
        </>
      )}
    </main>
  )
}
