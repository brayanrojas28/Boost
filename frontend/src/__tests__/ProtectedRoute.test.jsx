import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/routing/ProtectedRoute";
import useAuth from "../hooks/useAuth";

jest.mock("../hooks/useAuth");

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Página de login</p>} />
        <Route path="/client/dashboard" element={<p>Panel del cliente</p>} />
        <Route element={<ProtectedRoute roles={["professional"]} />}>
          <Route path="/professional/disponibilidad" element={<p>Disponibilidad</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe("ProtectedRoute", () => {
  test("envía al login cuando no hay sesión", () => {
    useAuth.mockReturnValue({ user: null });
    renderAt("/professional/disponibilidad");
    expect(screen.getByText("Página de login")).toBeInTheDocument();
  });

  test("muestra la página cuando el rol está permitido", () => {
    useAuth.mockReturnValue({ user: { id: 3, role: "professional" } });
    renderAt("/professional/disponibilidad");
    expect(screen.getByText("Disponibilidad")).toBeInTheDocument();
  });

  test("redirige al panel de su rol cuando el rol no está permitido", () => {
    useAuth.mockReturnValue({ user: { id: 5, role: "client" } });
    renderAt("/professional/disponibilidad");
    expect(screen.getByText("Panel del cliente")).toBeInTheDocument();
  });
});
