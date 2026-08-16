const assert = require('assert');

// MOCK DOM Elements for 12 pages
const pages = Array.from({ length: 12 }, (_, i) => ({
  id: `cv-page-${i + 1}`,
  style: { transform: '' },
  pageNumber: i + 1
}));

function simulateExport(duplex) {
  let slicedPages = [...pages];
  
  if (duplex) {
    const startIndex = duplex.resumeIndex * 2;
    slicedPages = slicedPages.slice(startIndex);
    
    if (duplex.pass === 'fronts') {
      slicedPages = slicedPages.filter((_, i) => i % 2 === 0);
    } else {
      slicedPages = slicedPages.filter((_, i) => i % 2 === 1);
      
      if (duplex.flipMode.startsWith('REVERSE')) {
        slicedPages = slicedPages.reverse();
      }
    }
  }

  // Simulate rotation logic from cvExport.ts
  for (let i = 0; i < slicedPages.length; i++) {
    const isRotated = duplex?.pass === 'backs' && duplex.flipMode.endsWith('INVERTED');
    if (isRotated) {
      slicedPages[i].style.transform = 'rotate(180deg)';
    }
  }

  return slicedPages;
}

console.log("=== 1. Testing 4 Calibration Combinations (Backs Pass on 4-page job) ===");
// Restrict to 4 pages for this test
pages.splice(4); 

const modes = ['STANDARD_UPRIGHT', 'STANDARD_INVERTED', 'REVERSE_UPRIGHT', 'REVERSE_INVERTED'];
modes.forEach(mode => {
  const result = simulateExport({ pass: 'backs', flipMode: mode, resumeIndex: 0 });
  console.log(`\nMode: ${mode}`);
  console.log(`Page Order (Original Page Numbers):`, result.map(p => p.pageNumber));
  console.log(`Transforms applied:`, result.map(p => p.style.transform || 'none'));
  
  // reset transforms
  result.forEach(p => p.style.transform = '');
});

console.log("\n=== 2. Testing Jam Recovery ===");
// Restore to 10 pages
pages.length = 0;
for(let i=1; i<=10; i++) {
  pages.push({ id: `cv-page-${i}`, style: { transform: '' }, pageNumber: i });
}

// "Resume from sheet 6" -> 1-based index 6 -> resumeIndex 5 (0-based)
// But wait! A 10-page document means 5 sheets! 
// If they resume from sheet 6, there are no sheets left.
// Let's test a 20-page document (10 sheets), resume from sheet 6.
pages.length = 0;
for(let i=1; i<=20; i++) {
  pages.push({ id: `cv-page-${i}`, style: { transform: '' }, pageNumber: i });
}

const resumeFronts = simulateExport({ pass: 'fronts', flipMode: 'STANDARD_UPRIGHT', resumeIndex: 5 });
const resumeBacks = simulateExport({ pass: 'backs', flipMode: 'STANDARD_UPRIGHT', resumeIndex: 5 });

console.log(`\nJob: 10 Sheets (20 pages). Resuming from Sheet 6 (resumeIndex 5)`);
console.log(`Fronts pass page numbers:`, resumeFronts.map(p => p.pageNumber));
console.log(`Backs pass page numbers:`, resumeBacks.map(p => p.pageNumber));
