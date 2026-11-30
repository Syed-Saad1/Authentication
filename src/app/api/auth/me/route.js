import { getMeController } from "@/controllers/auth.controller";
import { connection } from "next/server";

export async function GET(request) {
  await connection;
  return getMeController(request);
}
