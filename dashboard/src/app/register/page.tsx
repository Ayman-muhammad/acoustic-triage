import { redirect } from "next/navigation";

import { getSessionForPublicPage } from "@/lib/auth/session";

import { RegisterExperience } from "./register-experience";

export default async function RegisterPage() {
  const session = await getSessionForPublicPage();

  if (session) {
    redirect("/overview");
  }

  return <RegisterExperience />;
}
