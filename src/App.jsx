import { useEffect, useState } from 'react'

const API = 'http://localhost/cinelog-api/api.php'
const ONGLETS = { film: 'Films', serie: 'Séries', a_voir: 'À voir', top: 'Top 5' }

// Lit des données (GET). Changer "version" recharge les données.
function useApi(requete, version = 0) {
  const [resultat, setResultat] = useState({})

  useEffect(() => {
    let actif = true
    fetch(`${API}?${requete}`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`Erreur ${reponse.status}`)
        return reponse.json()
      })
      .then((donnees) => actif && setResultat({ requete, donnees }))
      .catch((e) => actif && setResultat({ requete, erreur: e.message }))
    return () => { actif = false }
  }, [requete, version])

  return resultat.requete === requete ? resultat : {}
}

// Modifie des données (POST, PUT, DELETE)
async function envoyer(methode, requete, champs) {
  const reponse = await fetch(`${API}?${requete}`, {
    method: methode,
    body: champs && new URLSearchParams(champs),
  })
  if (!reponse.ok) throw new Error((await reponse.json()).error)
}

function Etat({ api }) {
  if (api.erreur) return <p>Impossible de charger : {api.erreur}</p>
  if (!api.donnees) return <p>Chargement…</p>
  return null
}

function Affiche({ film }) {
  return film.affiche_url
    ? <img className="affiche" src={film.affiche_url} alt={`Affiche de ${film.titre}`} />
    : <div className="affiche vide">{film.titre}</div>
}

function Formulaire({ methode, requete, bouton, apres, children }) {
  const [message, setMessage] = useState('')

  async function soumettre(e) {
    e.preventDefault()
    const formulaire = e.target
    try {
      await envoyer(methode, requete, new FormData(formulaire))
      if (methode === 'POST') formulaire.reset()
      setMessage('Enregistré !')
      apres()
    } catch (erreur) {
      setMessage(`Échec : ${erreur.message}`)
    }
  }

  return (
    <form className="panneau" onSubmit={soumettre}>
      {children}
      <button className="principal">{bouton}</button>
      {message && <p>{message}</p>}
    </form>
  )
}

// Champs communs à l'ajout et à la modification
function Champs({ film = {}, genres }) {
  return (
    <>
      <input name="titre" placeholder="Titre" defaultValue={film.titre} maxLength="150" required />
      <input name="realisateur" placeholder="Réalisateur ou créateur" defaultValue={film.realisateur} maxLength="100" required />
      <input name="annee" type="number" min="1888" max="2100" placeholder="Année" defaultValue={film.annee} required />
      <select name="type" defaultValue={film.type ?? 'film'} aria-label="Type">
        <option value="film">Film</option>
        <option value="serie">Série</option>
      </select>
      <select name="genre_id" defaultValue={film.genre_id ?? ''} required aria-label="Genre">
        <option value="" disabled>Genre</option>
        {genres.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
      </select>
      <select name="statut" defaultValue={film.statut ?? 'vu'} aria-label="Statut">
        <option value="vu">Déjà vu</option>
        <option value="a_voir">À voir</option>
      </select>
      <input name="affiche_url" type="url" placeholder="Adresse de l'affiche (https://…)" defaultValue={film.affiche_url ?? ''} maxLength="255" />
      <textarea name="synopsis" placeholder="Synopsis" defaultValue={film.synopsis ?? ''} />
    </>
  )
}

function Accueil({ onglet, ouvrir }) {
  const [genreId, setGenreId] = useState('')
  const [recherche, setRecherche] = useState('')
  const [version, setVersion] = useState(0)
  const genres = useApi('action=getGenres')
  const films = useApi(genreId ? `action=getFilmsByGenre&id=${genreId}` : 'action=getFilms', version)

  const texte = recherche.trim().toLowerCase()
  let visibles = (films.donnees ?? []).filter((f) =>
    `${f.titre} ${f.realisateur}`.toLowerCase().includes(texte))

  if (onglet === 'top') {
    visibles = visibles.filter((f) => f.moyenne).sort((a, b) => b.moyenne - a.moyenne).slice(0, 5)
  } else if (onglet === 'a_voir') {
    visibles = visibles.filter((f) => f.statut === 'a_voir')
  } else {
    visibles = visibles.filter((f) => f.type === onglet)
  }

  return (
    <>
      <div className="filtres">
        <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)}
          placeholder="Chercher un titre ou un nom" aria-label="Recherche" />
        <select value={genreId} onChange={(e) => setGenreId(e.target.value)} aria-label="Filtrer par genre">
          <option value="">Tous les genres</option>
          {genres.donnees?.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
        </select>
      </div>

      <Etat api={films} />
      {films.donnees && visibles.length === 0 && <p>Rien à afficher ici.</p>}
      <div className="grille">
        {visibles.map((film, rang) => (
          <button className="carte" key={film.id} onClick={() => ouvrir(film.id)}>
            <Affiche film={film} />
            <strong>{onglet === 'top' && `${rang + 1}. `}{film.titre}</strong>
            <span>{film.annee} · {film.moyenne ? `★ ${film.moyenne}` : 'Pas noté'}</span>
          </button>
        ))}
      </div>

      {genres.donnees && (
        <details>
          <summary>+ Ajouter un film ou une série</summary>
          <Formulaire methode="POST" requete="action=addFilm" bouton="Ajouter" apres={() => setVersion(version + 1)}>
            <Champs genres={genres.donnees} />
          </Formulaire>
        </details>
      )}
    </>
  )
}

