jest.mock("../src/config/db", () => ({ query: jest.fn(), getConnection: jest.fn() }));

const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const { app } = require("../src/app");
const { authHeader } = require("./helpers");

const SRC = path.join(__dirname, "..", "src");

// Removes block comments and whole-line comments so only executable code is inspected.
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

describe("Rutas protegidas: sin sesión responden 401", () => {
  const protectedRoutes = [
    ["get", "/api/users/me"],
    ["get", "/api/users/1"],
    ["post", "/api/register/client"],
    ["post", "/api/register/professional"],
    ["post", "/api/availability"],
    ["post", "/api/sessions"],
    ["get", "/api/sessions/me"],
    ["post", "/api/sessions/1/cancel"],
    ["get", "/api/activity-log"],
    ["get", "/api/admin/professionals"],
    ["get", "/api/activities/me"],
    ["post", "/api/activities"],
    ["get", "/api/resources/mine"],
    ["get", "/api/resources/acquired"],
    ["post", "/api/payments/checkout"],
    ["get", "/api/messages"],
  ];

  test.each(protectedRoutes)("%s %s", async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});

describe("Autenticación del token", () => {
  test("rechaza un token con firma incorrecta, uno vencido y un esquema que no es Bearer", async () => {
    const forged = jwt.sign({ idUser: 1, role: "admin" }, "otro-secreto");
    const expired = jwt.sign({ idUser: 1, role: "admin" }, process.env.JWT_SECRET, { expiresIn: -10 });
    const good = authHeader(1, "admin").Authorization.replace("Bearer ", "");

    const a = await request(app).get("/api/users/me").set("Authorization", `Bearer ${forged}`);
    const b = await request(app).get("/api/users/me").set("Authorization", `Bearer ${expired}`);
    const c = await request(app).get("/api/users/me").set("Authorization", good); // sin «Bearer»
    expect([a.status, b.status, c.status]).toEqual([401, 401, 401]);
  });
});

describe("Control de acceso por rol (403)", () => {
  const cases = [
    ["cliente", "client", "get", "/api/admin/professionals"],
    ["profesional", "professional", "get", "/api/admin/professionals"],
    ["cliente", "client", "post", "/api/availability"],
    ["profesional", "professional", "post", "/api/sessions"],
    ["profesional", "professional", "post", "/api/payments/checkout"],
    ["cliente", "client", "post", "/api/activities"],
    ["cliente", "client", "get", "/api/activity-log"],
    ["cliente", "client", "get", "/api/resources/mine"],
    ["profesional", "professional", "get", "/api/resources/acquired"],
    ["cliente", "client", "post", "/api/register/professional"],
    ["profesional", "professional", "post", "/api/register/client"],
  ];

  test.each(cases)("%s no puede %s %s", async (label, role, method, url) => {
    const res = await request(app)[method](url).set(authHeader(9, role));
    expect(res.status).toBe(403);
  });
});

describe("Hardening del código", () => {
  test("no hay secretos escritos en el código (JWT ni contraseñas por defecto)", () => {
    const sources = walk(SRC).filter((file) => file.endsWith(".js"));
    for (const file of sources) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/secreto_super_seguro/);
      expect(content).not.toMatch(/password\s*[:=]\s*["']123456["']/i);
    }
  });

  test("solo user.repository lee las columnas password / resetToken", () => {
    const repositories = walk(path.join(SRC, "repositories")).filter((file) => file.endsWith(".js"));
    for (const file of repositories) {
      if (path.basename(file) === "user.repository.js") continue;
      expect(stripComments(fs.readFileSync(file, "utf8"))).not.toMatch(/password|resetToken/i);
    }
  });

  test("los mappers y serializers no copian campos sensibles", () => {
    for (const name of ["utils/mappers.js", "utils/serializers.js"]) {
      const content = fs.readFileSync(path.join(SRC, name), "utf8");
      expect(content).not.toMatch(/row\.password|user\.password|resetToken\s*:/);
    }
  });

  test("las rutas desconocidas de la API responden 404 en JSON", async () => {
    const res = await request(app).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  test("responde 400 ante JSON mal formado", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{mal");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/JSON/);
  });
});
