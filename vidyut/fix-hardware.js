const fs = require('fs');
const file = 'components/sections/Hardware.tsx';
let code = fs.readFileSync(file, 'utf8');

// Undo the broken TableRow replacement:
// Currently there is a TableRow block inside <div className="space-y-2"> where map used to be.
const badBlock = `<TableRow>
                    <TableCell className="font-mono text-[#00e5ff]">FC-51 IR Sensor</TableCell>
                    <TableCell>OUT</TableCell>
                    <TableCell className="font-mono text-[#39ff14]">D2 (GPIO4)</TableCell>
                    <TableCell>Digital Signal (LOW=Eye Detected)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-mono text-[#00e5ff]">Alert LED (Red)</TableCell>
                    <TableCell>Anode (+)</TableCell>
                    <TableCell className="font-mono text-[#39ff14]">D6 (GPIO12)</TableCell>
                    <TableCell>Visual Alert</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-mono text-[#00e5ff]">Active Buzzer</TableCell>
                    <TableCell>(+)</TableCell>
                    <TableCell className="font-mono text-[#39ff14]">D7 (GPIO13)</TableCell>
                    <TableCell>Audio Alert</TableCell>
                  </TableRow>`;

const goodBlock = `{ws.items.map((item, j) => (
                    <div key={j} className="flex items-start gap-2 text-xs p-2 rounded"
                      style={{ background: \`\${item.color}08\`, border: \`1px solid \${item.color}20\` }}>
                      <div className="w-2 h-2 rounded-full mt-0.5 shrink-0"
                        style={{ background: item.color }} />
                      <div>
                        <span className="font-mono font-bold" style={{ color: item.color }}>{item.wire}: </span>
                        <span style={{ color: "var(--text-muted)" }}>{item.from}</span>
                        <span style={{ color: "var(--text-muted)" }}> → </span>
                        <span className="font-mono" style={{ color: "var(--text-primary)" }}>{item.to}</span>
                      </div>
                    </div>
                  ))}`;

code = code.replace(badBlock, goodBlock);

// Now do the ACTUAL replacement
code = code.replace("D1 (GPIO5)", "D2 (GPIO4)");
code = code.replace("HIGH=Eye Detected", "LOW=Eye Detected");
code = code.replace("D2 (GPIO4)", "D6 (GPIO12)");
code = code.replace("D5 (GPIO14)", "D7 (GPIO13)");

fs.writeFileSync(file, code);
console.log("Hardware fixed!");
