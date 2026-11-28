const { signToken } = require("../src/middlewares/auth");
const { todayString, addDays } = require("../src/utils/dates");

// Authorization header for a user with the given id and role.
const authHeader = (idUser, role) => ({ Authorization: `Bearer ${signToken({ idUser, role })}` });

const FUTURE_DATE = addDays(todayString(), 3);
const PAST_DATE = addDays(todayString(), -2);

// Row returned by availabilityRepo.findByIdWithProfessional
const slotRow = (overrides = {}) => ({
  idAvailability: 10,
  idProfessional: 2,
  date: FUTURE_DATE,
  startTime: "10:00:00",
  endTime: "11:00:00",
  status: "available",
  professionalUserId: 20,
  verificationStatus: "verified",
  profession: "psicología",
  ...overrides,
});

// Row returned by sessionRepo.findById (session + slot data)
const sessionRow = (overrides = {}) => ({
  idSession: 99,
  idUser: 5,
  idProfessional: 2,
  idAvailability: 10,
  service: "psicología",
  status: "booked",
  cancelledBy: null,
  date: FUTURE_DATE,
  startTime: "10:00:00",
  endTime: "11:00:00",
  professionalUserId: 20,
  ...overrides,
});

// Row returned by sessionRepo.findDetailById (joined with names)
const sessionDetail = (overrides = {}) => ({
  ...sessionRow(),
  createdAt: "2026-01-01 10:00:00",
  clientName: "Camila Cliente",
  clientEmail: "camila@example.com",
  profession: "psicología",
  professionalName: "Laura Profesional",
  professionalImage: null,
  ...overrides,
});

module.exports = { authHeader, FUTURE_DATE, PAST_DATE, slotRow, sessionRow, sessionDetail };
