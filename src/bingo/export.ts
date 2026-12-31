import type { CardState } from './engine'

// Draw at print resolution, independent of device width, theme and list view.
function drawCard({ items: cardItems, mode: currentMode, seed: currentSeed, checkedCells }: CardState, title: string, custom?: string[]) {
  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 2400;
  const ctx = canvas.getContext('2d')!;
  const ink = '#163f3b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  ctx.font = '600 82px PlexCondensed, sans-serif';
  ctx.fillText(title, 1000, 120, 1830);
  ctx.font = '48px monospace';
  ctx.fillText('Conference Bingo · ' + currentSeed, 1000, 218, 1830);
  ctx.fillStyle = '#deece2';
  ctx.fillRect(75, 310, 1850, 130);
  ctx.fillStyle = ink;
  ctx.font = '700 90px Caveat, sans-serif';
  for (let col = 0; col < 5; col++) ctx.fillText('BINGO'[col], 260 + 370 * col, 380);
  cardItems.forEach((item, i) => {
    const x = 75 + i % 5 * 370;
    const y = 440 + Math.floor(i / 5) * 360;
    const marked = checkedCells.has(i);
    ctx.fillStyle = marked ? '#ebf76c' : '#fffef6';
    ctx.fillRect(x, y, 370, 360);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ink;
    ctx.strokeRect(x, y, 370, 360);
    ctx.fillStyle = i === 12 ? '#2653a0' : ink;
    if (marked) {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + 310, y + 25);
      ctx.lineTo(x + 325, y + 40);
      ctx.lineTo(x + 350, y + 12);
      ctx.stroke();
    }
    let size = currentMode === 'number' ? 96 : 42;
    let lines: string[];
    do {
      ctx.font = '600 ' + size + 'px PlexCondensed, sans-serif';
      lines = [''];
      for (const word of String(item).split(/\s+/)) {
        const last = lines.length - 1;
        const next = (lines[last] + ' ' + word).trim();
        if (ctx.measureText(next).width <= 334) {
          lines[last] = next;
          continue;
        }
        if (lines[last]) lines.push('');
        // Only break a token when it cannot fit a fresh line.
        for (const character of word) {
          const n = lines.length - 1;
          if (ctx.measureText(lines[n] + character).width > 334) lines.push(character);
          else lines[n] += character;
        }
        if (lines.length * size * 1.2 > 290) break;
      }
      if (lines.length * size * 1.2 <= 290 && lines.every(l => ctx.measureText(l).width <= 334)) break;
      size -= 2;
    } while (size >= 20);
    if (size < 20) {
      const line = custom?.indexOf(String(item)) ?? -1;
      const source = line >= 0 ? `on line ${line + 1} of the applied list` : 'in Custom phrases';
      throw new RangeError(`Shorten “${String(item).slice(0, 30)}…” ${source} before downloading.`)
    }
    lines.forEach((line, n) => ctx.fillText(line, x + 185,
      y + 180 + (n - (lines.length - 1) / 2) * size * 1.2, 334));
  });
  ctx.font = '36px sans-serif';
  ctx.fillText('conferencebingo.genomicx.org', 1000, 2320);
  return canvas;
}

export async function download(format: 'png' | 'pdf', card: CardState, title: string, custom?: string[]) {
  const prefix = card.mode === 'number' ? 'number' : card.preset === 'generic' ? 'conference' : card.preset
  const name = 'bingo-' + prefix + '-' + card.seed + '.' + format
  await document.fonts.ready
  const canvas = drawCard(card, title, custom)
  if (format === 'png') {
    const link = document.createElement('a')
    link.download = name
    link.href = canvas.toDataURL()
    link.click()
  } else {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF()
    pdf.addImage(canvas.toDataURL('image/jpeg', .97), 'JPEG', 5, 20, 200, 240)
    pdf.save(name)
  }
}
