const { z, requiredText, email, password } = require("./common");

const register = z.object({
  userName: z
    .string({ error: "El número de documento es obligatorio." })
    .trim()
    .regex(/^[A-Za-z0-9-]{5,20}$/, "El número de documento debe tener entre 5 y 20 caracteres (números, letras o guiones)."),
  fullName: requiredText("El nombre completo", { min: 3, max: 120 }),
  email,
  password,
  role: z.enum(["client", "professional"], { error: "El rol debe ser «cliente» o «profesional»." }),
});

const login = z.object({
  userName: z.string({ error: "El número de documento es obligatorio." }).trim().min(1, "El número de documento es obligatorio."),
  password: z.string({ error: "La contraseña es obligatoria." }).min(1, "La contraseña es obligatoria."),
});

const forgotPassword = z.object({ email });

const resetPassword = z.object({
  token: z
    .string({ error: "El enlace de recuperación no es válido." })
    .regex(/^[a-f0-9]{64}$/, "El enlace de recuperación no es válido."),
  password,
});

module.exports = { register, login, forgotPassword, resetPassword };
