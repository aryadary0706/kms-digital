import { cssColor } from "./cssColor";

const DEFAULT_OPT = {
  margin: [12, 12, 12, 12],
  image: { type: "jpeg", quality: 0.95 },
  html2canvas: { scale: 2, useCORS: true },
  jsPDF: { unit: "mm", format: "a4", orientation: "landscape" },
};

export async function printElementToPdf(
  element: HTMLElement | null,
  filename: string,
): Promise<void> {
  if (!element) {
    throw new Error("Elemen untuk dicetak tidak tersedia");
  }
  const mod = await import("html2pdf.js");
  const html2pdf = (mod as any).default ?? mod;

  const opt = {
    ...DEFAULT_OPT,
    html2canvas: {
      ...DEFAULT_OPT.html2canvas,
      backgroundColor: cssColor("--color-white", "#ffffff"),
      onclone: (doc: Document) => {
        const style = doc.createElement("style");
        style.textContent = "img { display: inline-block !important; }";
        doc.head.appendChild(style);
      },
    },
    filename,
  };
  await html2pdf().set(opt).from(element).save();
}
