import { expect, jest } from "@jest/globals";
import { createReservation } from "../src/reservation.js";
import { ValidationError, ServiceError } from "../src/error.js";

function makeDeps(options = {}) {
  const reservations = options.reservations ?? [];
  const getItemThrows = options.getItemThrows ?? false;
  const setItemThrows = options.setItemThrows ?? false;

  return {
    localStorage: {
      getItem: jest.fn(() => {
        if (getItemThrows) throw new Error("getItem failed");
        return JSON.stringify(reservations);
      }),
      setItem: jest.fn(() => {
        if (setItemThrows) throw new Error("setItem failed");
      }),
    },
  };
}

function baseReservation(overrides = {}) {
  return {
    id: 1,
    name: "Nathan",
    startDate: "2026-05-08",
    endDate: "2026-05-10",
    ...overrides,
  };
}

function getSavedReservations(deps) {
  const calls = deps.localStorage.setItem.mock.calls;
  const last = calls[calls.length - 1];
  return JSON.parse(last[1]);
}

describe("Given i try to create a reservation", () => {

  // =========================
  // NON PASSANT
  // =========================

  test("When name is missing then i should have an error", () => {
    const deps = makeDeps();
    const reservation = baseReservation({ name: undefined });

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow(ValidationError);

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow("Reservation must have a name");

    expect(deps.localStorage.setItem).not.toHaveBeenCalled();
  });

  test("When end date is before start date then i should have an error", () => {
    const deps = makeDeps();

    const reservation = baseReservation({
      startDate: "2026-05-10",
      endDate: "2026-05-08",
    });

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow("End date must be after start date");

    expect(deps.localStorage.setItem).not.toHaveBeenCalled();
  });

  test("When reservation overlaps then i should have an error", () => {
    const deps = makeDeps({
      reservations: [
        {
          id: 1,
          name: "Noah Premier",
          startDate: "2026-05-08",
          endDate: "2026-05-10",
        },
      ],
    });

    const reservation = baseReservation({
        id: 2,
      startDate: "2026-05-09",
      endDate: "2026-05-11",
    });

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow("Reservation overlaps");

    expect(deps.localStorage.setItem).not.toHaveBeenCalled();
  });

  // =========================
  // PASSANT
  // =========================

  test("When reservation is valid then it should be saved", () => {
    const deps = makeDeps();
    const reservation = baseReservation();

    const result = createReservation(reservation, deps.localStorage);

    expect(result.ok).toBe(true);
    expect(deps.localStorage.setItem).toHaveBeenCalledTimes(1);

    const saved = getSavedReservations(deps);
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe("Nathan");
  });

  test("When reservation starts at the end of another then it should work", () => {
    const deps = makeDeps({
      reservations: [
        {
          id: 1,
          name: "Old",
          startDate: "2026-05-08",
          endDate: "2026-05-10",
        },
      ],
    });

      const reservation = baseReservation({
          id: 2,
          startDate: "2026-05-10",
          endDate: "2026-05-12",
      });

    const result = createReservation(reservation, deps.localStorage);

    expect(result.ok).toBe(true);
    expect(deps.localStorage.setItem).toHaveBeenCalledTimes(1);
  });

  // =========================
  // BLOQUANT
  // =========================

  test("When localStorage getItem fails then i should have a service error", () => {
    const deps = makeDeps({ getItemThrows: true });
    const reservation = baseReservation();

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow(ServiceError);
  });

  test("When localStorage setItem fails then i should have a service error", () => {
    const deps = makeDeps({ setItemThrows: true });
    const reservation = baseReservation();

    expect(() => createReservation(reservation, deps.localStorage))
      .toThrow(ServiceError);
  });
});