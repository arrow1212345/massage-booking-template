import { redirect } from "next/navigation";
import { isDemoAdminEnabled, setAdminSession } from "@/lib/auth";
import { isDemoSandboxEnabled } from "@/lib/demo";

async function login(formData: FormData) {
  "use server";
  const password = String(formData.get("password") || "");
  if (password && password === process.env.ADMIN_PASSWORD) {
    await setAdminSession("admin");
    redirect("/admin");
  }
  if (isDemoAdminEnabled() && password && password === process.env.DEMO_ADMIN_PASSWORD) {
    await setAdminSession("demo");
    redirect("/admin");
  }
  redirect("/admin/login?error=1");
}

export default function AdminLoginPage({ searchParams }: { searchParams?: { error?: string } }) {
  const demoEnabled = isDemoAdminEnabled();
  const sandbox = isDemoSandboxEnabled();
  return (
    <main className="container" style={{ padding: "72px 0" }}>
      <div className="panel">
        <h1>後台登入</h1>
        {searchParams?.error ? <div className="notice danger">密碼不正確，請重新輸入。</div> : null}
        {demoEnabled ? (
          <div className="notice" style={{ marginBottom: 16 }}>
            {sandbox ? "這個示範站開放可寫入沙盒後台。請使用提供的 demo 密碼登入；資料會定期重置，外部通知與日曆會模擬處理。" : "這個示範站開放 demo 後台。請使用提供的 demo 密碼登入；登入後只能瀏覽，不能改動資料。"}
          </div>
        ) : null}
        <form action={login} className="form">
          <label>密碼<input name="password" type="password" required /></label>
          <button type="submit">登入</button>
        </form>
      </div>
    </main>
  );
}
