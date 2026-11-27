const userService = require("../services/user.service");

// GET /api/users/me
exports.getMe = async (req, res) => {
  res.json(await userService.getProfile(req.user.idUser));
};

// GET /api/users/:idUser (own profile or admin)
exports.getUserById = async (req, res) => {
  res.json(await userService.getProfileForRequester(req.valid.params.idUser, req.user));
};

// POST /api/register/client (step 2 of registration and profile edition)
exports.updateClientProfile = async (req, res) => {
  const user = await userService.updateClientProfile(req.user.idUser, req.body, req.file);
  res.json({ message: "Perfil guardado correctamente.", user });
};
