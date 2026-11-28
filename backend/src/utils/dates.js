// Date helpers. Dates are handled as "YYYY-MM-DD" and times as "HH:mm" in server local time
// (set TZ, e.g. TZ=America/Bogota, so it matches the users' time zone).

const pad = (n) => String(n).padStart(2, "0");

const todayString = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const nowTimeString = (now = new Date()) => `${pad(now.getHours())}:${pad(now.getMinutes())}`;

const toHHmm = (time) => (time ? String(time).slice(0, 5) : time);

const toMinutes = (time) => {
  const [h, m] = toHHmm(time).split(":").map(Number);
  return h * 60 + m;
};

const fromMinutes = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// True if the slot (date + time) is already in the past (or starting right now).
const isPast = (date, time, now = new Date()) => {
  const today = todayString(now);
  if (date < today) return true;
  if (date > today) return false;
  return toMinutes(time) <= toMinutes(nowTimeString(now));
};

const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};

const ageFrom = (birthDate, now = new Date()) => {
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age;
};

const addDays = (dateString, days) => {
  const [y, m, d] = dateString.split("-").map(Number);
  return todayString(new Date(y, m - 1, d + days));
};

module.exports = {
  todayString,
  nowTimeString,
  toHHmm,
  toMinutes,
  fromMinutes,
  isPast,
  isValidCalendarDate,
  ageFrom,
  addDays,
};
