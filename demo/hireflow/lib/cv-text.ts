/** Plain-text extraction from uploaded CVs (PDF via pdf-parse, DOCX via mammoth). */
export async function extractText(file: File): Promise<string> {
  const buf = Buffer.from(await file.arrayBuffer());
  if (file.name.toLowerCase().endsWith(".pdf")) {
    const { default: pdf } = await import("pdf-parse");
    return (await pdf(buf)).text;
  }
  const mammoth = await import("mammoth");
  return (await mammoth.extractRawText({ buffer: buf })).value;
}
