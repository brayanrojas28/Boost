const crypto = require("crypto");
const resourceRepo = require("../repositories/resource.repository");
const paymentRepo = require("../repositories/payment.repository");
const { withTransaction } = require("../utils/transaction");
const { toPayment } = require("../utils/mappers");
const { badRequest, conflict, notFound } = require("../utils/AppError");

const DEMO_MESSAGE = "Pago simulado aprobado (modo demostración). No se realizó ningún cobro real.";

const buildReference = () =>
  `BOOST-DEMO-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

/**
 * SIMULATED checkout for a paid resource: it always approves. It receives no card data and moves
 * no money. It is meant to demonstrate the purchase flow; a real gateway would replace this step.
 */
const checkout = async (user, { idResource }) => {
  const resource = await resourceRepo.findById(idResource);
  if (!resource || resource.verificationStatus !== "verified") throw notFound("Recurso no encontrado.");
  if (!Number(resource.price)) throw badRequest("Este recurso es gratuito: puedes obtenerlo sin pagar.");
  if (await resourceRepo.findAcquisition(user.idUser, idResource)) throw conflict("Ya obtuviste este recurso.");

  const idPayment = await withTransaction(async (conn) => {
    const id = await paymentRepo.create(
      { idUser: user.idUser, idResource, amount: resource.price, reference: buildReference() },
      conn
    );
    await resourceRepo.createAcquisition({ idUser: user.idUser, idResource, idPayment: id }, conn);
    return id;
  });

  const payment = await paymentRepo.findById(idPayment);
  return { message: DEMO_MESSAGE, payment: toPayment(payment), resource: { id: resource.idResource, title: resource.title, url: resource.url } };
};

const listMine = async (user) => {
  const rows = await paymentRepo.listByUser(user.idUser);
  return rows.map(toPayment);
};

module.exports = { checkout, listMine, DEMO_MESSAGE };
