import { AppointmentStatus } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";

type ViewMode = "day" | "week" | "month";

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "待確認",
  CONFIRMED: "已確認",
  CANCELLED: "已取消",
  RESCHEDULE_REQUIRED: "需改期",
  COMPLETED: "已完成",
};

const statusClass: Record<AppointmentStatus, string> = {
  PENDING: "calendar-event pending",
  CONFIRMED: "calendar-event confirmed",
  CANCELLED: "calendar-event cancelled",
  RESCHEDULE_REQUIRED: "calendar-event reschedule",
  COMPLETED: "calendar-event completed",
};

function taipeiDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function taipeiTime(date: Date) {
  return new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

function taipeiMidnight(dateStr: string) {
  return new Date(`${dateStr}T00:00:00+08:00`);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function weekdayIndex(date: Date) {
  const label = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Taipei", weekday: "short" }).format(date);
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[label] ?? 0;
}

function viewRange(mode: ViewMode, dateStr: string) {
  const base = taipeiMidnight(dateStr);
  if (mode === "day") return { startsAt: base, endsAt: addDays(base, 1), days: [base] };
  if (mode === "week") {
    const start = addDays(base, -weekdayIndex(base));
    return { startsAt: start, endsAt: addDays(start, 7), days: Array.from({ length: 7 }, (_, index) => addDays(start, index)) };
  }
  const [year, month] = dateStr.split("-").map(Number);
  const start = taipeiMidnight(`${year}-${String(month).padStart(2, "0")}-01`);
  const end = month === 12 ? taipeiMidnight(`${year + 1}-01-01`) : taipeiMidnight(`${year}-${String(month + 1).padStart(2, "0")}-01`);
  const days = [];
  for (let day = new Date(start); day < end; day = addDays(day, 1)) days.push(day);
  return { startsAt: start, endsAt: end, days };
}

export default async function AdminCalendarViewPage({ searchParams }: { searchParams: Promise<{ date?: string; view?: string }> }) {
  const params = await searchParams;
  const mode = params.view === "week" || params.view === "month" ? params.view : "day";
  const selectedDate = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : taipeiDate(new Date());
  const range = viewRange(mode, selectedDate);
  const appointments = await prisma.appointment.findMany({
    where: { startsAt: { gte: range.startsAt, lt: range.endsAt } },
    include: { service: true, location: true },
    orderBy: { startsAt: "asc" },
  });
  const grouped = new Map<string, typeof appointments>();
  for (const appointment of appointments) {
    const key = taipeiDate(appointment.startsAt);
    grouped.set(key, [...(grouped.get(key) ?? []), appointment]);
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h1>預約行事曆</h1>
          <p>用日、週、月視圖查看按摩預約。這裡只顯示模板的預約、服務與地點資料。</p>
        </div>
        <Link className="button secondary" href="/admin/appointments">回預約管理</Link>
      </div>
      <form className="panel calendar-toolbar">
        <label>日期<input name="date" type="date" defaultValue={selectedDate} /></label>
        <label>視圖
          <select name="view" defaultValue={mode}>
            <option value="day">日</option>
            <option value="week">週</option>
            <option value="month">月</option>
          </select>
        </label>
        <button type="submit">查看</button>
      </form>
      <div className={mode === "month" ? "calendar-grid month" : "calendar-grid"}>
        {range.days.map((day) => {
          const key = taipeiDate(day);
          const items = grouped.get(key) ?? [];
          return (
            <section className="calendar-day card" key={key}>
              <div className="calendar-day-head">
                <h2>{key}</h2>
                <span className="pill">{items.length} 筆</span>
              </div>
              {items.length ? (
                <div className="calendar-events">
                  {items.map((appointment) => (
                    <article className={statusClass[appointment.status]} key={appointment.id}>
                      <div className="calendar-event-time">{taipeiTime(appointment.startsAt)}–{taipeiTime(appointment.endsAt)}</div>
                      <strong>{appointment.service.name}</strong>
                      <p>{appointment.clientName} · {appointment.location.name}</p>
                      <p>{statusLabels[appointment.status]} · {formatMoney(appointment.priceCents)}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p>沒有預約。</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
