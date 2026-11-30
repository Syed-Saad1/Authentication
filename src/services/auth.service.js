import prisma from "@/lib/prisma";
import { comparePassword, hashPassword } from "@/utils/password";
import { createOTP, verifyOTP, consumeOTP } from "./otp.service";
import {
  createSession,
  revokeSession,
  revokeAllSessions,
} from "./session.service";
import { generateJWT } from "@/utils/jwt";
export const registerUser = async (data) => {
  const { name, email, password } = data;

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      isVerified: false,
    },
    select: {
      id: true,
      name: true,
      email: true,
      isVerified: true,
      createdAt: true,
    },
  });

  await createOTP({
    userId: user.id,
    purpose: "EMAIL_VERIFICATION",
  });

  return user;
};
export const loginUser = async (data) => {
  const { email, password } = data;

  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (!user.isVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  const session = await createSession({
    userId: user.id,
  });

  try {
    const token = await generateJWT({
      userId: user.id,
      sessionId: session.id,
      expiresAt: session.expiresAt,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
      },
      token,
      expiresAt: session.expiresAt,
    };
  } catch (error) {
    await revokeSession({
      sessionId: session.id,
      userId: user.id,
    });

    throw error;
  }
};
export const verifyEmail = async ({ email, otp }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.isVerified) {
    throw new Error("EMAIL_ALREADY_VERIFIED");
  }

  const record = await verifyOTP({
    userId: user.id,
    otp,
    purpose: "EMAIL_VERIFICATION",
  });

  return await prisma.$transaction(async (tx) => {
    await consumeOTP(tx, record.id);

    return await tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        isVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isVerified: true,
      },
    });
  });
};
export const resendOTP = async ({ email }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.isVerified) {
    throw new Error("EMAIL_ALREADY_VERIFIED");
  }

  await createOTP({
    userId: user.id,
    purpose: "EMAIL_VERIFICATION",
  });

  return { email: user.email };
};
export const forgotPassword = async ({ email }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.isVerified) {
    return;
  }

  await createOTP({
    userId: user.id,
    purpose: "PASSWORD_RESET",
  });
};
export const resetPassword = async ({ email, otp, newPassword }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.isVerified) {
    throw new Error("INVALID_RESET_REQUEST");
  }

  const record = await verifyOTP({
    userId: user.id,
    otp,
    purpose: "PASSWORD_RESET",
  });

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction(async (tx) => {
    await consumeOTP(tx, record.id);

    await tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        passwordHash,
      },
    });

    await revokeAllSessions({ userId: user.id }, tx);
  });
};
export const updatePassword = async ({
  userId,
  currentPassword,
  newPassword,
}) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isValid = await comparePassword(currentPassword, user.passwordHash);

  if (!isValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (!user.isVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  const isSamePassword = await comparePassword(newPassword, user.passwordHash);

  if (isSamePassword) {
    throw new Error("SAME_PASSWORD");
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: {
        id: user.id,
        passwordHash: user.passwordHash,
      },
      data: {
        passwordHash,
      },
    });

    if (result.count !== 1) {
      throw new Error("PASSWORD_CHANGED");
    }

    await tx.oTP.updateMany({
      where: {
        userId: user.id,
        purpose: "PASSWORD_RESET",
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
        debugCode: null,
      },
    });

    await revokeAllSessions({ userId: user.id }, tx);
  });
};
