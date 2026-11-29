import { redirect } from "next/navigation";

// Roles are now added inside "New debrief".
export default function NewRolePage() {
  redirect("/app/new");
}
