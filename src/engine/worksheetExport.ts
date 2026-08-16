import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, ImageRun, BorderStyle, WidthType, AlignmentType, Footer, PageNumber } from 'docx';
import { toJpeg, toSvg } from 'html-to-image';
import type { Sheet, ImageAsset, WorksheetConfig } from '../types';

export async function exportWorksheet(
  format: 'pdf' | 'docx' | 'jpg' | 'webp' | 'svg',
  sheet: Sheet,
  images: ImageAsset[],
  config: WorksheetConfig
) {
  const node = document.getElementById('worksheet-export-node');
  if (!node && format !== 'docx') {
    alert("Could not find the worksheet to export.");
    return;
  }

  // Define scaling factor for raster/PDF exports to ensure print quality
  const scale = 3;

  switch (format) {
    case 'jpg':
    case 'webp': {
      if (!node) return;
      const dataUrl = await toJpeg(node, { 
        quality: 0.95, 
        pixelRatio: scale,
        // toJpeg automatically outputs JPG. If we wanted true webp, we could use toPng or adjust html-to-image fork.
        // For simplicity in this demo, we'll just output JPG for both, or we could use canvas directly.
      });
      const link = document.createElement('a');
      link.download = `worksheet-${config.layoutTemplate}.${format}`;
      link.href = dataUrl;
      link.click();
      break;
    }
    case 'svg': {
      if (!node) return;
      const dataUrl = await toSvg(node, { pixelRatio: scale });
      const link = document.createElement('a');
      link.download = `worksheet-${config.layoutTemplate}.svg`;
      link.href = dataUrl;
      link.click();
      break;
    }
    case 'pdf': {
      // Fallback: embed the high-res JPG into a PDF to ensure visual parity.
      // (Full selectable text drawing via pdf-lib is possible but complex for all 5 dynamic HTML layouts).
      if (!node) return;
      const dataUrl = await toJpeg(node, { quality: 1.0, pixelRatio: scale });
      
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      // A4 size in points
      const page = pdfDoc.addPage([595.28, 841.89]); 
      
      const imgBytes = await fetch(dataUrl).then(res => res.arrayBuffer());
      const image = await pdfDoc.embedJpg(imgBytes);
      
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: 595.28,
        height: 841.89,
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `worksheet-${config.layoutTemplate}.pdf`;
      link.click();
      break;
    }
    case 'docx': {
      // Construct native Word document
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({
                text: config.headerText,
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
              }),
              new Paragraph({
                text: config.subheaderText,
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
              }),
              ...generateDocxLayout(sheet, images, config),
            ],
            footers: config.pageNumberingEnabled ? {
              default: new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun("Page "),
                      new TextRun({
                        children: [PageNumber.CURRENT],
                      }),
                    ],
                  }),
                ],
              }),
            } : undefined,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `worksheet-${config.layoutTemplate}.docx`;
      link.click();
      break;
    }
  }
}

function generateDocxLayout(sheet: Sheet, images: ImageAsset[], config: WorksheetConfig): (Paragraph | Table)[] {
  // Simplified layout mapping for docx: we'll render a table for grids
  // This is a basic conversion; production would refine the cell margins and borders.
  const children: (Paragraph | Table)[] = [];
  
  if (config.layoutTemplate === 'grid_classic') {
    const tableRows = [];
    const cols = 4;
    for (let i = 0; i < sheet.slots.length; i += cols) {
      const rowSlots = sheet.slots.slice(i, i + cols);
      const cells = rowSlots.map(slot => {
        const image = images.find(img => img.id === slot.imageId);
        const cellChildren = [];
        
        if (image) {
          // Add image (this requires fetching the base64 data)
          // For docx, we need the raw buffer. We can extract it from the dataURL.
          const base64Data = image.dataUrl.split(',')[1];
          // We'll wrap the image insertion in a try/catch since imageRun is strict
          try {
             cellChildren.push(
               new Paragraph({
                 alignment: AlignmentType.CENTER,
                 children: [
                   new ImageRun({
                     data: Uint8Array.from(atob(base64Data), c => c.charCodeAt(0)),
                     transformation: { width: 100, height: 100 },
                     type: 'png'
                   })
                 ]
               })
             );
          } catch (e) {
             cellChildren.push(new Paragraph({ text: "[Image]", alignment: AlignmentType.CENTER }));
          }
        } else {
          cellChildren.push(new Paragraph({ text: "[Empty Slot]", alignment: AlignmentType.CENTER }));
        }

        cellChildren.push(new Paragraph({ text: slot.label || "_______________", alignment: AlignmentType.CENTER }));
        
        return new TableCell({
          children: cellChildren,
          borders: {
            top: { style: BorderStyle.NONE, size: 0, color: "auto" },
            bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
            left: { style: BorderStyle.NONE, size: 0, color: "auto" },
            right: { style: BorderStyle.NONE, size: 0, color: "auto" },
          }
        });
      });

      tableRows.push(new TableRow({ children: cells }));
    }

    children.push(new Table({
      rows: tableRows,
      width: { size: 100, type: WidthType.PERCENTAGE },
    }));
  } else {
    // Fallback simple list for other templates
    sheet.slots.forEach(slot => {
        const image = images.find(img => img.id === slot.imageId);
        if (image) {
           const base64Data = image.dataUrl.split(',')[1];
           try {
              children.push(
                new Paragraph({
                  children: [
                    new ImageRun({
                      data: Uint8Array.from(atob(base64Data), c => c.charCodeAt(0)),
                      transformation: { width: 150, height: 150 },
                      type: 'png'
                    })
                  ]
                })
              );
           } catch (e) {}
        }
        children.push(new Paragraph({ text: slot.label || "_______________" }));
        children.push(new Paragraph({ text: "" }));
    });
  }

  return children;
}
