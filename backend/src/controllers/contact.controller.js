const contactService = require("../services/contact.service");

exports.sendMessage = async (req, res) => {
  res.status(201).json(await contactService.send(req.user, req.body));
};

exports.listMessages = async (req, res) => {
  res.json(await contactService.inbox(req.user));
};

exports.markRead = async (req, res) => {
  res.json(await contactService.markRead(req.user, req.valid.params.id));
};
