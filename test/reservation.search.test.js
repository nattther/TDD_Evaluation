import { expect, jest } from "@jest/globals";
import { findReservationsByDate } from "../src/reservation.js";
import { ServiceError } from "../src/error.js";

function makeDeps(options = {}) {
  const reservations = options.reservations ?? [];
  const getItemThrows = options.getItemThrows ?? false;

  return {
    localStorage: {
      getItem: jest.fn(() => {
        if (getItemThrows) throw new Error("getItem failed");
        return JSON.stringify(reservations);
      }),
      setItem: jest.fn(),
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

describe("Given i search reservations by date", () => {
  test("When search date is inside reservation then it should be returned", () => {
    const deps = makeDeps({
      reservations: [
        baseReservation(),
        baseReservation({
          id: 2,
          name: "Noah",
          startDate: "2026-05-10",
          endDate: "2026-05-12",
        }),
      ],
    });

    const result = findReservationsByDate("2026-05-09", deps.localStorage);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  test("When search date is the end of one reservation then only the next one is active", () => {
    const deps = makeDeps({
      reservations: [
        baseReservation(),
        baseReservation({
          id: 2,
          name: "Noah",
          startDate: "2026-05-10",
          endDate: "2026-05-12",
        }),
      ],
    });

    const result = findReservationsByDate("2026-05-10", deps.localStorage);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });

  test("When localStorage getItem fails then i should have a service error", () => {
    const deps = makeDeps({ getItemThrows: true });

    expect(() =>
      findReservationsByDate("2026-05-09", deps.localStorage)
    ).toThrow(ServiceError);
  });
});
