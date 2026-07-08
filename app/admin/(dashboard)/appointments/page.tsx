import { Appointment, AppointmentStatus, Location, Service } from "@prisma/client";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatMoney } from "@/lib/format";
import { sendEmail } from "@/lib/email";
import { createCalendarEvent } from "@/lib/calendar";
import { assertAdminWritable, isCurrentAdminReadOnly } from "@/lib/auth";
import { isDemoSandboxEnabled } from "@/lib/demo";

type AppointmentWithRelations = Appointment & {
  service: Service;
  location: Location;
};

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "待確認",
  CONFIRMED: "已確認",
  CANCELLED: "已取消",
  RESCHEDULE_REQUIRED: "需改期",
  COMPLETED: "已完成",
};

async function updateStatus(formData: FormData) {
  "use server";
  await assertAdminWritable();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as AppointmentStatus;
  const appointment = await prisma.appointment.update({ where: { id }, data: { status }, include: { service: true } });
  if (status === "CONFIRMED") {
    const eventId = await createCalendarEvent(`${appointment.service.name} - ${appointment.clientName}`, appointment.startsAt, appointment.endsAt);
    await prisma.appointment.update({ where: { id }, data: { googleCalendarEventId: eventId } });
    await sendEmail(appointment.clientEmail, "預約已確認", `你的預約 ${appointment.bookingNumber} 已確認，時間：${formatDateTime(appointment.startsAt)}。`, appointment.id);
  }
  if (status === "CANCELLED") await sendEmail(appointment.clientEmail, "預約已取消", `你的預約 ${appointment.bookingNumber} 已取消。`, appointment.id);
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar-view");
}

async function deleteAppointment(formData: FormData) {
  "use server";
  await assertAdminWritable();
  const id = String(formData.get("id"));
  await prisma.appointment.delete({ where: { id } });
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar-view");
}

export default async function AdminAppointmentsPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const sandbox = isDemoSandboxEnabled();
  const appointments = await prisma.appointment.findMany({ include: { service: true, location: true }, orderBy: { startsAt: "asc" }, take: 100 });
  const pending = appointments.filter((appointment) => appointment.status === "PENDING" || appointment.status === "RESCHEDULE_REQUIRED");
  const confirmed = appointments.filter((appointment) => appointment.status === "CONFIRMED");
  const history = appointments.filter((appointment) => !pending.includes(appointment) && !confirmed.includes(appointment));

  return (
    <>
      <div className="section-head">
        <div>
          <h1>預約管理</h1>
          <p>先處理待確認，再管理已確認預約；測試資料可在沙盒後台刪除。</p>
        </div>
        <Link className="button secondary" href="/admin/calendar-view">切到行事曆</Link>
      </div>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能更新預約狀態、寄信或寫入 Google Calendar。</div> : null}
      {sandbox ? <div className="notice" style={{ marginBottom: 16 }}>沙盒後台可以更新或刪除預約；資料會定期重置，確認/取消信與日曆都只會模擬。</div> : null}

      <AppointmentSection title="待確認" description="新預約與需改期預約會在這裡處理。" appointments={pending} readOnly={readOnly} />
      <AppointmentSection title="已確認" description="已排程的預約可以改狀態、取消或刪除測試資料。" appointments={confirmed} readOnly={readOnly} />
      <AppointmentSection title="歷史紀錄" description="已取消、已完成等紀錄放在這裡。" appointments={history} readOnly={readOnly} />
    </>
  );
}

function AppointmentSection({ title, description, appointments, readOnly }: { title: string; description: string; appointments: AppointmentWithRelations[]; readOnly: boolean }) {
  return (
    <section className="section compact-section">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="pill">{appointments.length} 筆</span>
      </div>
      {appointments.length ? (
        <div className="grid two">
          {appointments.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} readOnly={readOnly} />)}
        </div>
      ) : (
        <div className="panel">目前沒有{title}預約。</div>
      )}
    </section>
  );
}

function AppointmentCard({ appointment, readOnly }: { appointment: AppointmentWithRelations; readOnly: boolean }) {
  return (
    <article className="card appointment-card">
      <div className="appointment-card-head">
        <div>
          <p className="eyebrow">{appointment.bookingNumber}</p>
          <h3>{appointment.service.name}</h3>
        </div>
        <span className="pill">{statusLabels[appointment.status]}</span>
      </div>
      <div className="appointment-details">
        <p><strong>客戶</strong>{appointment.clientName} / {appointment.clientEmail}</p>
        <p><strong>時間</strong>{formatDateTime(appointment.startsAt)}</p>
        <p><strong>地點</strong>{appointment.location.name}</p>
        <p><strong>金額</strong>{formatMoney(appointment.priceCents)}</p>
        {appointment.note ? <p><strong>備註</strong>{appointment.note}</p> : null}
        {appointment.googleCalendarEventId ? <p><strong>日曆</strong>{appointment.googleCalendarEventId}</p> : null}
      </div>
      <div className="appointment-actions">
        <form action={updateStatus} className="form inline-form">
          <input type="hidden" name="id" value={appointment.id} />
          <select name="status" defaultValue={appointment.status} disabled={readOnly}>
            {Object.values(AppointmentStatus).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
          </select>
          <button disabled={readOnly}>更新</button>
        </form>
        <form action={deleteAppointment}>
          <input type="hidden" name="id" value={appointment.id} />
          <button className="button danger" disabled={readOnly}>刪除</button>
        </form>
      </div>
    </article>
  );
}
