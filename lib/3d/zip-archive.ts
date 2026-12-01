/**
 * CALVIN AATAMAKER — Zero-Dependency Memory-Safe ZIP Archive Generator
 * 
 * Standard PKWare ZIP Specification (APPNOTE.TXT) compliant.
 * Uses Compression Method 0 (STORE) for maximum memory efficiency, zero-CPU overhead,
 * and bit-exact preservation of PNG, JPEG, JSON, and text assets.
 * 
 * Works identically in browser and Node.js environments.
 */

// Precomputed CRC32 lookup table for fast checksum calculation
const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ data[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Converts a JS Date into MS-DOS 16-bit time and date formats.
 */
function toDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = ((hours & 0x1F) << 11) | ((minutes & 0x3F) << 5) | (seconds & 0x1F);
  const dosDate = (((year - 1980) & 0x7F) << 9) | ((month & 0x0F) << 5) | (day & 0x1F);

  return { dosTime, dosDate };
}

export interface ZipFileEntry {
  path: string;
  data: Uint8Array | string;
  date?: Date;
}

interface ProcessedEntry {
  pathBytes: Uint8Array;
  dataBytes: Uint8Array;
  crc: number;
  size: number;
  dosTime: number;
  dosDate: number;
  localHeaderOffset: number;
}

/**
 * Normalizes ZIP entry paths, sanitizing directory traversal (..), absolute paths,
 * drive letters, and null bytes.
 */
export function normalizeZipPath(path: string): string {
  return path
    .replace(/\0/g, "")
    .replace(/\\/g, "/")
    .replace(/^[a-zA-Z]:/, "")
    .replace(/^\/+/, "")
    .split("/")
    .filter((segment) => segment !== ".." && segment !== "." && segment.length > 0)
    .join("/");
}

export class SimpleZipBuilder {
  private entries: ZipFileEntry[] = [];

  /**
   * Adds a file entry to the archive.
   * Path should use forward slashes (e.g., 'dir/file.ext').
   */
  public addFile(path: string, data: Uint8Array | string | ArrayBuffer, date?: Date): this {
    // Normalize path separators to forward slash, strip leading slashes, and eliminate directory traversal (..)
    const normalizedPath = normalizeZipPath(path);

    let bytes: Uint8Array;
    if (typeof data === "string") {
      bytes = new TextEncoder().encode(data);
    } else if (data instanceof Uint8Array) {
      bytes = data;
    } else if (data instanceof ArrayBuffer) {
      bytes = new Uint8Array(data);
    } else {
      bytes = new Uint8Array(0);
    }

    this.entries.push({
      path: normalizedPath,
      data: bytes,
      date: date || new Date(),
    });

    return this;
  }

  /**
   * Compiles the archive into a single contiguous Uint8Array.
   */
  public build(): Uint8Array {
    const processed: ProcessedEntry[] = [];
    const encoder = new TextEncoder();

    let currentOffset = 0;
    let localHeadersSize = 0;

    // 1. Process entries and calculate local header sizes
    for (const entry of this.entries) {
      const pathBytes = encoder.encode(entry.path);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : encoder.encode(entry.data);
      const crc = computeCrc32(dataBytes);
      const { dosTime, dosDate } = toDosDateTime(entry.date || new Date());

      const localHeaderSize = 30 + pathBytes.length + dataBytes.length;
      processed.push({
        pathBytes,
        dataBytes,
        crc,
        size: dataBytes.length,
        dosTime,
        dosDate,
        localHeaderOffset: currentOffset,
      });

      currentOffset += localHeaderSize;
      localHeadersSize += localHeaderSize;
    }

    // 2. Calculate Central Directory size
    let centralDirSize = 0;
    for (const p of processed) {
      centralDirSize += 46 + p.pathBytes.length;
    }

    // 3. Total archive size = local headers + central directory + EOCD (22 bytes)
    const totalSize = localHeadersSize + centralDirSize + 22;
    const output = new Uint8Array(totalSize);
    const view = new DataView(output.buffer, output.byteOffset, output.byteLength);

    let offset = 0;

    // 4. Write Local File Headers and Data
    for (const p of processed) {
      // Local file header signature: 0x04034b50
      view.setUint32(offset, 0x04034b50, true);
      view.setUint16(offset + 4, 20, true); // Version needed to extract: 2.0
      view.setUint16(offset + 6, 0x0800, true); // Bit flag: UTF-8 filename encoding
      view.setUint16(offset + 8, 0, true); // Compression: STORE (0)
      view.setUint16(offset + 10, p.dosTime, true);
      view.setUint16(offset + 12, p.dosDate, true);
      view.setUint32(offset + 14, p.crc, true);
      view.setUint32(offset + 18, p.size, true); // Compressed size
      view.setUint32(offset + 22, p.size, true); // Uncompressed size
      view.setUint16(offset + 26, p.pathBytes.length, true); // Filename length
      view.setUint16(offset + 28, 0, true); // Extra field length

      offset += 30;
      output.set(p.pathBytes, offset);
      offset += p.pathBytes.length;

      output.set(p.dataBytes, offset);
      offset += p.dataBytes.length;
    }

    const centralDirStartOffset = offset;

    // 5. Write Central Directory Headers
    for (const p of processed) {
      // Central file header signature: 0x02014b50
      view.setUint32(offset, 0x02014b50, true);
      view.setUint16(offset + 4, 20, true); // Version made by: 2.0
      view.setUint16(offset + 6, 20, true); // Version needed: 2.0
      view.setUint16(offset + 8, 0x0800, true); // Bit flag: UTF-8
      view.setUint16(offset + 10, 0, true); // Compression: STORE
      view.setUint16(offset + 12, p.dosTime, true);
      view.setUint16(offset + 14, p.dosDate, true);
      view.setUint32(offset + 16, p.crc, true);
      view.setUint32(offset + 20, p.size, true);
      view.setUint32(offset + 24, p.size, true);
      view.setUint16(offset + 28, p.pathBytes.length, true);
      view.setUint16(offset + 30, 0, true); // Extra field length
      view.setUint16(offset + 32, 0, true); // File comment length
      view.setUint16(offset + 34, 0, true); // Disk number start
      view.setUint16(offset + 36, 0, true); // Internal attributes
      view.setUint32(offset + 38, 0, true); // External attributes
      view.setUint32(offset + 42, p.localHeaderOffset, true); // Relative offset of local header

      offset += 46;
      output.set(p.pathBytes, offset);
      offset += p.pathBytes.length;
    }

    const actualCentralDirSize = offset - centralDirStartOffset;

    // 6. Write End of Central Directory Record (EOCD)
    // Signature: 0x06054b50
    view.setUint32(offset, 0x06054b50, true);
    view.setUint16(offset + 4, 0, true); // Number of this disk
    view.setUint16(offset + 6, 0, true); // Disk where central directory starts
    view.setUint16(offset + 8, processed.length, true); // Number of records on this disk
    view.setUint16(offset + 10, processed.length, true); // Total central directory records
    view.setUint32(offset + 12, actualCentralDirSize, true); // Size of central directory
    view.setUint32(offset + 16, centralDirStartOffset, true); // Offset of central directory
    view.setUint16(offset + 20, 0, true); // ZIP file comment length

    return output;
  }

  /**
   * Builds and returns a standard Blob instance (browser-friendly).
   */
  public toBlob(): Blob {
    const bytes = this.build();
    return new Blob([bytes as unknown as BlobPart], { type: "application/zip" });
  }

  /**
   * Clears internal entries to free memory.
   */
  public clear(): void {
    this.entries = [];
  }
}
