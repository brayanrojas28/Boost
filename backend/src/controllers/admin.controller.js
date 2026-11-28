const adminService = require("../services/admin.service");

// GET /api/admin/professionals?status=pending|verified|rejected
exports.listProfessionals = async (req, res) => {
  res.json(await adminService.listProfessionals(req.valid.query));
};

// POST /api/admin/professionals/:id/verify
exports.verify = async (req, res) => {
  const professional = await adminService.reviewCredential(req.user, req.valid.params.id, { status: "verified" });
  res.json({ message: "La credencial fue verificada.", professional });
};

// POST /api/admin/professionals/:id/reject
exports.reject = async (req, res) => {
  const professional = await adminService.reviewCredential(req.user, req.valid.params.id, {
    status: "rejected",
    reason: req.body.reason,
  });
  res.json({ message: "La credencial fue rechazada.", professional });
};
