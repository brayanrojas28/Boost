const authService = require("../services/auth.service");

const register = async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
};

const login = async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
};

const forgotPassword = async (req, res) => {
  res.json(await authService.forgotPassword(req.body));
};

const resetPassword = async (req, res) => {
  res.json(await authService.resetPassword(req.body));
};

module.exports = { register, login, forgotPassword, resetPassword };
