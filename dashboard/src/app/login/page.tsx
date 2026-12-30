import { redirect } from "next/navigation";

import { getSessionForPublicPage } from "@/lib/auth/session";

import { LoginExperience } from "./login-experience";

export default async function LoginPage() {
  const session = await getSessionForPublicPage();

  if (session) {
    redirect("/overview");
  }

  return <LoginExperience />;
}
