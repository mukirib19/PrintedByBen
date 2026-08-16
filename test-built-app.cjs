const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  const errors = [];
  const warnings = [];
  
  page.on('response', response => {
    if (response.status() === 404) {
      errors.push(`[ERROR 404] ${response.url()}`);
    }
  });

  page.on('console', msg => {
    if (msg.type() === 'error' && !msg.text().includes('404')) {
      errors.push(`[ERROR] ${msg.text()}`);
    } else if (msg.type() === 'warning') {
      warnings.push(`[WARNING] ${msg.text()}`);
    }
  });
  
  page.on('pageerror', err => {
    errors.push(`[PAGE ERROR] ${err.message}`);
  });

  const url = 'http://localhost:4173';
  const routes = [
    '/',
    '/tools/passport-photos',
    '/tools/national-id',
    '/tools/cbc-portfolio',
    '/tools/cv-generator',
    '/tools/photo-layout'
  ];
  
  console.log('Testing production build...');
  
  for (const route of routes) {
    console.log(`\nNavigating to ${route}...`);
    const initialErrs = errors.length;
    await page.goto(`${url}${route}`, { waitUntil: 'networkidle0' });
    
    // Give lazy loaded chunks time to execute and render
    await new Promise(r => setTimeout(r, 1000));
    
    if (errors.length > initialErrs) {
      console.log(`Errors found on ${route}:`);
    } else {
      console.log(`Route ${route} loaded cleanly!`);
    }
  }
  
  if (errors.length > 0) {
    console.log('\n--- ERRORS ---');
    errors.forEach(e => console.log(e));
  } else {
    console.log('\n--- NO ERRORS FOUND ---');
  }

  if (warnings.length > 0) {
    console.log('\n--- WARNINGS ---');
    warnings.forEach(w => console.log(w));
  }
  
  await browser.close();
})();
