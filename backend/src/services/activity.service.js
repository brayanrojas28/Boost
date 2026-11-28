const activityRepo = require("../repositories/activity.repository");
const professionalRepo = require("../repositories/professional.repository");
const sessionRepo = require("../repositories/session.repository");
const { toActivity } = require("../utils/mappers");
const { todayString } = require("../utils/dates");
const { badRequest, forbidden, notFound } = require("../utils/AppError");

const requireProfessional = async (user) => {
  const professional = await professionalRepo.findByUserId(user.idUser);
  if (!professional) throw forbidden("Solo los profesionales pueden gestionar actividades.");
  return professional;
};

const loadActivity = async (idActivity) => {
  const activity = await activityRepo.findById(idActivity);
  if (!activity) throw notFound("La actividad no existe.");
  return activity;
};

// A professional assigns an activity to a client they have (or had) an appointment with.
const create = async (user, data) => {
  const professional = await requireProfessional(user);
  if (!(await sessionRepo.hasRelation(professional.idProfessional, data.idUser))) {
    throw forbidden("Solo puedes asignar actividades a clientes con los que tengas una cita.");
  }
  if (data.idSession && !(await sessionRepo.belongsToPair(data.idSession, professional.idProfessional, data.idUser))) {
    throw badRequest("La cita indicada no corresponde a este cliente.");
  }
  if (data.dueDate && data.dueDate < todayString()) {
    throw badRequest("La fecha límite no puede estar en el pasado.");
  }

  const idActivity = await activityRepo.create({
    idSession: data.idSession,
    idProfessional: professional.idProfessional,
    idUser: data.idUser,
    title: data.title,
    description: data.description,
    dueDate: data.dueDate,
  });
  return toActivity(await activityRepo.findById(idActivity));
};

// Activities of the authenticated client (received) or professional (assigned).
const listMine = async (user, { status } = {}) => {
  let owner = { idUser: user.idUser };
  if (user.role === "professional") {
    const professional = await professionalRepo.findByUserId(user.idUser);
    if (!professional) return [];
    owner = { idProfessional: professional.idProfessional };
  }
  const rows = await activityRepo.listByOwner(owner, status);
  return rows.map(toActivity);
};

// Clients that can receive activities from the authenticated professional.
const listClients = async (user) => {
  const professional = await requireProfessional(user);
  const rows = await sessionRepo.listClientsOfProfessional(professional.idProfessional);
  return rows.map((row) => ({ id: row.idUser, fullName: row.fullName, email: row.email }));
};

// Either party can change the status (the client completes it, the professional can reopen it).
const changeStatus = async (user, idActivity, status) => {
  const activity = await loadActivity(idActivity);
  if (activity.idUser !== user.idUser && activity.professionalUserId !== user.idUser) {
    throw forbidden("No tienes permiso para modificar esta actividad.");
  }
  await activityRepo.setStatus(idActivity, status);
  return toActivity(await activityRepo.findById(idActivity));
};

const update = async (user, idActivity, data) => {
  const activity = await loadActivity(idActivity);
  if (activity.professionalUserId !== user.idUser) throw forbidden("Solo quien asignó la actividad puede editarla.");
  if (data.dueDate && data.dueDate < todayString() && data.dueDate !== String(activity.dueDate).slice(0, 10)) {
    throw badRequest("La fecha límite no puede estar en el pasado.");
  }
  await activityRepo.update(idActivity, data);
  return toActivity(await activityRepo.findById(idActivity));
};

const remove = async (user, idActivity) => {
  const activity = await loadActivity(idActivity);
  if (activity.professionalUserId !== user.idUser) throw forbidden("Solo quien asignó la actividad puede eliminarla.");
  await activityRepo.remove(idActivity);
  return { message: "Actividad eliminada." };
};

module.exports = { create, listMine, listClients, changeStatus, update, remove };
