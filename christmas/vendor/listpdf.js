// The list as a printable page (Letter size): parchment, candy-cane border, holly, the title in the
// Christmas font, the gifts in handwriting with photos (each photo and name links to the store), sizes at the bottom.
// Needs jspdf.umd.min.js and listfonts.js loaded first. Colours are the constants below.
window.listPdf = async function (title, sizes, items) {
  const INK = [40, 58, 107], RED = [179, 32, 47], GREEN = [29, 91, 58], PAPER = [248, 238, 214], FAINT = [150, 128, 100];
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  doc.addFileToVFS("moc.ttf", window.listFonts.moc); doc.addFont("moc.ttf", "moc", "normal");
  doc.addFileToVFS("caveat.ttf", window.listFonts.caveat); doc.addFont("caveat.ttf", "caveat", "normal");
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 62;

  const load = (src) => new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas"), s = 220, r = Math.min(s / im.width, s / im.height);
      c.width = s; c.height = s;
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, s, s);
      g.drawImage(im, (s - im.width * r) / 2, (s - im.height * r) / 2, im.width * r, im.height * r);
      ok(c.toDataURL("image/jpeg", 0.85));
    };
    im.onerror = () => ok(null);
    im.src = src;
  });

  const holly = (x, y, flip) => {
    const d = flip ? -1 : 1;
    doc.setFillColor(...GREEN);
    doc.ellipse(x + 16 * d, y, 16, 7, "F"); doc.ellipse(x, y + 16 * d, 7, 16, "F");
    doc.setFillColor(...RED);
    for (const [a, b] of [[2, 2], [9, 0], [1, 9]]) doc.circle(x + a * d, y + b * d, 4.5, "F");
  };

  const frame = () => {
    doc.setFillColor(...PAPER); doc.rect(0, 0, W, H, "F");
    // Candy-cane border: a white band with red dashes on it, then a thin green line inside.
    doc.setLineWidth(8); doc.setDrawColor(255, 255, 255); doc.rect(20, 20, W - 40, H - 40);
    doc.setLineDashPattern([12, 12], 0); doc.setDrawColor(...RED); doc.rect(20, 20, W - 40, H - 40);
    doc.setLineDashPattern([], 0); doc.setLineWidth(1.2); doc.setDrawColor(...GREEN); doc.rect(32, 32, W - 64, H - 64);
    holly(46, 46, false); holly(W - 46, H - 46, true);
  };

  frame();
  let y = 112;
  doc.setFont("moc", "normal"); doc.setFontSize(46); doc.setTextColor(...RED);
  doc.text(title, W / 2, y, { align: "center" }); y += 46;

  // Two columns of wishes; rows shrink so a normal list fits on one page.
  const footer = 90, colW = (W - 2 * M) / 2, rows = Math.ceil(items.length / 2);
  const rh = Math.max(58, Math.min(84, (H - footer - y) / Math.max(rows, 1)));
  const ph = rh - 14;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], col = i % 2;
    if (col === 0 && i > 0) y += rh;
    if (y + rh > H - (i < items.length - 2 ? 70 : footer)) { doc.addPage(); frame(); y = 70; }
    const x = M + col * colW, url = /^https:\/\//.test(it.url || "") ? it.url : null;
    // Photo as a little white snapshot with a soft shadow.
    doc.setFillColor(222, 208, 180); doc.rect(x + 3, y + 3, ph, ph, "F");
    doc.setFillColor(255, 255, 255); doc.rect(x, y, ph, ph, "F");
    const img = it.img ? await load(it.img) : null;
    if (img) doc.addImage(img, "JPEG", x + 3, y + 3, ph - 6, ph - 6);
    if (url) doc.link(x, y, ph, ph, { url });
    // Red tick box, then the wish in handwriting.
    const tx = x + ph + 12, tw = colW - ph - 22;
    doc.setDrawColor(...RED); doc.setLineWidth(1.2); doc.rect(tx, y + 6, 9, 9);
    doc.setFont("caveat", "normal"); doc.setFontSize(16); doc.setTextColor(...INK);
    const lines = doc.splitTextToSize(it.name, tw - 14).slice(0, 2);
    doc.text(lines, tx + 14, y + 15);
    if (url) doc.link(tx + 14, y + 2, tw - 14, lines.length * 16, { url });
    let ty = y + 13 + lines.length * 17;
    doc.setFontSize(12.5); doc.setTextColor(...FAINT);
    if (it.brand) { doc.text(String(it.brand).replace(/ · Amazon$/, ""), tx + 14, ty); ty += 13; }
    if (it.note) { doc.setTextColor(...INK); doc.text(doc.splitTextToSize("(" + it.note + ")", tw - 14)[0], tx + 14, ty); }
  }
  y += rh + 12;

  // Sizes at the bottom.
  if (sizes) {
    if (y > H - footer + 20) { doc.addPage(); frame(); y = 80; }
    y = Math.max(y, H - footer + 12);
    doc.setFont("caveat", "normal"); doc.setFontSize(15); doc.setTextColor(...INK);
    doc.text(doc.splitTextToSize("Sizes: " + sizes, W - 2 * M - 60), M, y);
  }
  return doc.output("blob");
};
