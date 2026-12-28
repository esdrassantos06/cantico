import {
  getPublicObject,
  isObjectStorageConfigured,
} from "@/lib/storage/object-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  const { key } = await context.params;
  const objectKey = key.join("/");
  if (!objectKey || objectKey.includes("..") || !isObjectStorageConfigured()) {
    return new Response("Não encontrado.", { status: 404 });
  }
  try {
    const response = await getPublicObject(objectKey);
    if (!response.Body) return new Response("Não encontrado.", { status: 404 });
    const bytes = await response.Body.transformToByteArray();
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": response.ContentType ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Não encontrado.", { status: 404 });
  }
}
