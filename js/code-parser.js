// =====================================================================
// Code Parsing - 代码解析
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Code Parsing =======================
    function parseCodeText(text) {
        const results = [];
        if (!text) return results;
        const lines = text.split('\n');
        for (const line of lines) {
            const trimmed = line.replace(/\/\/.*$/, '').replace(/;.*$/, '').trim();
            if (!trimmed) continue;
            const addrMatch = trimmed.match(/^([0-9a-fA-F]{1,8})[\s:]+(.+)$/);
            if (!addrMatch) continue;
            const offset = parseInt(addrMatch[1], 16);
            const bytePart = addrMatch[2].trim();
            const byteStrs = bytePart.split(/[\s,]+/);
            const bytes = [];
            for (const bs of byteStrs) {
                const v = parseInt(bs, 16);
                if (!isNaN(v) && v >= 0 && v <= 255) bytes.push(v);
            }
            if (bytes.length > 0) results.push({ offset, bytes });
        }
        return results;
    }

    function parseCodeBytes(text) {
        const bytes = [];
        if (!text) return bytes;
        const lines = text.split('\n');
        for (const line of lines) {
            const cleaned = line.replace(/\/\/.*$/, '').replace(/;.*$/, '').trim();
            if (!cleaned) continue;
            const tokens = cleaned.split(/[\s,]+/);
            for (const tok of tokens) {
                if (!tok) continue;
                const v = parseInt(tok, 16);
                if (!isNaN(v) && v >= 0 && v <= 255) bytes.push(v);
            }
        }
        return bytes;
    }

    function parseAddress(str) {
        str = str.trim();
        if (!str) return NaN;
        return parseInt(str, 16);
    }

    function normalizePatchGroups(patchGroups) {
        if (!Array.isArray(patchGroups)) return [];
        for (const pg of patchGroups) {
            if (!Array.isArray(pg.codeBlocks)) pg.codeBlocks = [];
            for (const cb of pg.codeBlocks) {
                if (!cb.type) cb.type = 'group';
                if (typeof cb.address !== 'string') cb.address = '';
                if (typeof cb.name !== 'string') cb.name = '';
                if (cb.enabled === undefined) cb.enabled = true;
            }
        }
        return patchGroups;
    }

    function resolvePatchBlocks(patchGroups, options = {}) {
        const enabledOnly = options.enabledOnly === true;
        const result = [];
        let previousGroupEnd = NaN;

        for (const pg of patchGroups || []) {
            if (enabledOnly && pg.enabled === false) continue;

            const groupAddress = parseAddress((pg.address || '').trim());
            const followBase = !isNaN(previousGroupEnd) ? previousGroupEnd : groupAddress;
            let groupCursor = groupAddress;
            let followCursor = followBase;
            let groupTotalSize = 0;
            let groupStartForFollow = NaN;

            for (const cb of pg.codeBlocks || []) {
                if (enabledOnly && cb.enabled === false) continue;

                const bytes = parseCodeBytes(cb.code || '');
                const type = cb.type || 'group';
                const manualAddress = parseAddress((cb.address || '').trim());
                let offset = NaN;

                if (type === 'manual') {
                    offset = manualAddress;
                } else if (type === 'follow') {
                    offset = followCursor;
                    if (!isNaN(offset)) followCursor = offset + bytes.length;
                } else {
                    offset = groupCursor;
                    if (!isNaN(offset)) groupCursor = offset + bytes.length;
                }

                if (isNaN(groupStartForFollow) && !isNaN(offset)) {
                    groupStartForFollow = offset;
                }
                groupTotalSize += bytes.length;

                result.push({
                    groupId: pg.id,
                    codeBlockId: cb.id,
                    offset,
                    bytes,
                    groupName: pg.name || '',
                    codeBlockName: cb.name || '',
                    type,
                });
            }

            if (!isNaN(groupStartForFollow)) {
                previousGroupEnd = groupStartForFollow + groupTotalSize;
            } else if (!isNaN(groupAddress)) {
                previousGroupEnd = groupAddress + groupTotalSize;
            }
        }

        return result;
    }

    // 导出到命名空间
    NS.codeParser = {
        parseCodeText,
        parseCodeBytes,
        parseAddress,
        normalizePatchGroups,
        resolvePatchBlocks,
    };

})();
