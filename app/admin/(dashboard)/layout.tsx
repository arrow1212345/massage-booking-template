import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminRole, isCurrentAdminReadOnly } from "@/lib/auth";
import { isDemoSandboxEnabled } from "@/lib/demo";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const role = await getAdminRole();
  if (!role) redirect("/admin/login");
  const readOnly = await isCurrentAdminReadOnly();
  const sandbox = isDemoSandboxEnabled();
  return (
    <main className="container" style={{ padding: "32px 0" }}>
      <div className="links" style={{ marginBottom: 24, justifyContent: "flex-start" }}>
        <Link href="/admin">總覽</Link>
        <Link href="/admin/appointments">預約</Link>
        <Link href="/admin/calendar-view">預約行事曆</Link>
        <Link href="/admin/services">服務</Link>
        <Link href="/admin/locations">地點</Link>
        <Link href="/admin/availability">可預約時段</Link>
        <Link href="/admin/calendar">日曆</Link>
        <Link href="/admin/settings">網站設定</Link>
      </div>
      {readOnly ? (
        <div className="notice demo-banner">
          Demo read-only mode：你目前正在瀏覽示範後台。所有新增、修改、刪除、寄信與外部服務連線都已由後端停用。
        </div>
      ) : null}
      {sandbox ? (
        <div className="notice demo-banner">
          Demo sandbox mode：你可以完整操作後台；資料會定期重置，Email、LINE 與 Google Calendar 只會模擬，不會真的送出或寫入外部服務。
        </div>
      ) : null}
      {children}
    </main>
  );
}
