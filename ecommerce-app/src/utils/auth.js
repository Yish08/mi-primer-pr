import { loginRequest, registerRequest } from "../services/authService";

function extractAuthError(err, fallback) {
  const data = err.response?.data;
  if (data?.message) return data.message;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.msg).join(". ");
  }
  if (!err.response) {
    return "No se pudo conectar con el servidor. Verifica tu conexión.";
  }
  return fallback;
}

export async function register(name, email, password, phone) {
  try {
    await registerRequest(name, email, password, phone);
    return await login(email, password);
  } catch (err) {
    const msg = extractAuthError(err, "Error al crear la cuenta");
    return { success: false, error: msg };
  }
}

export async function login(email, password) {
  try {
    const data = await loginRequest(email, password);
    localStorage.setItem("authToken", data.token);
    localStorage.setItem("refreshToken", data.refreshToken);
    window.dispatchEvent(new Event("storage"));
    return { success: true };
  } catch (err) {
    const msg = extractAuthError(err, "Error al iniciar sesión");
    return { success: false, error: msg };
  }
}

export function logout() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("cart");
  window.dispatchEvent(new Event("storage"));
}

function decodeToken(token) {
  try {
    const paylod = token.split(".")[1];
    return JSON.parse(atob(paylod));
  } catch {
    return null;
  }
}

export function getCurrentUser() {
  const token = localStorage.getItem("authToken");
  if (!token) return null;
  return decodeToken(token);
}

export function isAuthenticated() {
  const token = localStorage.getItem("authToken");
  return token !== null;
}
