import { redirect } from "next/navigation";
import { saveGoogleCode } from "@/lib/calendar";
import { isDemoAdminReadOnly } from "@/lib/auth";
import { shouldMockExternalServices } from "@/lib/demo";
export async function GET(request: Request) {
  if (isDemoAdminReadOnly() || shouldMockExternalServices()) redirect("/admin/calendar?demo=mocked");
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) await saveGoogleCode(code);
  redirect("/admin/calendar");
}

