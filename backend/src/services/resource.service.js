const resourceRepo = require("../repositories/resource.repository");
const professionalRepo = require("../repositories/professional.repository");
const { toResource } = require("../utils/mappers");
const { badRequest, conflict, forbidden, notFound } = require("../utils/AppError");

const requireVerifiedProfessional = async (user) => {
  const professional = await professionalRepo.findByUserId(user.idUser);
  if (!professional) throw forbidden("Solo los profesionales pueden publicar recursos.");
  if (professional.verificationStatus !== "verified") {
    throw forbidden("Podrás publicar recursos cuando un administrador verifique tu credencial profesional.");
  }
  return professional;
};

// Public catalog (the link is never exposed here).
const list = async (query) => {
  const rows = await resourceRepo.listPublic(query);
  return rows.map((row) => toResource(row));
};

/**
 * Resource detail. The link (`url`) is only returned to the owner, to administrators and to the
 * users who already obtained the resource (free or paid).
 */
const getById = async (idResource, requester) => {
  const row = await resourceRepo.findById(idResource);
  const isOwner = Boolean(row && requester && row.professionalUserId === requester.idUser);
  const isAdmin = Boolean(requester && requester.role === "admin");
  if (!row || (row.verificationStatus !== "verified" && !isOwner && !isAdmin)) {
    throw notFound("Recurso no encontrado.");
  }
  const acquired = Boolean(requester && (await resourceRepo.findAcquisition(requester.idUser, idResource)));
  return { ...toResource(row, { includeUrl: isOwner || isAdmin || acquired }), acquired, isOwner };
};

const create = async (user, data) => {
  const professional = await requireVerifiedProfessional(user);
  const idResource = await resourceRepo.create({ idProfessional: professional.idProfessional, ...data });
  return getById(idResource, user);
};

const loadOwned = async (user, idResource) => {
  const row = await resourceRepo.findById(idResource);
  if (!row) throw notFound("Recurso no encontrado.");
  if (row.professionalUserId !== user.idUser) throw forbidden("Este recurso no te pertenece.");
  return row;
};

const update = async (user, idResource, data) => {
  await loadOwned(user, idResource);
  await resourceRepo.update(idResource, data);
  return getById(idResource, user);
};

// A resource that clients already obtained cannot be deleted: they would lose access to it.
const remove = async (user, idResource) => {
  await loadOwned(user, idResource);
  if ((await resourceRepo.countAcquisitions(idResource)) > 0) {
    throw conflict("Este recurso ya fue adquirido por clientes y no se puede eliminar. Puedes editar su información.");
  }
  await resourceRepo.remove(idResource);
  return { message: "Recurso eliminado." };
};

// Resources published by the authenticated professional (with link).
const listMine = async (user) => {
  const professional = await professionalRepo.findByUserId(user.idUser);
  if (!professional) return [];
  const rows = await resourceRepo.listByProfessional(professional.idProfessional);
  return rows.map((row) => toResource(row, { includeUrl: true }));
};

// Resources the authenticated client obtained (with link).
const listAcquired = async (user) => {
  const rows = await resourceRepo.listAcquiredByUser(user.idUser);
  return rows.map((row) => toResource(row, { includeUrl: true }));
};

// Gets a FREE resource. Paid resources go through the simulated checkout (payment.service).
const acquireFree = async (user, idResource) => {
  const row = await resourceRepo.findById(idResource);
  if (!row || row.verificationStatus !== "verified") throw notFound("Recurso no encontrado.");
  if (Number(row.price) > 0) {
    throw badRequest("Este recurso tiene costo. Usa el pago de demostración para obtenerlo.");
  }
  if (!(await resourceRepo.findAcquisition(user.idUser, idResource))) {
    await resourceRepo.createAcquisition({ idUser: user.idUser, idResource });
  }
  return getById(idResource, user);
};

module.exports = { list, getById, create, update, remove, listMine, listAcquired, acquireFree };
