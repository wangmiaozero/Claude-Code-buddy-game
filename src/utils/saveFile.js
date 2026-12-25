import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

/** 先写入同目录的独立临时文件，再原子替换目标存档。 */
export function writeSaveFile(savePath, content) {
  fs.mkdirSync(path.dirname(savePath), { recursive: true });
  const tmpPath = `${savePath}.${randomUUID()}.tmp`;
  try {
    const fd = fs.openSync(tmpPath, 'wx');
    try {
      fs.writeFileSync(fd, content, 'utf-8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmpPath, savePath);
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
}
