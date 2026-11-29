import { redirect } from "next/navigation";
import { Welcome } from "@/components/Welcome";
import { getUser } from "@/lib/supabase/server";

export default async function Landing() {
  const { user } = await getUser();
  if (user) redirect("/app");
  return <Welcome />;
}
