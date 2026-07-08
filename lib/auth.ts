import crypto from "crypto";
import { cookies } from "next/headers";
import { isDemoSandboxEnabled } from "@/lib/demo";

const adminCookieName = "massage_template_admin";
const clientCookieName = "massage_template_client";

type AdminRole = "admin" | "demo";

function secret(name: string) {
  return process.env[name] || process.env.ADMIN_SESSION_SECRET || "local-development-secret";
}

function sign(value: string, key: string) {
  return crypto.createHmac("sha256", key).update(value).digest("hex");
}

export function createSignedValue(value: string, keyName: string) {
  return `${value}.${sign(value, secret(keyName))}`;
}

export function readSignedValue(raw: string | undefined, keyName: string) {
  if (!raw) return null;
  const [value, signature] = raw.split(".");
  if (!value || !signature) return null;
  return sign(value, secret(keyName)) === signature ? value : null;
}

export function isDemoAdminEnabled() {
  return process.env.DEMO_ADMIN_ENABLED === "true";
}

export function isDemoAdminReadOnly() {
  return isDemoAdminEnabled() && process.env.DEMO_ADMIN_READ_ONLY === "true" && !isDemoSandboxEnabled();
}

export async function getAdminRole(): Promise<AdminRole | null> {
  const store = await cookies();
  const value = readSignedValue(store.get(adminCookieName)?.value, "ADMIN_SESSION_SECRET");
  return value === "admin" || value === "demo" ? value : null;
}

export async function isAdminAuthenticated() {
  return (await getAdminRole()) !== null;
}

export async function isCurrentAdminReadOnly() {
  const role = await getAdminRole();
  return role === "demo" && isDemoAdminReadOnly();
}

export async function assertAdminWritable() {
  if (await isCurrentAdminReadOnly()) {
    throw new Error("這是示範站只讀後台，不能新增、修改、刪除、寄信或連接外部服務。");
  }
}

export async function setAdminSession(role: AdminRole = "admin") {
  const store = await cookies();
  store.set(adminCookieName, createSignedValue(role, "ADMIN_SESSION_SECRET"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function setClientSession(email: string) {
  const store = await cookies();
  store.set(clientCookieName, createSignedValue(email, "CLIENT_SESSION_SECRET"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getClientEmail() {
  const store = await cookies();
  return readSignedValue(store.get(clientCookieName)?.value, "CLIENT_SESSION_SECRET");
}
