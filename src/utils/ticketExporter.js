import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from 'react-toastify';

const colorFunctionPattern = /okl(?:ch|ab)\([^)]*\)/gi;
const colorMixPattern = /color-mix\([^)]*\)/gi;

const parseChannel = (value, percentageScale = 1) => {
  const parsed = Number.parseFloat(value);
  return value.trim().endsWith('%') ? (parsed / 100) * percentageScale : parsed;
};

const oklchToRgb = (color) => {
  const match = color.match(/okl(?:ch|ab)\(([^)]+)\)/i);
  if (!match) return color;

  const [channels, alphaChannel] = match[1].split('/').map((part) => part.trim());
  const values = channels.split(/\s+/);
  const lightness = parseChannel(values[0]);
  const second = parseChannel(values[1], 0.4);
  const third = parseChannel(values[2], 360);
  const alpha = alphaChannel ? parseChannel(alphaChannel) : 1;

  let a;
  let b;
  if (color.toLowerCase().startsWith('oklab')) {
    a = second;
    b = third;
  } else {
    const angle = (third * Math.PI) / 180;
    a = second * Math.cos(angle);
    b = second * Math.sin(angle);
  }

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const linearRgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];

  const rgb = linearRgb.map((channel) => {
    const encoded = channel <= 0.0031308
      ? 12.92 * channel
      : 1.055 * (Math.max(channel, 0) ** (1 / 2.4)) - 0.055;
    return Math.round(Math.min(1, Math.max(0, encoded)) * 255);
  });

  return `rgba(${rgb.join(', ')}, ${Math.min(1, Math.max(0, alpha))})`;
};

const convertUnsupportedColors = (value) => value
  .replace(colorFunctionPattern, (color) => {
    const converted = oklchToRgb(color);
    return converted.includes('okl') || converted.includes('NaN')
      ? 'rgba(0, 0, 0, 1)'
      : converted;
  })
  .replace(colorMixPattern, 'rgba(0, 0, 0, 1)');

const prepareCanvasClone = (clonedDocument, ticketElementId) => {
  const ticket = clonedDocument.getElementById(ticketElementId);
  if (!ticket) return;

  [ticket, ...ticket.querySelectorAll('*')].forEach((node) => {
    const computedStyle = clonedDocument.defaultView.getComputedStyle(node);
    for (let index = 0; index < computedStyle.length; index += 1) {
      const property = computedStyle[index];
      const value = computedStyle.getPropertyValue(property);
      if (value && value.includes('okl')) {
        node.style.setProperty(property, convertUnsupportedColors(value), 'important');
      }
    }
  });

  // html2canvas also inspects generated ::before/::after styles, which can
  // contain Tailwind's OKLCH colors but cannot be assigned inline.
  const pseudoStyle = clonedDocument.createElement('style');
  const selector = `#${CSS.escape(ticketElementId)}`;
  pseudoStyle.textContent = `${selector}::before, ${selector}::after, ${selector} *::before, ${selector} *::after {
    content: none !important;
  }`;
  clonedDocument.head.appendChild(pseudoStyle);
};

const downloadTextTicketPDF = (element, bookingRef) => {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const lines = element.innerText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  pdf.setFillColor(11, 15, 25);
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('CineBook Digital Ticket', 20, 30);
  pdf.setDrawColor(220, 38, 38);
  pdf.line(20, 36, pageWidth - 20, 36);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  let yPosition = 50;
  const text = [`Booking Reference: ${bookingRef}`, ...lines];
  text.forEach((line) => {
    const wrappedLines = pdf.splitTextToSize(line, pageWidth - 40);
    pdf.text(wrappedLines, 20, yPosition);
    yPosition += wrappedLines.length * 7;
  });

  pdf.save(`CineBook_Ticket_${bookingRef}.pdf`);
};

export const downloadTicketPDF = async (ticketElementId, bookingRef = 'BK-TICKET') => {
  const element = document.getElementById(ticketElementId);
  if (!element) {
    toast.error('Ticket element not found for PDF export');
    return;
  }

  const toastId = toast.loading('Generating high-resolution PDF ticket...');

  try {
    const canvas = await html2canvas(element, {
      scale: 3, // High DPI rendering
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#0b0f19',
      logging: false,
      onclone: (clonedDocument) => prepareCanvasClone(clonedDocument, ticketElementId),
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    // Center ticket on A4 page
    const yPos = (pdf.internal.pageSize.getHeight() - pdfHeight) / 3;

    pdf.setFillColor(11, 15, 25);
    pdf.rect(0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight(), 'F');

    pdf.addImage(imgData, 'PNG', 15, yPos > 10 ? yPos : 10, pdfWidth - 30, pdfHeight);

    // Save actual PDF file directly to user's downloads folder
    pdf.save(`CineBook_Ticket_${bookingRef}.pdf`);

    toast.update(toastId, {
      render: 'PDF ticket downloaded successfully!',
      type: 'success',
      isLoading: false,
      autoClose: 3000,
    });
  } catch (err) {
    console.error('PDF export error:', err);
    try {
      downloadTextTicketPDF(element, bookingRef);
      toast.update(toastId, {
        render: 'PDF ticket downloaded in compatibility mode.',
        type: 'success',
        isLoading: false,
        autoClose: 3000,
      });
    } catch (fallbackError) {
      console.error('Fallback PDF export error:', fallbackError);
      toast.update(toastId, {
        render: 'Unable to download the PDF ticket.',
        type: 'error',
        isLoading: false,
        autoClose: 3000,
      });
    }
  }
};
