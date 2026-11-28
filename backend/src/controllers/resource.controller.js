const resourceService = require("../services/resource.service");
const paymentService = require("../services/payment.service");

exports.listResources = async (req, res) => {
  res.json(await resourceService.list(req.valid.query));
};

exports.getResource = async (req, res) => {
  res.json(await resourceService.getById(req.valid.params.id, req.user));
};

exports.listMyResources = async (req, res) => {
  res.json(await resourceService.listMine(req.user));
};

exports.listAcquiredResources = async (req, res) => {
  res.json(await resourceService.listAcquired(req.user));
};

exports.createResource = async (req, res) => {
  const resource = await resourceService.create(req.user, req.body);
  res.status(201).json({ message: "Recurso publicado correctamente.", resource });
};

exports.updateResource = async (req, res) => {
  const resource = await resourceService.update(req.user, req.valid.params.id, req.body);
  res.json({ message: "Recurso actualizado.", resource });
};

exports.deleteResource = async (req, res) => {
  res.json(await resourceService.remove(req.user, req.valid.params.id));
};

exports.acquireResource = async (req, res) => {
  const resource = await resourceService.acquireFree(req.user, req.valid.params.id);
  res.json({ message: "Recurso obtenido. Ya puedes acceder a él.", resource });
};

exports.checkout = async (req, res) => {
  res.status(201).json(await paymentService.checkout(req.user, req.body));
};

exports.listMyPayments = async (req, res) => {
  res.json(await paymentService.listMine(req.user));
};
