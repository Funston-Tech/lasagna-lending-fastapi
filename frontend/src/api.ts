const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/$/, "");

export interface SignupPayload {
  phone_number: string;
  first_name: string;
  last_name: string;
  dob: string;
  address_line1: string;
  city: string;
  state: string;
  postal_code: string;
  ssn: string;
  email: string;
  password: string;
  loan_amount: string;
}

export interface LoginPayload {
  phone_number: string;
  password: string;
}

interface Profile {
  name: string;
  email: string;
  phone_number: string;
  dob: string;
  address: string;
  ssn: string;
}

interface Application {
  id: number;
  requested_amount: string;
  status: string;
  created_at: string;
}

export type Session =
  | { authenticated: false }
  | { authenticated: true; profile: Profile; application: Application | null };

interface ErrorBody {
  detail?: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(message: string, status = 0, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: init.body
        ? { "Content-Type": "application/json", ...init.headers }
        : init.headers,
    });
  } catch {
    throw new ApiError(
      "We could not connect to Lasagna Lending. Please check your connection and try again.",
    );
  }

  const body = (await response.json().catch(() => null)) as
    | (ErrorBody & T)
    | null;
  if (!response.ok) {
    throw new ApiError(
      body?.detail || "Something went wrong. Please try again.",
      response.status,
      body?.errors || {},
    );
  }
  return body as T;
}

export function getSession(): Promise<Session> {
  return request<Session>("/api/auth/session");
}

export function signup(payload: SignupPayload): Promise<Session> {
  return request<Session>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: LoginPayload): Promise<Session> {
  return request<Session>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}
