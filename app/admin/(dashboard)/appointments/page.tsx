import { AppointmentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatMoney } from "@/lib/format";
import { sendEmail } from "@/lib/email";
import { createCalendarEvent } from "@/lib/calendar";
import { assertAdminWritable, isCurrentAdminReadOnly } from "@/lib/auth";
import { isDemoSandboxEnabled } from "@/lib/demo";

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
    await sendEmail(appointment.clientEmail, "預約已確認", `你的預約 ${appointment.bookingNumber} 已確認，時間：${formatDateTime(appointment.startsAt)}。`);
  }
  if (status === "CANCELLED") await sendEmail(appointment.clientEmail, "預約已取消", `你的預約 ${appointment.bookingNumber} 已取消。`);
  revalidatePath("/admin/appointments");
}

async function deleteAppointment(formData: FormData) {
  "use server";
  await assertAdminWritable();
  const id = String(formData.get("id"));
  await prisma.appointment.delete({ where: { id } });
  revalidatePath("/admin/appointments");
}

export default async function AdminAppointmentsPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const sandbox = isDemoSandboxEnabled();
  const appointments = await prisma.appointment.findMany({ include: { service: true, location: true }, orderBy: { startsAt: "desc" }, take: 100 });
  return (
    <>
      <h1>預約管理</h1>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能更新預約狀態、寄信或寫入 Google Calendar。</div> : null}
      {sandbox ? <div className="notice" style={{ marginBottom: 16 }}>沙盒後台可以更新或刪除預約；資料會定期重置，確認/取消信與日曆都只會模擬。</div> : null}
      <table>
        <thead><tr><th>編號</th><th>客戶</th><th>服務</th><th>時間</th><th>狀態</th><th>操作</th></tr></thead>
        <tbody>{appointments.map((a) => <tr key={a.id}><td>{a.bookingNumber}</td><td>{a.clientName}<br />{a.clientEmail}</td><td>{a.service.name}<br />{a.location.name}<br />{formatMoney(a.priceCents)}</td><td>{formatDateTime(a.startsAt)}</td><td>{statusLabels[a.status]}</td><td><div className="form"><form action={updateStatus} className="form"><input type="hidden" name="id" value={a.id} /><select name="status" defaultValue={a.status} disabled={readOnly}>{Object.values(AppointmentStatus).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><button disabled={readOnly}>更新</button></form><form action={deleteAppointment}><input type="hidden" name="id" value={a.id} /><button className="button danger" disabled={readOnly}>刪除</button></form></div></td></tr>)}</tbody>
      </table>
    </>
  );
}
