const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
  roles: string[];
  role: string;
  permissions: string[];
  scope: string[];
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
};

export type AuthSession = AuthTokens & {
  user: AuthUser;
};

export type LoginChallenge = {
  requiresOtp: true;
  challengeToken: string;
  expiresIn: number;
};

export type LoginResponse = AuthSession | LoginChallenge;

export function isLoginChallenge(
  response: LoginResponse,
): response is LoginChallenge {
  return (
    "requiresOtp" in response &&
    response.requiresOtp === true &&
    typeof response.challengeToken === "string"
  );
}

export type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

function backendUrl(path: string): string {
  return `${BACKEND_API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      message?: string | string[];
    };
    if (Array.isArray(body.message)) return body.message.join(", ");
    if (body.message) return body.message;
  } catch {
    // Ignore malformed error bodies and use a fallback below.
  }
  if (response.status === 401) return "Invalid email or password";
  return "Authentication request failed";
}

async function backendFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(backendUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(8000),
  });
}

function serviceUnavailable(error: unknown): BackendResult<never> {
  console.error("Auth backend request failed:", error);
  return {
    ok: false,
    status: 503,
    message: "Authentication service is unavailable. Please try again.",
  };
}

export async function loginWithBackend(
  email: string,
  password: string,
): Promise<BackendResult<LoginResponse>> {
  try {
    const response = await backendFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await readErrorMessage(response),
      };
    }
    return { ok: true, data: (await response.json()) as LoginResponse };
  } catch (error) {
    return serviceUnavailable(error);
  }
}

export async function verifyOtpWithBackend(
  challengeToken: string,
  code: string,
): Promise<BackendResult<AuthSession>> {
  try {
    const response = await backendFetch("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ challengeToken, code }),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await readErrorMessage(response),
      };
    }
    return { ok: true, data: (await response.json()) as AuthSession };
  } catch (error) {
    return serviceUnavailable(error);
  }
}

export async function refreshWithBackend(
  refreshToken: string,
): Promise<BackendResult<AuthSession>> {
  try {
    const response = await backendFetch("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await readErrorMessage(response),
      };
    }
    return { ok: true, data: (await response.json()) as AuthSession };
  } catch (error) {
    return serviceUnavailable(error);
  }
}

export async function logoutWithBackend(refreshToken: string): Promise<void> {
  try {
    await backendFetch("/api/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  } catch (error) {
    console.error("Failed to revoke refresh token:", error);
  }
}

export async function fetchCurrentUser(
  accessToken: string,
): Promise<AuthUser | null> {
  try {
    const response = await backendFetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) return null;
    return (await response.json()) as AuthUser;
  } catch (error) {
    console.error("Failed to load current user:", error);
    return null;
  }
}
