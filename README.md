# Suivi des incidents - Mini-projet DevOps

Application web pour signaler et suivre les pannes d'une faculté.

## Architecture
| Service | Technologie | URL |
|---|---|---|
| frontend | React + Nginx | http://localhost:8080 |
| backend | Node.js + Express | http://localhost:3000/api/incidents |
| db | PostgreSQL 16 | réseau interne |
| prometheus | Prometheus | http://localhost:9090 |
| grafana | Grafana (admin) | http://localhost:3001 |

## Lancement
```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
```

## Comptes
- Administrateur (`admin`, mot de passe `ADMIN_PASSWORD` du fichier `.env`) : voit tous les incidents, change leur statut, les modifie et les supprime.
- Utilisateur (compte créé depuis la page de connexion) : signale des incidents, voit les siens et les modifie tant qu'ils sont « Nouveau ».

## API REST
`POST /api/auth/register` et `POST /api/auth/login` renvoient un jeton, exigé par les routes ci-dessous.

| Méthode | Route | Rôle |
|---|---|---|
| GET | /api/incidents | liste |
| GET | /api/incidents/:id | détail |
| POST | /api/incidents | créer |
| PUT | /api/incidents/:id | modifier |
| DELETE | /api/incidents/:id | supprimer |

## Commandes utiles
```bash
docker compose logs -f backend
docker compose down        # arrêter (les données restent)
docker compose down -v     # arrêter et effacer les données
```
