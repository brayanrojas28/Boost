# BOOST — Frontend

React 19 single-page application for the BOOST platform (UI in Spanish).
See the [main README](../README.md) for the full project documentation.

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Development server on http://localhost:3000 |
| `npm test` | Unit tests (Jest + React Testing Library) |
| `npm run build` | Production build in `build/` |

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `REACT_APP_API_URL` | *(empty)* | Base URL of the API, e.g. `http://localhost:8080`. When empty, requests go to the same origin (`/api`), which is how the Docker/nginx setup works. |

Copy `.env.example` to `.env` to set it locally.

## Structure

```
src/
  components/   layout, routing (ProtectedRoute), feedback (toasts/confirm), ui kit, scheduling
  context/      AuthContext (JWT session)
  hooks/        useAuth, useApi
  pages/        one folder per screen (*.module)
  services/     API client (api.js) and one module per backend area
  styles/       shared ui.css / pages.css
  utils/        Spanish labels and formatters
  __tests__/    React Testing Library tests
```
