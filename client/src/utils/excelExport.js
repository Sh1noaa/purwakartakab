// Generator file Excel (.xlsx / OOXML) murni tanpa dependensi eksternal.
// Menghasilkan workbook dengan judul besar rata tengah, subjudul, header tabel minimalis abu lembut
// (tanpa warna biru tua), garis batas rapi, zebra lembut, lebar kolom otomatis, freeze header, dan autofilter.

function escapeXml(val) {
  return String(val ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeCellValue(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Cegah Excel / CSV Formula Injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return str;
}

function colLetter(indexZeroBased) {
  let n = indexZeroBased + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function formatIndoDate(date = new Date()) {
  try {
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

// =========================================================
// Minimalist Stylesheet (xl/styles.xml)
// Tanpa warna biru tua — palet netral abu lembut & arang elegan
// Style indices (cellXfs):
//   0: default
//   1: Judul besar (16pt bold, #1F2328, center)
//   2: Subjudul (10pt regular, #59636E, center)
//   3: Header tabel left (#F2F4F7 fill, 10.5pt bold #1F2328, border halus + bawah tegas)
//   4: Header tabel center (sama, align center)
//   5: Sel data baris ganjil left (#FFFFFF, 10pt #24292F, border hairline #E5E7EB)
//   6: Sel data baris ganjil center
//   7: Sel data baris genap left (#FAFAFB, 10pt #24292F, border hairline #E5E7EB)
//   8: Sel data baris genap center
//   9: Status Aktif (odd, teks hijau tenang #1B6B42 bold, center)
//  10: Status Aktif (even)
//  11: Status Proses/Belum Aktif (odd, teks amber tenang #8A5A00 bold, center)
//  12: Status Proses/Belum Aktif (even)
//  13: Status Mati/Tidak Aktif (odd, teks merah tenang #9E3326 bold, center)
//  14: Status Mati/Tidak Aktif (even)
// =========================================================
function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF24292F"/><name val="Calibri"/></font>
    <font><b/><sz val="16"/><color rgb="FF1F2328"/><name val="Calibri"/></font>
    <font><sz val="10"/><color rgb="FF59636E"/><name val="Calibri"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF1F2328"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1B6B42"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF8A5A00"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF9E3326"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF2F4F7"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFAFAFB"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD8DEE4"/></left>
      <right style="thin"><color rgb="FFD8DEE4"/></right>
      <top style="thin"><color rgb="FFD0D7DE"/></top>
      <bottom style="medium"><color rgb="FF8C959F"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFE6EAEF"/></left>
      <right style="thin"><color rgb="FFE6EAEF"/></right>
      <top style="thin"><color rgb="FFE6EAEF"/></top>
      <bottom style="thin"><color rgb="FFE6EAEF"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="15">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="4" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="5" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="6" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="6" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;
}

function resolveDataStyle(col, rawVal, isEven) {
  if (col.isStatus) {
    const lower = String(rawVal || '').toLowerCase();
    if (lower === 'aktif') return isEven ? 10 : 9;
    if (lower.includes('belum') || lower.includes('proses')) return isEven ? 12 : 11;
    if (lower === 'mati' || lower.includes('tidak aktif')) return isEven ? 14 : 13;
  }
  if (col.align === 'center') return isEven ? 8 : 6;
  return isEven ? 7 : 5;
}

function buildWorksheetXml({ title, subtitle, columns, rows }) {
  const colCount = Math.max(1, columns.length);
  const lastCol = colLetter(colCount - 1);

  // Hitung lebar kolom otomatis yang lega dan rapi
  const widths = columns.map((col, cIdx) => {
    let maxLen = String(col.label || '').length + 3;
    for (let r = 0; r < rows.length; r++) {
      const val = col.value ? col.value(rows[r], r) : rows[r][col.key];
      const len = String(val ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    const minW = col.minWidth ?? (cIdx === 0 ? 6 : 14);
    const maxW = col.maxWidth ?? 48;
    return Math.min(maxW, Math.max(minW, maxLen + 4));
  });

  const colsXml = widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const xmlRows = [];

  // Row 1: Judul besar rata tengah
  xmlRows.push(
    `<row r="1" ht="34" customHeight="1">` +
      `<c r="A1" t="inlineStr" s="1"><is><t>${escapeXml(title)}</t></is></c>` +
    `</row>`
  );

  // Row 2: Subjudul rata tengah
  const subText = subtitle || `Dinas Komunikasi dan Informatika Kabupaten Purwakarta · Diunduh ${formatIndoDate()} · ${rows.length} data`;
  xmlRows.push(
    `<row r="2" ht="20" customHeight="1">` +
      `<c r="A2" t="inlineStr" s="2"><is><t>${escapeXml(subText)}</t></is></c>` +
    `</row>`
  );

  // Row 3: Jarak kosong pemisah judul & tabel
  xmlRows.push(`<row r="3" ht="10" customHeight="1"/>`);

  // Row 4: Header tabel minimalis
  const headerCells = columns
    .map((col, idx) => {
      const ref = `${colLetter(idx)}4`;
      const styleId = col.align === 'center' ? 4 : 3;
      return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t>${escapeXml(col.label)}</t></is></c>`;
    })
    .join('');
  xmlRows.push(`<row r="4" ht="26" customHeight="1">${headerCells}</row>`);

  // Row 5+: Baris data
  for (let r = 0; r < rows.length; r++) {
    const rowNum = r + 5;
    const isEven = r % 2 === 1;
    const cells = columns
      .map((col, idx) => {
        const ref = `${colLetter(idx)}${rowNum}`;
        const raw = col.value ? col.value(rows[r], r) : rows[r][col.key];
        const styleId = resolveDataStyle(col, raw, isEven);
        if (typeof raw === 'number' && Number.isFinite(raw)) {
          return `<c r="${ref}" s="${styleId}"><v>${raw}</v></c>`;
        }
        const safeText = sanitizeCellValue(raw);
        return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escapeXml(safeText)}</t></is></c>`;
      })
      .join('');
    xmlRows.push(`<row r="${rowNum}" ht="22" customHeight="1">${cells}</row>`);
  }

  const lastRow = Math.max(4, rows.length + 4);
  const mergeCellsXml =
    colCount > 1
      ? `<mergeCells count="2"><mergeCell ref="A1:${lastCol}1"/><mergeCell ref="A2:${lastCol}2"/></mergeCells>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${lastCol}${lastRow}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="21"/>
  <cols>${colsXml}</cols>
  <sheetData>${xmlRows.join('')}</sheetData>
  <autoFilter ref="A4:${lastCol}${lastRow}"/>
  ${mergeCellsXml}
  <pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

// =========================================================
// Lightweight Standard ZIP Builder (Store Method 0 + CRC32)
// =========================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = typeof file.content === 'string' ? encoder.encode(file.content) : file.content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + name)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true);
    lhv.setUint16(4, 20, true); // version needed
    lhv.setUint16(6, 0x0800, true); // UTF-8 flag
    lhv.setUint16(8, 0, true); // compression: store
    lhv.setUint16(10, 0, true);
    lhv.setUint16(12, 0x5621, true);
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, size, true);
    lhv.setUint32(22, size, true);
    lhv.setUint16(26, nameBytes.length, true);
    lhv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, dataBytes);

    // Central Directory Header (46 bytes + name)
    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0x0800, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, 0, true);
    cdv.setUint16(14, 0x5621, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, size, true);
    cdv.setUint32(24, size, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);

    centralParts.push(cd);
    offset += lh.length + size;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const eocdv = new DataView(eocd.buffer);
  eocdv.setUint32(0, 0x06054b50, true);
  eocdv.setUint16(4, 0, true);
  eocdv.setUint16(6, 0, true);
  eocdv.setUint16(8, files.length, true);
  eocdv.setUint16(10, files.length, true);
  eocdv.setUint32(12, centralSize, true);
  eocdv.setUint32(16, offset, true);
  eocdv.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of localParts) {
    result.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    result.set(part, pos);
    pos += part.length;
  }
  result.set(eocd, pos);
  return result;
}

export function createExcelBytes({ sheetName = 'Data', title, subtitle, columns, rows }) {
  const safeSheet = String(sheetName || 'Data')
    .replace(/[:\\/?*\[\]]/g, '')
    .slice(0, 31) || 'Data';

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(safeSheet)}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = buildStylesXml();
  const sheetXml = buildWorksheetXml({ title, subtitle, columns, rows });

  return buildZip([
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: rootRels },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml },
  ]);
}

export function exportToExcel({ filename, sheetName, title, subtitle, columns, rows }) {
  const bytes = createExcelBytes({ sheetName, title, subtitle, columns, rows });
  const finalName = filename.endsWith('.xlsx') ? filename : `${filename.replace(/\.csv$/i, '')}.xlsx`;
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
