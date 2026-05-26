const fs = require('fs');

const path = 'components/sections/CodeViewer.tsx';
const content = fs.readFileSync(path, 'utf8');

const startIdx = content.indexOf('const tabs = [');
if (startIdx === -1) throw new Error('Tabs array not found');

// Find the closing bracket of the tabs array
let endIdx = -1;
let openBrackets = 0;
let inString = false;
let stringChar = '';

for (let i = startIdx + 13; i < content.length; i++) {
  const char = content[i];
  
  // Very simplistic parsing for this specific file structure
  // Since we know the file ends with '];' after the tabs array.
  // Actually, we know the line is exactly "];" followed by the component definition.
}

// A simpler way: we know it ends right before `export default function CodeViewer()`
const endMarker = 'export default function CodeViewer()';
const endMarkerIdx = content.indexOf(endMarker);
if (endMarkerIdx === -1) throw new Error('End marker not found');

// We want to extract everything from `const tabs = [` up to `];` just before the export.
// Let's find the last `];` before the export.
const tabsContent = content.substring(startIdx, endMarkerIdx).trim();

const newLibFile = `export ${tabsContent}`;
fs.writeFileSync('lib/firmware.ts', newLibFile);

// Now rewrite CodeViewer.tsx
const newCodeViewer = content.substring(0, startIdx) + 
  'import { tabs } from "@/lib/firmware";\n\n' + 
  content.substring(endMarkerIdx);

fs.writeFileSync(path, newCodeViewer);
console.log('Refactoring complete!');
