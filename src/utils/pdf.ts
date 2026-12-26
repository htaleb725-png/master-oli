import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      });
    })
  );
}

/**
 * Generates and downloads a crisp A4 Arabic RTL PDF from the provided receipt DOM node.
 */
export async function downloadReceiptPdf(
  element: HTMLElement,
  referenceNumber: string
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  await waitForImages(element);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#FFFFFF',
    logging: false,
    width: element.offsetWidth,
    height: element.offsetHeight,
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.96);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgRatio = canvas.height / canvas.width;

  let renderWidth = pageWidth;
  let renderHeight = renderWidth * imgRatio;

  if (renderHeight > pageHeight) {
    renderHeight = pageHeight;
    renderWidth = renderHeight / imgRatio;
  }

  const offsetX = (pageWidth - renderWidth) / 2;
  pdf.addImage(imgData, 'JPEG', offsetX, 0, renderWidth, renderHeight, undefined, 'FAST');

  const safeRef = referenceNumber.replace(/[^\w-]/g, '');
  pdf.save(`master-card-${safeRef}.pdf`);
}
