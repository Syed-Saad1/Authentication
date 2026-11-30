import { getMeController } from "@/controllers/auth.controller";

export async function GET() {
  return getMeController();
}
