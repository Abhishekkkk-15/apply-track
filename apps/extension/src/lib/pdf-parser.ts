import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs?url";

// Set worker source URL for Vite/MV3 extension bundle
try {
  if (pdfjsLib?.GlobalWorkerOptions) {
    const resolvedSrc =
      typeof chrome !== "undefined" && chrome.runtime?.getURL
        ? chrome.runtime.getURL(pdfjsWorker.replace(/^\//, ""))
        : pdfjsWorker;
    pdfjsLib.GlobalWorkerOptions.workerSrc = resolvedSrc;
  }
} catch {
  // Ignore in environments where GlobalWorkerOptions is unavailable
}

export async function parsePdfToText(fileBuffer: ArrayBuffer): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(fileBuffer),
    useSystemFonts: true,
    isEvalSupported: false,
  });

  const pdfDoc = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageStr = textContent.items
      .map((item: any) => item.str || "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (pageStr) {
      pageTexts.push(pageStr);
    }
  }

  return pageTexts.join("\n\n");
}
