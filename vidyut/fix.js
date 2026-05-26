const fs = require('fs');

const firmwarePath = 'lib/firmware.ts';
const viewerPath = 'components/sections/CodeViewer.tsx';

const fw = fs.readFileSync(firmwarePath, 'utf8');
const copyIdx = fw.indexOf('/* ── Copy Button ──────────────────────────────────────────── */');

if (copyIdx !== -1) {
  const tabsOnly = fw.substring(0, copyIdx).trim();
  const componentsStr = fw.substring(copyIdx);
  
  fs.writeFileSync(firmwarePath, tabsOnly);

  const cv = fs.readFileSync(viewerPath, 'utf8');
  const exportIdx = cv.indexOf('export default function CodeViewer()');
  
  const newCv = cv.substring(0, exportIdx) + componentsStr + '\n\n' + cv.substring(exportIdx);
  fs.writeFileSync(viewerPath, newCv);
  console.log('Fixed successfully!');
} else {
  console.log('Already fixed or marker not found');
}
