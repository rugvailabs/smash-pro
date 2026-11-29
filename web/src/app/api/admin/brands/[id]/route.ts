import { deleteBrand, updateBrand } from "@/server/admin";
import { handle, json } from "@/server/http";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await ctx.params;
    const body = (await req.json()) as { name?: string; notes?: string | null };
    await updateBrand(Number(id), { name: body.name, notes: body.notes });
    return json({ ok: true });
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await ctx.params;
    await deleteBrand(Number(id));
    return json({ ok: true });
  });
}
