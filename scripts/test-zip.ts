// Self-checks for the ZIP writer behind the admin's "download photos".
//   npm run test:zip

import assert from "node:assert/strict";
import { crc32, createZip } from "@/lib/zip";

const bytes = (s: string) => new TextEncoder().encode(s);
const u32 = (zip: Uint8Array, at: number) => new DataView(zip.buffer, zip.byteOffset).getUint32(at, true);

assert.equal(crc32(bytes("123456789")), 0xcbf43926, "standard CRC-32 check value");

const zip = createZip([{ name: "a.txt", data: bytes("hello") }, { name: "תמונה.jpg", data: bytes("xyz") }]);
assert.equal(u32(zip, 0), 0x04034b50, "starts with a local file header");
assert.equal(u32(zip, zip.length - 22), 0x06054b50, "ends with the end-of-central-directory record");
assert.equal(new DataView(zip.buffer).getUint16(zip.length - 22 + 10, true), 2, "two entries");
console.log("zip: ok");
