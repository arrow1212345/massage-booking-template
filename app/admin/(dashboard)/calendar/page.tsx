import Link from "next/link";
import { getGoogleAuthUrl, isGoogleConfigured } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";
import { isCurrentAdminReadOnly } from "@/lib/auth";
import { shouldMockExternalServices } from "@/lib/demo";

export default async function AdminCalendarPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const mocked = shouldMockExternalServices();
  const connections = await prisma.calendarConnection.findMany({ orderBy: { createdAt: "desc" }, take: 5 });
  const authUrl = getGoogleAuthUrl();
  return (
    <>
      <h1>Google Calendar</h1>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能連接 Google Calendar。</div> : null}
      {mocked ? <div className="notice" style={{ marginBottom: 16 }}>沙盒模式會模擬 Google Calendar：確認預約時會產生 demo event id，但不會寫入真實日曆。</div> : null}
      {!isGoogleConfigured() ? <div className="notice">尚未設定 Google OAuth 環境變數。</div> : readOnly || mocked ? <span className="button secondary disabled-link">連接 Google Calendar</span> : <Link className="button" href={authUrl || "#"}>連接 Google Calendar</Link>}
      <div className="grid" style={{ marginTop: 24 }}>{connections.map((c) => <div className="card" key={c.id}><h2>{c.googleAccountEmail}</h2><p>日曆：{c.calendarId}</p></div>)}</div>
    </>
  );
}
