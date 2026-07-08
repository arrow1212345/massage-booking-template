import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertAdminWritable, isCurrentAdminReadOnly } from "@/lib/auth";

async function saveSettings(formData: FormData) {
  "use server";
  await assertAdminWritable();
  const data = {
    brandName: String(formData.get("brandName")),
    homeTitle: String(formData.get("homeTitle")),
    homeSubtitle: String(formData.get("homeSubtitle")),
    contactEmail: String(formData.get("contactEmail") || ""),
  };
  await prisma.siteSetting.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  revalidatePath("/");
}

export default async function AdminSettingsPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const s = await prisma.siteSetting.findFirst();
  return (
    <>
      <h1>網站設定</h1>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能儲存網站設定。</div> : null}
      <form action={saveSettings} className="panel form">
        <label>品牌名稱<input name="brandName" disabled={readOnly} defaultValue={s?.brandName || "按摩工作室"} /></label>
        <label>首頁標題<input name="homeTitle" disabled={readOnly} defaultValue={s?.homeTitle || "讓客人更容易完成預約"} /></label>
        <label>首頁說明<textarea name="homeSubtitle" disabled={readOnly} defaultValue={s?.homeSubtitle || ""} /></label>
        <label>聯絡 Email<input name="contactEmail" disabled={readOnly} defaultValue={s?.contactEmail || ""} /></label>
        <button disabled={readOnly}>儲存設定</button>
      </form>
    </>
  );
}
