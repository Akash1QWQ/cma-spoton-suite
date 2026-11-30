const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const TMP = path.join(__dirname, '.tmp');
fs.mkdirSync(TMP, { recursive: true });
process.env.TMP = TMP;
process.env.TEMP = TMP;

(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1560, height: 940 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  p.on('requestfailed', (r) => errs.push('reqfail: ' + r.url() + ' ' + (r.failure() || {}).errorText));
  const opened = [];
  p.on('response', async (r) => { if (r.url().includes('/api/open')) opened.push(r.url() + ' -> ' + r.status()); });

  await p.goto('http://127.0.0.1:8899/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);

  const info = await p.evaluate(() => {
    const btn = document.getElementById('openInland');
    return {
      title: btn ? btn.title : '(no button)',
      opacity: btn ? btn.style.opacity : '',
      inlandText: (document.getElementById('fAfrica') || {}).textContent,
    };
  });
  console.log('按钮 title:', info.title);
  console.log('按钮 opacity:', info.opacity);
  console.log('非洲文件名:', info.inlandText);

  // 监听 alert
  let alertMsg = null;
  p.on('dialog', async (d) => { alertMsg = d.message(); await d.dismiss(); });
  await p.click('#openInland');
  await p.waitForTimeout(2000);
  console.log('点击后 alert:', alertMsg);
  console.log('open 请求:', JSON.stringify(opened));
  console.log('页面错误:', errs.length ? JSON.stringify(errs.slice(0, 5), null, 1) : '无');
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
