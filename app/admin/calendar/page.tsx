import Link from "next/link";
import { getGoogleAuthUrl, isGoogleConfigured } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";
import { isCurrentAdminReadOnly } from "@/lib/auth";

export default async function AdminCalendarPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const connections = await prisma.calendarConnection.findMany({ orderBy: { createdAt: "desc" }, take: 5 });
  const authUrl = getGoogleAuthUrl();
  return (
    <>
      <h1>Google Calendar</h1>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能連接 Google Calendar。</div> : null}
      {!isGoogleConfigured() ? <div className="notice">尚未設定 Google OAuth 環境變數。</div> : readOnly ? <span className="button secondary disabled-link">連接 Google Calendar</span> : <Link className="button" href={authUrl || "#"}>連接 Google Calendar</Link>}
      <div className="grid" style={{ marginTop: 24 }}>{connections.map((c) => <div className="card" key={c.id}><h2>{c.googleAccountEmail}</h2><p>日曆：{c.calendarId}</p></div>)}</div>
    </>
  );
}
