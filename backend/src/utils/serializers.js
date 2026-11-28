// Builds safe objects for API responses. Sensitive columns (password, resetToken,
// resetTokenExp) are never copied: every response goes through one of these functions.

const parseJsonArray = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Full profile of the authenticated user (self view).
const toSelfProfile = (user, professional = null) => {
  if (!user) return null;
  const profile = {
    id: user.idUser,
    userName: user.userName,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phoneNumber: user.phoneNumber || null,
    city: user.city || null,
    address: user.address || null,
    birthDate: user.birthDate || null,
    occupation: user.occupation || null,
    bio: user.bio || null,
    profileImage: user.profileImage || (professional && professional.profileImage) || null,
    createdAt: user.createdAt || null,
    dataCompleted: Boolean(user.phoneNumber && user.city && user.birthDate),
  };
  if (professional) {
    Object.assign(profile, {
      idProfessional: professional.idProfessional,
      profession: professional.profession || null,
      experience: professional.experience ?? null,
      languages: parseJsonArray(professional.languages),
      softSkills: parseJsonArray(professional.softSkills),
      professionalLicense: professional.professionalLicense || null,
      verificationStatus: professional.verificationStatus,
      verifiedAt: professional.verifiedAt || null,
      rejectionReason: professional.rejectionReason || null,
    });
    profile.dataCompleted =
      profile.dataCompleted && Boolean(professional.profession && professional.professionalLicense);
  }
  return profile;
};

// Public view of a professional (gallery and public profile).
const toPublicProfessional = (row, { includeContact = false } = {}) => {
  if (!row) return null;
  const pub = {
    id: row.idUser,
    idProfessional: row.idProfessional,
    fullName: row.fullName,
    city: row.city || null,
    bio: row.bio || null,
    profileImage: row.userProfileImage || row.profileImage || null,
    profession: row.profession || null,
    experience: row.experience ?? null,
    languages: parseJsonArray(row.languages),
    softSkills: parseJsonArray(row.softSkills),
    professionalLicense: row.professionalLicense || null,
    verificationStatus: row.verificationStatus,
    isVerified: row.verificationStatus === "verified",
  };
  if (includeContact) {
    pub.phoneNumber = row.phoneNumber || null;
  }
  return pub;
};

module.exports = { parseJsonArray, toSelfProfile, toPublicProfessional };
