import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import {
  createReservation,
  cancelReservation,
  findReservationsByDate,
} from "./src/reservation.js";

const RESERVATIONS_KEY = "reservations";

const localStorage = createMemoryLocalStorage();

function createMemoryLocalStorage() {
  const data = new Map();

  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
}

function getStoredReservations() {
  const raw = localStorage.getItem(RESERVATIONS_KEY);
  return raw ? JSON.parse(raw) : [];
}

function printMenu() {
  console.log("");
  console.log("Que voulez-vous faire ?");
  console.log("1. Creer une reservation");
  console.log("2. Annuler une reservation");
  console.log("3. Rechercher par date");
  console.log("4. Voir toutes les reservations");
  console.log("5. Quitter");
}

function printReservations(title, reservations) {
  console.log("");
  console.log(title);

  if (reservations.length === 0) {
    console.log("Aucune reservation.");
    return;
  }

  console.log(JSON.stringify(reservations, null, 2));
}

function parseReservationId(value) {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? value : parsed;
}

async function askQuestion(rl, question) {
  return (await rl.question(question)).trim();
}

async function handleCreateReservation(rl) {
  const id = await askQuestion(rl, "Id : ");
  const name = await askQuestion(rl, "Nom : ");
  const startDate = await askQuestion(rl, "Date de debut (YYYY-MM-DD) : ");
  const endDate = await askQuestion(rl, "Date de fin (YYYY-MM-DD) : ");

  const result = createReservation(
    {
      id: parseReservationId(id),
      name,
      startDate,
      endDate,
    },
    localStorage
  );

  console.log("");
  console.log("Reservation creee.");
  console.log(JSON.stringify(result, null, 2));
  printReservations("Reservations en memoire :", getStoredReservations());
}

async function handleCancelReservation(rl) {
  const id = await askQuestion(rl, "Id de la reservation a annuler : ");
  const requestDate = await askQuestion(
    rl,
    "Date de la demande (YYYY-MM-DD) : "
  );

  const result = cancelReservation(
    parseReservationId(id),
    requestDate,
    localStorage
  );

  console.log("");
  console.log("Reservation annulee.");
  console.log(JSON.stringify(result, null, 2));
  printReservations("Reservations en memoire :", getStoredReservations());
}

async function handleSearchReservations(rl) {
  const searchDate = await askQuestion(rl, "Date recherchee (YYYY-MM-DD) : ");
  const result = findReservationsByDate(searchDate, localStorage);

  printReservations("Reservations actives :", result);
}

function handleListReservations() {
  printReservations("Reservations en memoire :", getStoredReservations());
}

async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("Mini menu reservations");

  try {
    let shouldContinue = true;

    while (shouldContinue) {
      printMenu();
      const choice = await askQuestion(rl, "> ");

      try {
        if (choice === "1") {
          await handleCreateReservation(rl);
          continue;
        }

        if (choice === "2") {
          await handleCancelReservation(rl);
          continue;
        }

        if (choice === "3") {
          await handleSearchReservations(rl);
          continue;
        }

        if (choice === "4") {
          handleListReservations();
          continue;
        }

        if (choice === "5") {
          shouldContinue = false;
          continue;
        }

        console.log("");
        console.log("Choix invalide.");
      } catch (error) {
        console.log("");
        console.log(`${error.name}: ${error.message}`);
      }
    }

    console.log("");
    console.log("Au revoir.");
  } finally {
    rl.close();
  }
}

main();
