const professionalService = require("../services/professional.service");

// POST /api/register/professional (step 2 of registration and profile edition)
exports.updateProfessionalProfile = async (req, res) => {
  const user = await professionalService.updateProfessionalProfile(req.user.idUser, req.body, req.file);
  res.json({ message: "Perfil profesional guardado correctamente.", user });
};

// GET /api/professionals
exports.listProfessionals = async (req, res) => {
  res.json(await professionalService.listProfessionals(req.valid.query));
};

// GET /api/professionals/:id  and  /api/professionals/user/:id  (id = professional's user id)
exports.getProfessional = async (req, res) => {
  res.json(await professionalService.getPublicProfile(req.valid.params.id, req.user));
};
