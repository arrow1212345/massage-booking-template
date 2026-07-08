import { redirect } from "next/navigation";
import { saveGoogleCode } from "@/lib/calendar";
import { isDemoAdminReadOnly } from "@/lib/auth";
export async function GET(request: Request) {
  if (isDemoAdminReadOnly()) redirect("/admin/calendar?demo=readonly");
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) await saveGoogleCode(code);
  redirect("/admin/calendar");
}

