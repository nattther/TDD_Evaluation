# TDD Evaluation - Reservation CLI

Petit projet JavaScript en TDD pour gerer des reservations.

## Installation

```bash
npm install
```

## Lancer les tests

```bash
npm test
```

## Lancer le mini menu console

Le projet contient un mini menu interactif dans `index.js`.

```bash
npm start
```

Ensuite le programme affiche :

```text
Que voulez-vous faire ?
1. Creer une reservation
2. Annuler une reservation
3. Rechercher par date
4. Voir toutes les reservations
5. Quitter
```

Tu choisis juste un numero puis tu reponds aux questions.

## Format attendu

- `id` : nombre ou texte
- `name` : nom de la reservation
- `startDate` : format `YYYY-MM-DD`
- `endDate` : format `YYYY-MM-DD`

## Remarque

Le mini menu console utilise un `localStorage` en memoire pour la demo.
Les reservations restent disponibles pendant l'execution du programme.