function Fiche({ id, retour }) {
  const [version, setVersion] = useState(0)
  const [erreur, setErreur] = useState('')
  const film = useApi(`action=getFilm&id=${id}`, version)
  const critiques = useApi(`action=getCritiques&id=${id}`, version)
  const genres = useApi('action=getGenres')
  const f = film.donnees
  const recharger = () => setVersion(version + 1)

  async function agir(action) {
    try {
      setErreur('')
      await action()
    } catch (e) {
      setErreur(`Échec : ${e.message}`)
    }
  }

  const changerStatut = () => agir(async () => {
    await envoyer('PUT', `action=updateFilm&id=${id}`, {
      titre: f.titre, realisateur: f.realisateur, annee: f.annee, genre_id: f.genre_id,
      type: f.type, statut: f.statut === 'vu' ? 'a_voir' : 'vu',
      synopsis: f.synopsis ?? '', affiche_url: f.affiche_url ?? '',
    })
    recharger()
  })

  const supprimer = () => agir(async () => {
    if (!window.confirm(`Supprimer « ${f.titre} » et ses critiques ?`)) return
    await envoyer('DELETE', `action=deleteFilm&id=${id}`)
    retour()
  })

  return (
    <>
      <button onClick={retour}>← Retour</button>
      <Etat api={film} />
      {f && (
        <div className="fiche">
          <Affiche film={f} />
          <div>
            <h2>{f.titre}</h2>
            <p>{f.realisateur} · {f.annee} · {f.genre}</p>
            <p className="note">{f.moyenne ? `★ ${f.moyenne} / 5` : 'Pas encore noté'}</p>
            <p>{f.synopsis ?? 'Pas encore de synopsis.'}</p>
            <div className="actions">
              <button onClick={changerStatut}>{f.statut === 'vu' ? 'Remettre « À voir »' : '✓ Marquer comme vu'}</button>
              <button className="danger" onClick={supprimer}>Supprimer</button>
            </div>
            {erreur && <p>{erreur}</p>}
          </div>
        </div>
      )}

      {f && genres.donnees && (
        <details>
          <summary>Modifier</summary>
          <Formulaire key={f.statut} methode="PUT" requete={`action=updateFilm&id=${id}`} bouton="Enregistrer" apres={recharger}>
            <Champs film={f} genres={genres.donnees} />
          </Formulaire>
        </details>
      )}

      <h3>Critiques</h3>
      <Etat api={critiques} />
      {critiques.donnees?.length === 0 && <p>Aucune critique.</p>}
      {critiques.donnees?.map((c) => (
        <article className="panneau" key={c.id}>
          <strong>{c.auteur} · <span className="note">{'★'.repeat(c.note)}{'☆'.repeat(5 - c.note)}</span></strong>
          <p>{c.commentaire}</p>
        </article>
      ))}

      <h3>Donner ma note</h3>
      <Formulaire methode="POST" requete={`action=addCritique&id=${id}`} bouton="Publier" apres={recharger}>
        <input name="auteur" placeholder="Ton nom" maxLength="50" required />
        <select name="note" defaultValue="" required aria-label="Note">
          <option value="" disabled>Ta note</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
        </select>
        <textarea name="commentaire" placeholder="Ton avis" />
      </Formulaire>
    </>
  )
}

export default function App() {
  const [onglet, setOnglet] = useState('film')
  const [filmId, setFilmId] = useState(null)

  return (
    <>
      <header>
        <h1>CinéLog</h1>
        <nav>
          {Object.entries(ONGLETS).map(([cle, nom]) => (
            <button key={cle} className={cle === onglet ? 'actif' : ''}
              onClick={() => { setOnglet(cle); setFilmId(null) }}>{nom}</button>
          ))}
        </nav>
      </header>
      <main>
        {filmId
          ? <Fiche id={filmId} retour={() => setFilmId(null)} />
          : <Accueil onglet={onglet} ouvrir={setFilmId} />}
      </main>
    </>
  )
}
