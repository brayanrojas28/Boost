import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PublicProfessionalProfile from "../pages/professionals.module/PublicProfessionalProfile";
import { FeedbackProvider } from "../components/feedback/FeedbackProvider";
import useAuth from "../hooks/useAuth";
import { getProfessional } from "../services/professionals.service";
import { bookSession, listDays, listSlots } from "../services/scheduling.service";
import { localDateString } from "../utils/format";

jest.mock("../hooks/useAuth");
jest.mock("../services/professionals.service");
jest.mock("../services/scheduling.service");
jest.mock("../services/contact.service");

const tomorrow = localDateString(1);

const professional = {
  id: 7,
  idProfessional: 2,
  fullName: "Laura Gómez",
  profession: "psicología",
  city: "Medellín",
  bio: "Psicóloga.",
  languages: [],
  softSkills: [],
  verificationStatus: "verified",
  isVerified: true,
};

const renderProfile = () =>
  render(
    <FeedbackProvider>
      <MemoryRouter initialEntries={["/professional/public/7"]}>
        <Routes>
          <Route path="/professional/public/:id" element={<PublicProfessionalProfile />} />
          <Route path="/citas" element={<p>Mis citas</p>} />
        </Routes>
      </MemoryRouter>
    </FeedbackProvider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  getProfessional.mockResolvedValue(professional);
  listDays.mockResolvedValue([{ date: tomorrow, total: 2, available: 1 }]);
  listSlots.mockResolvedValue([
    { id: 11, date: tomorrow, startTime: "09:00", endTime: "10:00", status: "available" },
    { id: 12, date: tomorrow, startTime: "10:00", endTime: "11:00", status: "booked" },
  ]);
});

test("un cliente elige un horario libre y agenda la cita", async () => {
  useAuth.mockReturnValue({ user: { id: 1, role: "client", fullName: "Camila" } });
  bookSession.mockResolvedValue({ message: "Cita agendada correctamente." });
  renderProfile();

  expect(await screen.findByRole("heading", { name: "Laura Gómez" })).toBeInTheDocument();
  const slot = await screen.findByRole("button", { name: "09:00 – 10:00" });
  // Booked slots are not offered.
  expect(screen.queryByRole("button", { name: "10:00 – 11:00" })).not.toBeInTheDocument();
  expect(listDays).toHaveBeenCalledWith(7);

  userEvent.click(slot);
  userEvent.type(screen.getByLabelText(/sobre qué quieres tratar/i), "Primera sesión");
  userEvent.click(screen.getByRole("button", { name: "Confirmar cita" }));

  await waitFor(() => expect(bookSession).toHaveBeenCalledWith({ idAvailability: 11, service: "Primera sesión" }));
  expect(await screen.findByText("Mis citas")).toBeInTheDocument();
});

test("sin sesión pide iniciar sesión en lugar de mostrar horarios", async () => {
  useAuth.mockReturnValue({ user: null });
  renderProfile();
  expect(await screen.findByRole("link", { name: "Inicia sesión" })).toBeInTheDocument();
  expect(listDays).not.toHaveBeenCalled();
});

test("un profesional no verificado no se puede agendar", async () => {
  useAuth.mockReturnValue({ user: { id: 1, role: "client" } });
  getProfessional.mockResolvedValue({ ...professional, verificationStatus: "pending", isVerified: false });
  renderProfile();
  expect(await screen.findByText(/todavía no ha sido verificado/i)).toBeInTheDocument();
  expect(listDays).not.toHaveBeenCalled();
});
