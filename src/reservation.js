import { ValidationError, ServiceError } from "./error.js";

const RESERVATIONS_KEY = "reservations";

export function createReservation(reservation, storage) {
  const safeReservation = validateReservation(reservation);
  const reservations = loadReservations(storage);

  ensureNoOverlap(reservations, safeReservation);

  reservations.push(safeReservation);
  saveReservations(storage, reservations);

  return { ok: true };
}

function validateReservation(reservation) {
  if (!reservation || typeof reservation !== "object") {
    throw new ValidationError("Reservation is invalid");
  }

  if (!reservation.name) {
    throw new ValidationError("Reservation must have a name");
  }

  if (!reservation.startDate) {
    throw new ValidationError("Reservation must have a start date");
  }

  if (!reservation.endDate) {
    throw new ValidationError("Reservation must have an end date");
  }

  const startDate = parseReservationDate(
    reservation.startDate,
    "Reservation start date is invalid"
  );
  const endDate = parseReservationDate(
    reservation.endDate,
    "Reservation end date is invalid"
  );

  if (endDate <= startDate) {
    throw new ValidationError("End date must be after start date");
  }

  return reservation;
}

function parseReservationDate(value, errorMessage) {
  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(errorMessage);
  }

  return date;
}

function loadReservations(storage) {
  try {
    const raw = storage.getItem(RESERVATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }
}

function ensureNoOverlap(reservations, reservation) {
  const startDate = parseReservationDate(
    reservation.startDate,
    "Reservation start date is invalid"
  );
  const endDate = parseReservationDate(
    reservation.endDate,
    "Reservation end date is invalid"
  );

  for (const existingReservation of reservations) {
    const existingStartDate = parseReservationDate(
      existingReservation.startDate,
      "Reservation start date is invalid"
    );
    const existingEndDate = parseReservationDate(
      existingReservation.endDate,
      "Reservation end date is invalid"
    );

    if (startDate < existingEndDate && existingStartDate < endDate) {
      throw new ValidationError("Reservation overlaps");
    }
  }
}

function saveReservations(storage, reservations) {
  try {
    storage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }
}

export function cancelReservation(reservationId, requestDate, storage) {
  let reservations;

  try {
    const raw = storage.getItem("reservations");
    reservations = raw ? JSON.parse(raw) : [];
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }

  const reservation = reservations.find(
    (currentReservation) => currentReservation.id === reservationId
  );

  if (!reservation) {
    throw new ValidationError("Reservation not found");
  }

  const request = new Date(`${requestDate}T00:00:00.000Z`);
  const start = new Date(`${reservation.startDate}T00:00:00.000Z`);
  const fortyEightHours = 48 * 60 * 60 * 1000;

  if (start - request < fortyEightHours) {
    throw new ValidationError(
      "Cancellation is only allowed at least 48h before start date"
    );
  }

  const filteredReservations = reservations.filter(
    (currentReservation) => currentReservation.id !== reservationId
  );

  try {
    storage.setItem("reservations", JSON.stringify(filteredReservations));
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }

  return { ok: true };
}
