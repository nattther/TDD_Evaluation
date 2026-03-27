import { expect, jest } from "@jest/globals";
import { cancelReservation } from "../src/reservation.js";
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

describe("Given i try to cancel a reservation", () => {
  test("When reservation does not exist then i should have an error", () => {
    const deps = makeDeps();

    expect(() =>
      cancelReservation(99, "2026-05-01", deps.localStorage)
    ).toThrow(ValidationError);

    expect(() =>
      cancelReservation(99, "2026-05-01", deps.localStorage)
    ).toThrow("Reservation not found");

    expect(deps.localStorage.setItem).not.toHaveBeenCalled();
  });

  test("When cancellation is requested less than 48h before start then it should fail", () => {
    const deps = makeDeps({
      reservations: [baseReservation()],
    });

    expect(() =>
      cancelReservation(1, "2026-05-07", deps.localStorage)
    ).toThrow("Cancellation is only allowed at least 48h before start date");

    expect(deps.localStorage.setItem).not.toHaveBeenCalled();
  });

  test("When cancellation is requested exactly 48h before start then reservation is deleted", () => {
    const deps = makeDeps({
      reservations: [baseReservation()],
    });

    const result = cancelReservation(1, "2026-05-06", deps.localStorage);

    expect(result).toEqual({ ok: true });
    expect(deps.localStorage.setItem).toHaveBeenCalledTimes(1);

    const saved = getSavedReservations(deps);
    expect(saved).toEqual([]);
  });

  test("When cancel localStorage getItem fails then i should have a service error", () => {
    const deps = makeDeps({ getItemThrows: true });

    expect(() =>
      cancelReservation(1, "2026-05-06", deps.localStorage)
    ).toThrow(ServiceError);
  });

  test("When cancel localStorage setItem fails then i should have a service error", () => {
    const deps = makeDeps({
      reservations: [baseReservation()],
      setItemThrows: true,
    });

    expect(() =>
      cancelReservation(1, "2026-05-06", deps.localStorage)
    ).toThrow(ServiceError);
  });
});
