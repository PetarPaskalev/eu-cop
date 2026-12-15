export interface Cursor {
  ts: string;
  id: string;
}

export function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify([c.ts, c.id])).toString("base64url");
}

export function decodeCursor(raw: string): Cursor {
  try {
    const [ts, id] = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as [string, string];
    if (typeof ts !== "string" || typeof id !== "string") throw new Error("shape");
    return { ts, id };
  } catch {
    throw Object.assign(new Error("invalid cursor"), { statusCode: 400 });
  }
}

export const etagOf = (updatedAt: string): string => `W/"${Date.parse(updatedAt).toString(36)}"`;
