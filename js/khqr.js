/* ==========================================================
   KHQR (Bakong EMVCo) Payload Builder & Offline QR Renderer
   Pure JavaScript — works offline with no external libraries
   ========================================================== */

(function (global) {
    "use strict";

    // ----------------------------------------------------------
    // 1. EMVCo / KHQR PAYLOAD BUILDER (Cambodia National Standard)
    // ----------------------------------------------------------

    // Format one TLV (Tag-Length-Value) field
    function tlv(tag, value) {
        var str = String(value);
        var len = str.length < 10 ? "0" + str.length : String(str.length);
        return tag + len + str;
    }

    // CRC-16/CCITT-FALSE checksum required by EMVCo / KHQR (Tag 63)
    function crc16CCITT(input) {
        var crc = 0xFFFF;
        for (var i = 0; i < input.length; i++) {
            crc ^= input.charCodeAt(i) << 8;
            for (var j = 0; j < 8; j++) {
                if (crc & 0x8000) {
                    crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    crc = (crc << 1) & 0xFFFF;
                }
            }
        }
        var hex = crc.toString(16).toUpperCase();
        while (hex.length < 4) hex = "0" + hex;
        return hex;
    }

    /**
     * Build a standard Bakong KHQR payload string.
     * @param {Object} opts
     * @param {string} opts.bakongId     - Bakong account ID (e.g. "hopecambo@aba")
     * @param {string} opts.merchantName - Recipient name (max 25 chars)
     * @param {string} opts.merchantCity - City (e.g. "Phnom Penh")
     * @param {number} opts.amount       - Payment amount
     * @param {string} opts.currency     - "USD" or "KHR"
     * @param {string} opts.billNumber   - Reference ID (e.g. "HC123456")
     */
    function buildKHQRString(opts) {
        var bakongId = opts.bakongId || "hopecambo@aba";
        var merchantName = (opts.merchantName || "HopeCambo").slice(0, 25);
        var merchantCity = (opts.merchantCity || "Phnom Penh").slice(0, 15);
        var currency = opts.currency === "KHR" ? "116" : "840"; // 840 = USD, 116 = KHR
        var amountNum = Number(opts.amount) || 0;
        var amountStr = currency === "116"
            ? String(Math.round(amountNum))
            : amountNum.toFixed(2);
        var billNumber = (opts.billNumber || "HC0001").slice(0, 25);

        // Tag 29: Bakong Individual Merchant Account Information
        var merchantInfo = tlv("00", bakongId);

        // Tag 62: Additional Data (Bill / Reference Number)
        var additionalData = tlv("01", billNumber) + tlv("07", "HopeCambo");

        var payloadWithoutCrc =
            tlv("00", "01") +          // Payload Format Indicator
            tlv("01", "12") +          // Point of Initiation (12 = Dynamic QR)
            tlv("29", merchantInfo) +  // Bakong Account Info
            tlv("52", "8398") +        // MCC: Charitable / Social Service
            tlv("53", currency) +      // Transaction Currency (840 USD / 116 KHR)
            tlv("54", amountStr) +     // Transaction Amount
            tlv("58", "KH") +          // Country Code (Cambodia)
            tlv("59", merchantName) +  // Merchant Name
            tlv("60", merchantCity) +  // Merchant City
            tlv("62", additionalData) +// Bill Reference
            "6304";                    // CRC tag & length placeholder

        return payloadWithoutCrc + crc16CCITT(payloadWithoutCrc);
    }

    // ----------------------------------------------------------
    // 2. PURE-JS QR CODE ENCODER (ISO/IEC 18004, Versions 1-10, EC Level M)
    // ----------------------------------------------------------

    // GF(256) log / antilog tables using primitive polynomial 0x11D
    var EXP = new Array(512);
    var LOG = new Array(256);
    (function initGF() {
        var x = 1;
        for (var i = 0; i < 255; i++) {
            EXP[i] = x;
            LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11D;
        }
        for (var j = 255; j < 512; j++) {
            EXP[j] = EXP[j - 255];
        }
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(ecCount) {
        var poly = [1];
        for (var i = 0; i < ecCount; i++) {
            var next = new Array(poly.length + 1).fill(0);
            for (var j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], EXP[i]);
            }
            poly = next;
        }
        return poly;
    }

    function rsEncode(data, ecCount) {
        var gen = rsGeneratorPoly(ecCount);
        var buf = data.slice();
        for (var i = 0; i < ecCount; i++) buf.push(0);

        for (var j = 0; j < data.length; j++) {
            var factor = buf[j];
            if (factor !== 0) {
                for (var k = 0; k < gen.length; k++) {
                    buf[j + k] ^= gfMul(gen[k], factor);
                }
            }
        }
        return buf.slice(data.length);
    }

    // Version specs for Error Correction Level M (Versions 1..10)
    // [totalDataCodewords, ecCodewordsPerBlock, [[blockCount, dataPerBlock], ...], remainderBits, alignmentCoords]
    var VERSION_M = [
        null,
        { totalData: 16,  ecPerBlock: 10, groups: [[1, 16]],          rem: 0, align: [] },
        { totalData: 28,  ecPerBlock: 16, groups: [[1, 28]],          rem: 7, align: [6, 18] },
        { totalData: 44,  ecPerBlock: 26, groups: [[1, 44]],          rem: 7, align: [6, 22] },
        { totalData: 64,  ecPerBlock: 18, groups: [[2, 32]],          rem: 7, align: [6, 26] },
        { totalData: 86,  ecPerBlock: 24, groups: [[2, 43]],          rem: 7, align: [6, 30] },
        { totalData: 108, ecPerBlock: 16, groups: [[4, 27]],          rem: 7, align: [6, 34] },
        { totalData: 124, ecPerBlock: 18, groups: [[4, 31]],          rem: 0, align: [6, 22, 38] },
        { totalData: 154, ecPerBlock: 22, groups: [[2, 38], [2, 39]], rem: 0, align: [6, 24, 42] },
        { totalData: 182, ecPerBlock: 22, groups: [[3, 36], [2, 37]], rem: 0, align: [6, 26, 46] },
        { totalData: 216, ecPerBlock: 26, groups: [[4, 43], [1, 44]], rem: 0, align: [6, 28, 50] }
    ];

    function stringToUtf8Bytes(str) {
        var bytes = [];
        for (var i = 0; i < str.length; i++) {
            var code = str.charCodeAt(i);
            if (code < 0x80) {
                bytes.push(code);
            } else if (code < 0x800) {
                bytes.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F));
            } else {
                bytes.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
            }
        }
        return bytes;
    }

    function pickVersion(byteLength) {
        for (var v = 1; v <= 10; v++) {
            var countBits = v <= 9 ? 8 : 16;
            var overheadBits = 4 + countBits; // Mode (4) + CharCount
            var maxBytes = Math.floor((VERSION_M[v].totalData * 8 - overheadBits) / 8);
            if (byteLength <= maxBytes) return v;
        }
        throw new Error("QR payload too long for Version 1-10");
    }

    function buildCodewords(bytes, version) {
        var spec = VERSION_M[version];
        var bits = [];

        function pushBits(val, len) {
            for (var i = len - 1; i >= 0; i--) {
                bits.push((val >> i) & 1);
            }
        }

        // Byte mode indicator: 0100
        pushBits(4, 4);
        // Character count
        pushBits(bytes.length, version <= 9 ? 8 : 16);
        // Data bytes
        for (var i = 0; i < bytes.length; i++) {
            pushBits(bytes[i], 8);
        }

        var capacityBits = spec.totalData * 8;
        // Terminator (up to 4 zero bits)
        var termLen = Math.min(4, capacityBits - bits.length);
        pushBits(0, termLen);

        // Pad to byte boundary
        while (bits.length % 8 !== 0) bits.push(0);

        // Pad codewords 0xEC, 0x11
        var padBytes = [0xEC, 0x11];
        var padIdx = 0;
        while (bits.length < capacityBits) {
            pushBits(padBytes[padIdx % 2], 8);
            padIdx++;
        }

        // Convert to byte array
        var dataCodewords = [];
        for (var b = 0; b < bits.length; b += 8) {
            var val = 0;
            for (var k = 0; k < 8; k++) val = (val << 1) | bits[b + k];
            dataCodewords.push(val);
        }

        // Split into blocks and generate RS error correction codewords
        var dataBlocks = [];
        var ecBlocks = [];
        var offset = 0;
        for (var g = 0; g < spec.groups.length; g++) {
            var numBlocks = spec.groups[g][0];
            var blockLen = spec.groups[g][1];
            for (var bl = 0; bl < numBlocks; bl++) {
                var block = dataCodewords.slice(offset, offset + blockLen);
                offset += blockLen;
                dataBlocks.push(block);
                ecBlocks.push(rsEncode(block, spec.ecPerBlock));
            }
        }

        // Interleave data codewords, then EC codewords
        var result = [];
        var maxDataLen = 0;
        for (var d = 0; d < dataBlocks.length; d++) {
            if (dataBlocks[d].length > maxDataLen) maxDataLen = dataBlocks[d].length;
        }
        for (var col = 0; col < maxDataLen; col++) {
            for (var row = 0; row < dataBlocks.length; row++) {
                if (col < dataBlocks[row].length) result.push(dataBlocks[row][col]);
            }
        }
        for (var ecCol = 0; ecCol < spec.ecPerBlock; ecCol++) {
            for (var ecRow = 0; ecRow < ecBlocks.length; ecRow++) {
                result.push(ecBlocks[ecRow][ecCol]);
            }
        }

        // Convert to final bitstream + remainder bits
        var outBits = [];
        for (var r = 0; r < result.length; r++) {
            for (var bit = 7; bit >= 0; bit--) {
                outBits.push((result[r] >> bit) & 1);
            }
        }
        for (var rem = 0; rem < spec.rem; rem++) outBits.push(0);
        return outBits;
    }

    function createMatrix(version) {
        var size = version * 4 + 17;
        var modules = [];
        var isFunction = [];
        for (var r = 0; r < size; r++) {
            modules.push(new Array(size).fill(0));
            isFunction.push(new Array(size).fill(false));
        }

        function setFunc(r, c, dark) {
            if (r >= 0 && r < size && c >= 0 && c < size) {
                modules[r][c] = dark ? 1 : 0;
                isFunction[r][c] = true;
            }
        }

        function drawFinder(top, left) {
            for (var dr = -1; dr <= 7; dr++) {
                for (var dc = -1; dc <= 7; dc++) {
                    var r = top + dr;
                    var c = left + dc;
                    if (r < 0 || r >= size || c < 0 || c >= size) continue;
                    var inSeparator = dr === -1 || dr === 7 || dc === -1 || dc === 7;
                    var inOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
                    var inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
                    setFunc(r, c, !inSeparator && (inOuter || inInner));
                }
            }
        }

        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Timing patterns
        for (var i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Dark module
        setFunc(size - 8, 8, true);

        // Alignment patterns
        var coords = VERSION_M[version].align;
        for (var a = 0; a < coords.length; a++) {
            for (var b = 0; b < coords.length; b++) {
                var cr = coords[a];
                var cc = coords[b];
                if (isFunction[cr][cc]) continue; // Skip finder overlaps
                for (var dr = -2; dr <= 2; dr++) {
                    for (var dc = -2; dc <= 2; dc++) {
                        var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                        setFunc(cr + dr, cc + dc, dark);
                    }
                }
            }
        }

        // Reserve format info areas
        for (var f = 0; f < 9; f++) {
            if (f !== 6) {
                setFunc(8, f, false);
                setFunc(f, 8, false);
            }
        }
        for (var f2 = 0; f2 < 8; f2++) {
            setFunc(8, size - 1 - f2, false);
            if (f2 < 7) setFunc(size - 1 - f2, 8, false);
        }

        // Version info (Versions 7..10)
        if (version >= 7) {
            var rem = version;
            for (var vBit = 0; vBit < 12; vBit++) {
                rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
            }
            var vBits = (version << 12) | rem;
            for (var vi = 0; vi < 18; vi++) {
                var darkBit = ((vBits >>> vi) & 1) === 1;
                var vr = Math.floor(vi / 3);
                var vc = size - 11 + (vi % 3);
                setFunc(vr, vc, darkBit);
                setFunc(vc, vr, darkBit);
            }
        }

        return { size: size, modules: modules, isFunction: isFunction };
    }

    function placeDataBits(mat, bits) {
        var size = mat.size;
        var bitIdx = 0;
        var up = true;
        for (var right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5; // Skip vertical timing column
            for (var step = 0; step < size; step++) {
                var r = up ? size - 1 - step : step;
                for (var offset = 0; offset < 2; offset++) {
                    var c = right - offset;
                    if (!mat.isFunction[r][c]) {
                        mat.modules[r][c] = bitIdx < bits.length ? bits[bitIdx++] : 0;
                    }
                }
            }
            up = !up;
        }
    }

    function applyMask(mat, maskPattern) {
        var size = mat.size;
        var copy = mat.modules.map(function (row) { return row.slice(); });
        for (var r = 0; r < size; r++) {
            for (var c = 0; c < size; c++) {
                if (mat.isFunction[r][c]) continue;
                var invert = false;
                switch (maskPattern) {
                    case 0: invert = (r + c) % 2 === 0; break;
                    case 1: invert = r % 2 === 0; break;
                    case 2: invert = c % 3 === 0; break;
                    case 3: invert = (r + c) % 3 === 0; break;
                    case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
                    case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
                    case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
                    case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
                }
                if (invert) copy[r][c] ^= 1;
            }
        }
        return copy;
    }

    function writeFormatInfo(modules, size, maskPattern) {
        // EC Level M = 00 (0)
        var data = (0 << 3) | maskPattern;
        var rem = data;
        for (var i = 0; i < 10; i++) {
            rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        }
        var bits = ((data << 10) | rem) ^ 0x5412;

        for (var j = 0; j < 6; j++) {
            var bit = (bits >>> j) & 1;
            modules[j][8] = bit;
            modules[8][size - 1 - j] = bit;
        }
        modules[7][8] = (bits >>> 6) & 1;
        modules[8][size - 7] = (bits >>> 6) & 1;
        modules[8][8] = (bits >>> 7) & 1;
        modules[8][size - 8] = (bits >>> 7) & 1;
        modules[8][7] = (bits >>> 8) & 1;
        modules[size - 7][8] = (bits >>> 8) & 1;
        for (var k = 9; k < 15; k++) {
            var b2 = (bits >>> k) & 1;
            modules[8][14 - k] = b2;
            modules[size - 15 + k][8] = b2;
        }
    }

    function penaltyScore(modules, size) {
        var penalty = 0;

        // Rule 1: 5+ consecutive same-color modules in row or col
        for (var r = 0; r < size; r++) {
            var rowRun = 1, colRun = 1;
            for (var c = 1; c < size; c++) {
                if (modules[r][c] === modules[r][c - 1]) rowRun++;
                else {
                    if (rowRun >= 5) penalty += rowRun - 2;
                    rowRun = 1;
                }
                if (modules[c][r] === modules[c - 1][r]) colRun++;
                else {
                    if (colRun >= 5) penalty += colRun - 2;
                    colRun = 1;
                }
            }
            if (rowRun >= 5) penalty += rowRun - 2;
            if (colRun >= 5) penalty += colRun - 2;
        }

        // Rule 2: 2x2 blocks of same color
        for (var r2 = 0; r2 < size - 1; r2++) {
            for (var c2 = 0; c2 < size - 1; c2++) {
                var v = modules[r2][c2];
                if (v === modules[r2][c2 + 1] && v === modules[r2 + 1][c2] && v === modules[r2 + 1][c2 + 1]) {
                    penalty += 3;
                }
            }
        }

        // Rule 4: proportion of dark modules
        var dark = 0;
        for (var r4 = 0; r4 < size; r4++) {
            for (var c4 = 0; c4 < size; c4++) dark += modules[r4][c4];
        }
        var total = size * size;
        var k = Math.floor(Math.abs(dark * 20 - total * 10) / total);
        penalty += k * 10;

        return penalty;
    }

    function encodeQRMatrix(text) {
        var bytes = stringToUtf8Bytes(text);
        var version = pickVersion(bytes.length);
        var codewords = buildCodewords(bytes, version);
        var mat = createMatrix(version);
        placeDataBits(mat, codewords);

        var bestModules = null;
        var bestScore = Infinity;
        for (var mask = 0; mask < 8; mask++) {
            var candidate = applyMask(mat, mask);
            writeFormatInfo(candidate, mat.size, mask);
            var score = penaltyScore(candidate, mat.size);
            if (score < bestScore) {
                bestScore = score;
                bestModules = candidate;
            }
        }
        return bestModules;
    }

    /**
     * Render a QR code directly onto an HTMLCanvasElement.
     * @param {HTMLCanvasElement} canvas
     * @param {string} text
     * @param {number} pixelSize
     */
    function renderQRToCanvas(canvas, text, pixelSize) {
        var matrix = encodeQRMatrix(text);
        var count = matrix.length;
        var quiet = 4;
        var totalModules = count + quiet * 2;
        var size = pixelSize || 220;
        var scale = Math.max(2, Math.floor(size / totalModules));
        var actualSize = totalModules * scale;

        canvas.width = actualSize;
        canvas.height = actualSize;

        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, actualSize, actualSize);

        ctx.fillStyle = "#111111";
        for (var r = 0; r < count; r++) {
            for (var c = 0; c < count; c++) {
                if (matrix[r][c]) {
                    ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                }
            }
        }
    }

    global.KHQR = {
        buildKHQRString: buildKHQRString,
        renderQRToCanvas: renderQRToCanvas
    };
})(window);
