import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { toJpeg, toSvg } from 'html-to-image';
import JSZip from 'jszip';
import type { CVConfig } from '../types';
import type { DuplexFlipMode } from '../components/shared/DuplexCalibrationWizard';

export async function exportCv(
  format: 'pdf' | 'docx' | 'jpg' | 'webp' | 'svg',
  config: CVConfig,
  duplex?: { pass: 'fronts' | 'backs', flipMode: DuplexFlipMode, resumeIndex: number }
) {
  const container = document.getElementById('cv-export-container');
  if (!container && format !== 'docx') {
    alert("Could not find the CV to export.");
    return;
  }

  let pages = container ? Array.from(container.querySelectorAll('.cv-page')) as HTMLElement[] : [];
  
  if (duplex) {
    // 1. Slice starting from resumeIndex (which represents physical sheets)
    // 1 sheet = 2 pages. So resumeIndex 5 means we skip the first 10 pages.
    const startIndex = duplex.resumeIndex * 2;
    pages = pages.slice(startIndex);
    
    // 2. Filter into Odds (Fronts) and Evens (Backs)
    if (duplex.pass === 'fronts') {
      pages = pages.filter((_, i) => i % 2 === 0);
    } else {
      pages = pages.filter((_, i) => i % 2 === 1);
      
      // Apply flipMode ordering for Evens
      if (duplex.flipMode.startsWith('REVERSE')) {
        pages = pages.reverse();
      }
    }
  }

  const scale = 3;

  switch (format) {
    case 'jpg':
    case 'webp': {
      if (pages.length === 0) return;
      if (pages.length === 1) {
        // Single page, direct download
        const dataUrl = await toJpeg(pages[0], { quality: 0.95, pixelRatio: scale });
        const link = document.createElement('a');
        const suffix = duplex ? `-${duplex.pass}` : '';
        link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}${suffix}.${format}`;
        link.href = dataUrl;
        link.click();
      } else {
        // Multi-page, zip it
        const zip = new JSZip();
        for (let i = 0; i < pages.length; i++) {
          const isRotated = duplex?.pass === 'backs' && duplex.flipMode.endsWith('INVERTED');
          if (isRotated) {
            pages[i].style.transform = 'rotate(180deg)';
          }
          
          const dataUrl = await toJpeg(pages[i], { quality: 0.95, pixelRatio: scale });
          const base64Data = dataUrl.split(',')[1];
          zip.file(`cv-page-${i + 1}.${format}`, base64Data, { base64: true });
          
          if (isRotated) {
            pages[i].style.transform = '';
          }
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(zipBlob);
        const suffix = duplex ? `-${duplex.pass}` : '';
        link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}${suffix}.zip`;
        link.click();
      }
      break;
    }
    case 'svg': {
      if (pages.length === 0) return;
      if (pages.length === 1) {
        const dataUrl = await toSvg(pages[0], { pixelRatio: scale });
        const link = document.createElement('a');
        const suffix = duplex ? `-${duplex.pass}` : '';
        link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}${suffix}.svg`;
        link.href = dataUrl;
        link.click();
      } else {
        const zip = new JSZip();
        for (let i = 0; i < pages.length; i++) {
          const isRotated = duplex?.pass === 'backs' && duplex.flipMode.endsWith('INVERTED');
          if (isRotated) {
            pages[i].style.transform = 'rotate(180deg)';
          }
          
          const dataUrl = await toSvg(pages[i], { pixelRatio: scale });
          const base64Data = dataUrl.split(',')[1];
          zip.file(`cv-page-${i + 1}.svg`, base64Data, { base64: true });
          
          if (isRotated) {
            pages[i].style.transform = '';
          }
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(zipBlob);
        const suffix = duplex ? `-${duplex.pass}` : '';
        link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}${suffix}.zip`;
        link.click();
      }
      break;
    }
    case 'pdf': {
      if (pages.length === 0) return;
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      
      for (const pageEl of pages) {
        const isRotated = duplex?.pass === 'backs' && duplex.flipMode.endsWith('INVERTED');
        if (isRotated) {
          pageEl.style.transform = 'rotate(180deg)';
        }
        
        const dataUrl = await toJpeg(pageEl, { quality: 1.0, pixelRatio: scale });
        
        if (isRotated) {
          pageEl.style.transform = '';
        }
        
        const imgBytes = await fetch(dataUrl).then(res => res.arrayBuffer());
        const image = await pdfDoc.embedJpg(imgBytes);
        
        const page = pdfDoc.addPage([595.28, 841.89]); 
        page.drawImage(image, {
          x: 0,
          y: 0,
          width: 595.28,
          height: 841.89,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const suffix = duplex ? `-${duplex.pass}` : '';
      link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}${suffix}.pdf`;
      link.click();
      break;
    }
    case 'docx': {
      const children: any[] = [];

      // Header
      children.push(new Paragraph({ text: config.contactInfo.fullName, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }));
      children.push(new Paragraph({ text: config.role, heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER }));
      
      const contactItems = [];
      if (config.contactInfo.email) contactItems.push(config.contactInfo.email);
      if (config.contactInfo.phoneNumber) contactItems.push(config.contactInfo.phoneNumber);
      if (config.contactInfo.linkedIn) contactItems.push(config.contactInfo.linkedIn);
      if (contactItems.length > 0) {
        children.push(new Paragraph({ text: contactItems.join(' | '), alignment: AlignmentType.CENTER, spacing: { after: 400 } }));
      }

      // Profile
      if (config.personalProfile) {
        children.push(new Paragraph({ text: "Professional Profile", heading: HeadingLevel.HEADING_3 }));
        children.push(new Paragraph({ text: config.personalProfile, spacing: { after: 400 } }));
      }

      // Experience
      if (config.experience.length > 0) {
        children.push(new Paragraph({ text: "Work Experience", heading: HeadingLevel.HEADING_3 }));
        config.experience.forEach(exp => {
          children.push(new Paragraph({
            children: [
              new TextRun({ text: exp.role, bold: true }),
              new TextRun({ text: `\t${exp.period}` })
            ]
          }));
          children.push(new Paragraph({ children: [new TextRun({ text: exp.organization, italics: true })] }));
          children.push(new Paragraph({ text: exp.duties, spacing: { after: 200 } }));
        });
        children.push(new Paragraph({ spacing: { after: 200 } }));
      }

      // Education
      if (config.education.length > 0) {
        children.push(new Paragraph({ text: "Education", heading: HeadingLevel.HEADING_3 }));
        config.education.forEach(edu => {
          children.push(new Paragraph({
            children: [
              new TextRun({ text: edu.qualification, bold: true }),
              new TextRun({ text: `\t${edu.period}` })
            ]
          }));
          children.push(new Paragraph({ children: [new TextRun({ text: edu.school, italics: true })], spacing: { after: 200 } }));
        });
        children.push(new Paragraph({ spacing: { after: 200 } }));
      }

      // Lists
      if (config.skills.length > 0) {
        children.push(new Paragraph({ text: "Skills", heading: HeadingLevel.HEADING_3 }));
        children.push(new Paragraph({ text: config.skills.join(', '), spacing: { after: 200 } }));
      }
      if (config.languages.length > 0) {
        children.push(new Paragraph({ text: "Languages", heading: HeadingLevel.HEADING_3 }));
        children.push(new Paragraph({ text: config.languages.join(', '), spacing: { after: 200 } }));
      }

      const doc = new Document({
        sections: [{ properties: {}, children }],
      });

      const blob = await Packer.toBlob(doc);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `cv-${config.contactInfo.fullName.replace(/\s+/g, '-').toLowerCase() || 'resume'}.docx`;
      link.click();
      break;
    }
  }
}
