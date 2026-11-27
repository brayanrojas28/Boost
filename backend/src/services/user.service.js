const fs = require("fs");
const path = require("path");
const userRepo = require("../repositories/user.repository");
const professionalRepo = require("../repositories/professional.repository");
const { UPLOAD_DIR } = require("../middlewares/upload");
const { toSelfProfile } = require("../utils/serializers");
const { notFound, forbidden } = require("../utils/AppError");

const getProfile = async (idUser) => {
  const user = await userRepo.findById(idUser);
  if (!user) throw notFound("Usuario no encontrado.");
  const professional = user.role === "professional" ? await professionalRepo.findByUserId(idUser) : null;
  return toSelfProfile(user, professional);
};

// A user can only see their own profile; admins can see any profile.
const getProfileForRequester = async (idUser, requester) => {
  if (requester.idUser !== idUser && requester.role !== "admin") {
    throw forbidden("Solo puedes consultar tu propio perfil.");
  }
  return getProfile(idUser);
};

// Removes a previous profile image from disk (best effort).
const removeOldImage = (filename) => {
  if (!filename) return;
  const file = path.join(UPLOAD_DIR, path.basename(filename));
  fs.promises.unlink(file).catch(() => {});
};

const updateClientProfile = async (idUser, data, uploadedFile) => {
  const current = await userRepo.findById(idUser);
  if (!current) throw notFound("Usuario no encontrado.");

  const fields = {
    phoneNumber: data.phoneNumber,
    city: data.city,
    address: data.address ?? null,
    birthDate: data.birthDate,
    occupation: data.occupation ?? null,
    bio: data.bio ?? null,
  };
  if (uploadedFile) fields.profileImage = uploadedFile.filename;

  await userRepo.updateProfile(idUser, fields);
  if (uploadedFile) removeOldImage(current.profileImage);
  return getProfile(idUser);
};

module.exports = { getProfile, getProfileForRequester, updateClientProfile, removeOldImage };
