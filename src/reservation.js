import { ValidationError, ServiceError } from "./error.js";

export function createReservation(reservation, storage) {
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

  const startDate = new Date(`${reservation.startDate}T00:00:00.000Z`);
  const endDate = new Date(`${reservation.endDate}T00:00:00.000Z`);

  if (endDate <= startDate) {
    throw new ValidationError("End date must be after start date");
  }

  let reservations;

  try {
    const raw = storage.getItem("reservations");
    reservations = raw ? JSON.parse(raw) : [];
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }

  for (const existingReservation of reservations) {
    const existingStartDate = new Date(
      `${existingReservation.startDate}T00:00:00.000Z`
    );
    const existingEndDate = new Date(
      `${existingReservation.endDate}T00:00:00.000Z`
    );

    if (startDate < existingEndDate && existingStartDate < endDate) {
      throw new ValidationError("Reservation overlaps");
    }
  }

  reservations.push(reservation);

  try {
    storage.setItem("reservations", JSON.stringify(reservations));
  } catch (e) {
    throw new ServiceError("LocalStorage is unavailable", e);
  }

  return { ok: true };
}
