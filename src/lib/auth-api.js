const authPath = "/api/auth";

export async function authRequest(action, body, method = "POST") {
  const response = await fetch(`${authPath}/${action}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    const validationMessage = Array.isArray(payload.errors)
      ? payload.errors
          .map((item) => item.message)
          .filter(Boolean)
          .join(" ")
      : "";
    throw new Error(
      validationMessage ||
        payload.message ||
        "Something went wrong. Please try again.",
    );
  }

  return payload;
}

export async function getCurrentUser() {
  const response = await fetch(`${authPath}/me`, {
    credentials: "include",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  return response.ok && payload.success ? payload.data : null;
}
