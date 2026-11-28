const activityService = require("../services/activity.service");

exports.createActivity = async (req, res) => {
  const activity = await activityService.create(req.user, req.body);
  res.status(201).json({ message: "Actividad asignada correctamente.", activity });
};

exports.listMyActivities = async (req, res) => {
  res.json(await activityService.listMine(req.user, req.valid.query));
};

exports.listClients = async (req, res) => {
  res.json(await activityService.listClients(req.user));
};

exports.changeStatus = async (req, res) => {
  res.json(await activityService.changeStatus(req.user, req.valid.params.id, req.body.status));
};

exports.updateActivity = async (req, res) => {
  const activity = await activityService.update(req.user, req.valid.params.id, req.body);
  res.json({ message: "Actividad actualizada.", activity });
};

exports.deleteActivity = async (req, res) => {
  res.json(await activityService.remove(req.user, req.valid.params.id));
};
