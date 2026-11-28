import { chromium } from 'playwright-core';
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const outDir = 'D:/WCXweb/qoder exam/resumecraft-prototype/public/images/';
const tmp = 'C:/Users/Aitch/.qoder-cn/tmp/D--WCXweb-qoder-exam/images/1ac75907-169e-456e-9abf-b0a5d6e155cf/';
const jobs = [
  [tmp + '8a0b9a3f-1400-410c-bbee-619112c4b9a7.png', 'pig-hero.jpg'],
  [tmp + '7d850f57-2da1-4d3f-842a-0ab652180d5a.png', 'pig-interviewer.jpg'],
  [tmp + '173c256f-bb46-488f-80ae-b99a9c4c095b.png', 'pig-writing.jpg'],
];

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const page = await browser.newPage();
for (const [src, out] of jobs) {
  const b64 = fs.readFileSync(src).toString('base64');
  const data = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9f0d2';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.88);
  }, b64);
  fs.writeFileSync(outDir + out, Buffer.from(data.split(',')[1], 'base64'));
  console.log(out, fs.statSync(outDir + out).size);
}
await browser.close();