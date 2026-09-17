export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureDefaultAdmin } = await import("@/lib/seed-admin");
  try {
    await ensureDefaultAdmin();
  } catch (error) {
    console.error("[AUTH] default admin seed failed", error);
  }
}
