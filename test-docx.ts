import { Document, Packer, Paragraph, HeadingLevel, AlignmentType } from 'docx';
import * as fs from 'fs';
import * as path from 'path';
import * as unzipper from 'unzipper';

// Mock types
const sheet = {
  id: 'sheet-1',
  widthMm: 210,
  heightMm: 297,
  slots: [
    { id: 'slot-1', xMm: 0, yMm: 0, widthMm: 0, heightMm: 0, imageId: null, crop: { offsetXmm:0, offsetYmm:0, zoom:1, rotationDeg:0 }, locked: false, label: 'Spider' },
    { id: 'slot-2', xMm: 0, yMm: 0, widthMm: 0, heightMm: 0, imageId: null, crop: { offsetXmm:0, offsetYmm:0, zoom:1, rotationDeg:0 }, locked: false, label: 'Beetle' }
  ]
};
const config = {
  headerText: 'Types of Invertebrates',
  subheaderText: 'Look carefully at the pictures below.',
  pageNumberingEnabled: true,
  layoutTemplate: 'grid_classic' as const
};
const images = [];

// Copy the docx generation logic
import { Table, TableRow, TableCell, BorderStyle, WidthType } from 'docx';

function generateDocxLayout() {
  const children = [];
  const tableRows = [];
  const cols = 2; // simplified for test
  for (let i = 0; i < sheet.slots.length; i += cols) {
    const rowSlots = sheet.slots.slice(i, i + cols);
    const cells = rowSlots.map(slot => {
      const cellChildren = [];
      cellChildren.push(new Paragraph({ text: "[Empty Slot]", alignment: AlignmentType.CENTER }));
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
  children.push(new Table({ rows: tableRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
  return children;
}

async function testExport() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({ text: config.headerText, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
          new Paragraph({ text: config.subheaderText, alignment: AlignmentType.CENTER }),
          ...generateDocxLayout(),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('test-export.docx', buffer);
  console.log("DOCX generated at test-export.docx");

  // Unzip and read document.xml
  fs.createReadStream('test-export.docx')
    .pipe(unzipper.Parse())
    .on('entry', async (entry) => {
      const fileName = entry.path;
      if (fileName === 'word/document.xml') {
        const content = await entry.buffer();
        console.log("\n--- document.xml content snippet ---");
        // extract just the text nodes (<w:t> tags)
        const xmlStr = content.toString();
        const matches = xmlStr.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
        if (matches) {
            console.log(matches.map(m => m.replace(/<w:t[^>]*>/, '').replace(/<\/w:t>/, '')).join('\n'));
        }
      } else {
        entry.autodrain();
      }
    });
}

testExport().catch(console.error);
