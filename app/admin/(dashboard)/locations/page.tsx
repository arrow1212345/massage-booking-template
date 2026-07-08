import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertAdminWritable, isCurrentAdminReadOnly } from "@/lib/auth";

type LocationWithPrices = Awaited<ReturnType<typeof loadLocationsData>>["locations"][number];

async function createLocation(formData: FormData) {
  "use server";
  await assertAdminWritable();
  await prisma.location.create({ data: { name: String(formData.get("name")), address: String(formData.get("address")), description: String(formData.get("description") || ""), requiresCustomAddress: formData.get("requiresCustomAddress") === "on" } });
  revalidatePath("/admin/locations");
}

async function loadLocationsData() {
  const [locations, services] = await Promise.all([
    prisma.location.findMany({ include: { locationPrices: true }, orderBy: { name: "asc" } }),
    prisma.service.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return { locations, services };
}

function missingPriceServices(location: LocationWithPrices, services: Awaited<ReturnType<typeof loadLocationsData>>["services"]) {
  if (!location.isActive) return [];
  return services.filter((service) => !location.locationPrices.some((price) => price.serviceId === service.id && price.isActive && price.priceCents > 0));
}

export default async function AdminLocationsPage() {
  const readOnly = await isCurrentAdminReadOnly();
  const { locations, services } = await loadLocationsData();
  const warnings = locations
    .map((location) => ({ location, missing: missingPriceServices(location, services) }))
    .filter((item) => item.missing.length > 0);
  return (
    <>
      <h1>地點管理</h1>
      {readOnly ? <div className="notice" style={{ marginBottom: 16 }}>示範後台只能瀏覽，不能新增地點。</div> : null}
      {warnings.length ? (
        <div className="notice" style={{ marginBottom: 16 }}>
          <strong>有地點尚未設定服務價格：</strong>
          <ul>
            {warnings.map(({ location, missing }) => <li key={location.id}>{location.name}：{missing.map((service) => service.name).join("、")}</li>)}
          </ul>
        </div>
      ) : null}
      <form action={createLocation} className="panel form">
        <input name="name" disabled={readOnly} placeholder="地點名稱" required />
        <input name="address" disabled={readOnly} placeholder="地址" required />
        <textarea name="description" disabled={readOnly} placeholder="地點說明" />
        <label><input type="checkbox" name="requiresCustomAddress" disabled={readOnly} /> 需要客人填寫到府地址</label>
        <button disabled={readOnly}>新增地點</button>
      </form>
      <div className="grid two" style={{ marginTop: 24 }}>{locations.map((l) => {
        const missing = missingPriceServices(l, services);
        return <div className="card" key={l.id}><h2>{l.name}</h2><p>{l.address}</p><p>{l.requiresCustomAddress ? "需要填寫到府地址" : "固定地點"}</p>{missing.length ? <p className="price-warning">尚未設定價格：{missing.map((service) => service.name).join("、")}</p> : null}</div>;
      })}</div>
    </>
  );
}
