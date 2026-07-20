import fs from 'fs';
import path from 'path';

const serverFilePath = path.join(process.cwd(), 'server.ts');
const backupFilePath = path.join(process.cwd(), 'server.ts.backup');

try {
  fs.copyFileSync(serverFilePath, backupFilePath);
  console.log(`Successfully created backup at: ${backupFilePath}`);
} catch (err) {
  console.error(`Error creating backup: ${err}`);
}
