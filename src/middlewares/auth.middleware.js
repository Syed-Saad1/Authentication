import prisma from "@/lib/prisma";
import { getAuthToken } from "@/utils/cookie";
import { verifyJWT } from "@/utils/jwt";
import { verifySession } from "@/services/session.service";

export const getCurrentUser = async () => {
  const token = await getAuthToken();

  if (!token) {
    return null;
  }

  const payload = await verifyJWT(token);

  const session = await verifySession({
    sessionId: payload.sid,
    userId: payload.sub,
  });

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      isVerified: true,
      createdAt: true,
    },
  });

  if (!user || !user.isVerified) {
    return null;
  }

  return {
    user,
    session,
  };
};
export const requireAuth = async () => {
  const auth = await getCurrentUser();

  if (!auth) {
    throw new Error("UNAUTHORIZED");
  }

  return auth;
};
