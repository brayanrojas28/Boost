import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login, { nextPathFor } from "../pages/login.module/Login";
import useAuth from "../hooks/useAuth";
import { login } from "../services/auth.service";

jest.mock("../hooks/useAuth");
jest.mock("../services/auth.service");

const startSession = jest.fn();

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/client/dashboard" element={<p>Panel del cliente</p>} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ startSession, sessionExpired: false });
});

test("valida los campos obligatorios en español", async () => {
  renderLogin();
  userEvent.click(screen.getByRole("button", { name: /iniciar sesión/i }));
  expect(await screen.findByText("El número de documento es obligatorio.")).toBeInTheDocument();
  expect(login).not.toHaveBeenCalled();
});

test("inicia sesión y lleva al panel del rol", async () => {
  const user = { id: 1, role: "client", fullName: "Camila", dataCompleted: true };
  login.mockResolvedValue({ token: "t", user });
  renderLogin();
  userEvent.type(screen.getByLabelText("Número de documento"), "1000000005");
  userEvent.type(screen.getByLabelText("Contraseña"), "Demo1234");
  userEvent.click(screen.getByRole("button", { name: /iniciar sesión/i }));
  await waitFor(() => expect(login).toHaveBeenCalledWith({ userName: "1000000005", password: "Demo1234" }));
  expect(startSession).toHaveBeenCalledWith({ token: "t", user });
  expect(await screen.findByText("Panel del cliente")).toBeInTheDocument();
});

test("muestra el error que devuelve la API", async () => {
  login.mockRejectedValue(new Error("Documento o contraseña incorrectos."));
  renderLogin();
  userEvent.type(screen.getByLabelText("Número de documento"), "123");
  userEvent.type(screen.getByLabelText("Contraseña"), "mala");
  userEvent.click(screen.getByRole("button", { name: /iniciar sesión/i }));
  expect(await screen.findByText("Documento o contraseña incorrectos.")).toBeInTheDocument();
});

test("nextPathFor envía a completar el perfil cuando faltan datos", () => {
  expect(nextPathFor({ role: "professional", dataCompleted: false })).toBe("/register/professional");
  expect(nextPathFor({ role: "admin", dataCompleted: false })).toBe("/admin/profesionales");
  expect(nextPathFor({ role: "client", dataCompleted: true }, "/citas")).toBe("/citas");
});
