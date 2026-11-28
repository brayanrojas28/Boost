const userRepo = require("../repositories/user.repository");
const professionalRepo = require("../repositories/professional.repository");
const logRepo = require("../repositories/log.repository");
const userService = require("./user.service");
const { withTransaction } = require("../utils/transaction");
const { toPublicProfessional } = require("../utils/serializers");
const { notFound } = require("../utils/AppError");

// Step 2 of registration / profile edition for professionals.
// Changing the profession or the license sends the credential back to "pending" review.
const updateProfessionalProfile = async (idUser, data, uploadedFile) => {
  const current = await userRepo.findById(idUser);
  if (!current) throw notFound("Usuario no encontrado.");
  const previous = await professionalRepo.findByUserId(idUser);

  const credentialChanged =
    !previous ||
    previous.professionalLicense !== data.professionalLicense ||
    previous.profession !== data.profession ||
    previous.verificationStatus === "rejected";

  await withTransaction(async (conn) => {
    const fields = {
      phoneNumber: data.phoneNumber,
      city: data.city,
      address: data.address ?? null,
      birthDate: data.birthDate,
      bio: data.bio,
    };
    if (uploadedFile) fields.profileImage = uploadedFile.filename;
    await userRepo.updateProfile(idUser, fields, conn);
    await professionalRepo.upsertProfile(idUser, data, conn);

    if (credentialChanged) {
      const saved = await professionalRepo.findByUserId(idUser, conn);
      await professionalRepo.setVerification(saved.idProfessional, { status: "pending" }, conn);
      await logRepo.add(
        {
          idProfessional: saved.idProfessional,
          actorUserId: idUser,
          action: "credential_submitted",
          detail: { profession: data.profession, professionalLicense: data.professionalLicense },
        },
        conn
      );
    }
  });

  if (uploadedFile) userService.removeOldImage(current.profileImage);
  return userService.getProfile(idUser);
};

/**
 * Public list. verified=true -> only verified professionals.
 * Rejected professionals are never listed.
 */
const listProfessionals = async ({ verified, profession, q }) => {
  const statuses = verified ? ["verified"] : ["verified", "pending"];
  const rows = await professionalRepo.list({ statuses, profession, q });
  return rows.map((row) => toPublicProfessional(row));
};

// Public profile by the professional's user id. Contact phone only for authenticated users.
const getPublicProfile = async (idUser, requester) => {
  const row = await professionalRepo.findPublicByUserId(idUser);
  const isOwnerOrAdmin = requester && (requester.idUser === idUser || requester.role === "admin");
  if (!row || !row.profession || (row.verificationStatus === "rejected" && !isOwnerOrAdmin)) {
    throw notFound("Profesional no encontrado.");
  }
  return toPublicProfessional(row, { includeContact: Boolean(requester) });
};

module.exports = { updateProfessionalProfile, listProfessionals, getPublicProfile };
