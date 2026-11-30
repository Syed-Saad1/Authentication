import { SignJWT, jwtVerify } from "jose";
const getSecretKey = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET_NOT_CONFIGURED");
  }

  return new TextEncoder().encode(secret);
};
export const generateJWT = async ({ userId, sessionId, expiresAt }) => {
  return await new SignJWT({
    sid: sessionId,
  })
    .setProtectedHeader({
      alg: "HS256",
      typ: "JWT",
    })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getSecretKey());
};
export const verifyJWT = async (token) => {
  const { payload } = await jwtVerify(token, getSecretKey(), {
    algorithms: ["HS256"],
    requiredClaims: ["sub", "sid", "iat", "exp"],
  });

  if (
    typeof payload.sub !== "string" ||
    typeof payload.sid !== "string" ||
    !payload.sub ||
    !payload.sid
  ) {
    throw new Error("INVALID_TOKEN_PAYLOAD");
  }

  return payload;
};
