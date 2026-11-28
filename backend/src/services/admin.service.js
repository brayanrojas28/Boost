const professionalRepo = require("../repositories/professional.repository");
const logRepo = require("../repositories/log.repository");
const { withTransaction } = require("../utils/transaction");
const { toAdminProfessional } = require("../utils/mappers");
const { badRequest, notFound, conflict } = require("../utils/AppError");

// Professionals with a completed profile, pending ones first.
const listProfessionals = async ({ status } = {}) => {
  const rows = await professionalRepo.listForAdmin({ status });
  return rows.map(toAdminProfessional);
};

// Approves or rejects a professional credential and records it in the activity log.
const reviewCredential = async (admin, idProfessional, { status, reason = null }) => {
  await withTransaction(async (conn) => {
    const professional = await professionalRepo.findById(idProfessional, conn);
    if (!professional) throw notFound("Profesional no encontrado.");
    if (!professional.profession || !professional.professionalLicense) {
      throw badRequest("El profesional aún no completó su perfil y sus credenciales.");
    }
    if (professional.verificationStatus === status) {
      throw conflict(
        status === "verified" ? "Esta credencial ya está verificada." : "Esta credencial ya fue rechazada."
      );
    }

    await professionalRepo.setVerification(
      idProfessional,
      { status, verifiedBy: admin.idUser, reason: status === "rejected" ? reason : null },
      conn
    );
    await logRepo.add(
      {
        idProfessional,
        actorUserId: admin.idUser,
        action: status === "verified" ? "credential_verified" : "credential_rejected",
        detail: {
          profession: professional.profession,
          professionalLicense: professional.professionalLicense,
          ...(status === "rejected" ? { reason } : {}),
        },
      },
      conn
    );
  });

  const [updated] = (await listProfessionals()).filter((item) => item.idProfessional === idProfessional);
  return updated;
};

module.exports = { listProfessionals, reviewCredential };
