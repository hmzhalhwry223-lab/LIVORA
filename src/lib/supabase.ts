import { createClient } from "@supabase/supabase-js";

// This feature branch is deliberately pinned to the isolated TEST project.
// Do not merge this configuration into mainnet/production.
export const supabaseUrl = "https://wydonesmxsfcfymiijos.supabase.co";
export const supabasePublishableKey = "sb_publishable_Y0cQkHYHmRA4Mjp5CXkFIA_Q5l2Jg5q";

const createAccountClient = (uid?: string) => createClient(supabaseUrl, supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, ...(uid ? { storageKey: `livora-auth-${uid}` } : {}) },
});
const ACTIVE_ACCOUNT_KEY = "livora-active-pi-account";
const readActiveUid = (): string | null => {
  try { return typeof localStorage === "undefined" ? null : localStorage.getItem(ACTIVE_ACCOUNT_KEY); }
  catch { return null; }
};
const initialActiveUid = readActiveUid();
let activeClient = createAccountClient(initialActiveUid || undefined);
const accountClients = new Map<string, ReturnType<typeof createAccountClient>>();
if (initialActiveUid) accountClients.set(initialActiveUid, activeClient);
const activeClientListeners = new Set<() => void>();
export const supabase = new Proxy(activeClient, {
  get(_target, property) {
    const client = activeClient;
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
}) as typeof activeClient;
export type LivoraSavedAccount = { uid: string; userId: string; username: string };
const ACCOUNTS_KEY = "livora-saved-pi-accounts";
export function getSavedPiAccounts(): LivoraSavedAccount[] {
  try {
    const value = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is LivoraSavedAccount => !!item && typeof item.uid === "string" && typeof item.userId === "string" && typeof item.username === "string");
  } catch { return []; }
}
export function rememberPiAccount(account: LivoraSavedAccount): void {
  const accounts = getSavedPiAccounts().filter(item => item.uid !== account.uid);
  accounts.unshift(account);
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts.slice(0, 10))); }
  catch (error) { console.warn("Could not save LIVORA account list:", error); }
}
export function forgetPiAccount(uid: string): void {
  const accounts = getSavedPiAccounts().filter(item => item.uid !== uid);
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); }
  catch (error) { console.warn("Could not update LIVORA account list:", error); }
}
export function forgetPiAccount(uid: string): void {
  const accounts = getSavedPiAccounts().filter(item => item.uid !== uid);
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); }
  catch (error) { console.warn("Could not update LIVORA account list:", error); }
}
export function getPiAccountClient(uid: string) {
  const normalizedUid = String(uid || "").trim();
  if (!normalizedUid) throw new Error("Missing Pi account identifier.");
  let client = accountClients.get(normalizedUid);
  if (!client) { client = createAccountClient(normalizedUid); accountClients.set(normalizedUid, client); }
  return client;
}
export async function activatePiAccount(uid: string): Promise<void> {
  const normalizedUid = String(uid || "").trim();
  const nextClient = getPiAccountClient(normalizedUid);
  const { data, error } = await nextClient.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("This account session has expired. Please sign in again.");
  if (activeClient !== nextClient) {
    const previousClient = activeClient;
    try { await previousClient.removeAllChannels(); } catch (error) { console.warn("Could not close previous account realtime channels:", error); }
    activeClient = nextClient;
  }
  try { localStorage.setItem(ACTIVE_ACCOUNT_KEY, normalizedUid); }
  catch (error) { console.warn("Could not persist the active LIVORA account:", error); }
  activeClientListeners.forEach(listener => listener());
}
export function registerActivePiAccount(uid: string): void {
  const normalizedUid = String(uid || "").trim();
  if (!normalizedUid) return;
  accountClients.set(normalizedUid, activeClient);
  try { localStorage.setItem(ACTIVE_ACCOUNT_KEY, normalizedUid); }
  catch (error) { console.warn("Could not persist the active LIVORA account:", error); }
}

export function subscribeToActiveSupabaseClient(listener: () => void): () => void {
  activeClientListeners.add(listener);
  return () => activeClientListeners.delete(listener);
}
