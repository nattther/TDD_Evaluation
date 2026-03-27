import { ValidationError, ServiceError } from "./error.js";

const RESERVATIONS_KEY = "reservations";
const CANCELLATION_DELAY_IN_MS = 48 * 60 * 60 * 1000;

export function createReservation(reservation, storage) {
  const safeReservation = validateReservation(reservation);
  const reservations = loadReservations(storage);

  ensureNoOverlap(reservations, safeReservation);
  saveReservations(storage, [...reservations, safeReservation]);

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

function getReservationRange(reservation) {
  return {
    startDate: parseReservationDate(
      reservation.startDate,
      "Reservation start date is invalid"
    ),
    endDate: parseReservationDate(
      reservation.endDate,
      "Reservation end date is invalid"
    ),
  };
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
  const reservationRange = getReservationRange(reservation);

  for (const existingReservation of reservations) {
    const existingReservationRange = getReservationRange(existingReservation);

    if (rangesOverlap(reservationRange, existingReservationRange)) {
      throw new ValidationError("Reservation overlaps");
    }
  }
}

function rangesOverlap(leftRange, rightRange) {
  return (
    leftRange.startDate < rightRange.endDate &&
    rightRange.startDate < leftRange.endDate
  );
}

function saveReservations(storage, reservations) {
  try {
    storage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }
}

export function cancelReservation(reservationId, requestDate, storage) {
  const reservations = loadReservations(storage);
  const reservation = findReservationById(reservations, reservationId);

  const request = parseReservationDate(
    requestDate,
    "Cancellation request date is invalid"
  );
  ensureCanCancelReservation(reservation, request);

  saveReservations(storage, removeReservationById(reservations, reservationId));

  return { ok: true };
}

export function findReservationsByDate(searchDate, storage) {
  const reservations = loadReservations(storage);
  const search = parseReservationDate(searchDate, "Search date is invalid");

  return reservations.filter((reservation) =>
    isReservationActiveAt(reservation, search)
  );
}

function findReservationById(reservations, reservationId) {
  const reservation = reservations.find(
    (currentReservation) => currentReservation.id === reservationId
  );

  if (!reservation) {
    throw new ValidationError("Reservation not found");
  }

  return reservation;
}

function ensureCanCancelReservation(reservation, requestDate) {
  const { startDate } = getReservationRange(reservation);

  if (startDate - requestDate < CANCELLATION_DELAY_IN_MS) {
    throw new ValidationError(
      "Cancellation is only allowed at least 48h before start date"
    );
  }
}

function removeReservationById(reservations, reservationId) {
  return reservations.filter(
    (currentReservation) => currentReservation.id !== reservationId
  );
}

function isReservationActiveAt(reservation, searchDate) {
  const { startDate, endDate } = getReservationRange(reservation);

  return searchDate >= startDate && searchDate < endDate;
}
