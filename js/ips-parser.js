// =====================================================================
// IPS Parsing - IPS补丁解析
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    function parseIps(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        if (bytes.length < 8) throw new Error('IPS文件过短');

        const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
        if (header !== 'PATCH') throw new Error('无效IPS文件头');

        const records = [];
        let pos = 5;

        while (pos + 3 <= bytes.length) {
            if (pos + 3 <= bytes.length && bytes[pos] === 0x45 && bytes[pos + 1] === 0x4F && bytes[pos + 2] === 0x46) {
                pos += 3;
                break;
            }

            if (pos + 5 > bytes.length) throw new Error('IPS记录不完整');

            const offset = (bytes[pos] << 16) | (bytes[pos + 1] << 8) | bytes[pos + 2];
            pos += 3;

            const size = (bytes[pos] << 8) | bytes[pos + 1];
            pos += 2;

            if (size > 0) {
                if (pos + size > bytes.length) throw new Error('IPS普通记录超出文件范围');
                const data = bytes.slice(pos, pos + size);
                pos += size;
                records.push({ offset, bytes: data });
                continue;
            }

            if (pos + 3 > bytes.length) throw new Error('IPS RLE记录不完整');
            const rleSize = (bytes[pos] << 8) | bytes[pos + 1];
            pos += 2;
            const value = bytes[pos];
            pos += 1;

            const data = new Uint8Array(rleSize);
            data.fill(value);
            records.push({ offset, bytes: data });
        }

        if (records.length === 0) throw new Error('IPS文件中没有可用记录');
        return records;
    }

    NS.ipsParser = {
        parseIps,
    };

})();
