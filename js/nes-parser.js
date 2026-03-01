// =====================================================================
// NES Parsing - NES解析
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= NES Parsing =======================
    function parseNesHeader(rom) {
        if (!rom || rom.length < 16) return null;
        if (rom[0] !== 0x4E || rom[1] !== 0x45 || rom[2] !== 0x53 || rom[3] !== 0x1A) return null;
        const prgBanks = rom[4];
        const chrBanks = rom[5];
        const flags6 = rom[6];
        const flags7 = rom[7];
        const mapper = ((flags6 >> 4) & 0x0F) | (flags7 & 0xF0);
        const mirroring = (flags6 & 1) ? 'Vertical' : 'Horizontal';
        const hasBattery = !!(flags6 & 2);
        const hasTrainer = !!(flags6 & 4);
        return { prgBanks, chrBanks, flags6, flags7, mapper, mirroring, hasBattery, hasTrainer };
    }

    function insertBanks(rom, header, newPrgBanks, newChrBanks) {
        const oldPrg = header.prgBanks;
        const oldChr = header.chrBanks;
        const prgSize = oldPrg * 16384;
        const chrSize = oldChr * 8192;
        const hasTrainer = header.hasTrainer;
        const trainerSize = hasTrainer ? 512 : 0;
        const headerSize = 16;
        const prgStart = headerSize + trainerSize;
        const chrStart = prgStart + prgSize;
        const prgData = rom.slice(prgStart, prgStart + prgSize);
        const chrData = rom.slice(chrStart, chrStart + chrSize);
        const newPrgSize = newPrgBanks * 16384;
        const newChrSize = newChrBanks * 8192;
        const newPrg = new Uint8Array(newPrgSize);
        newPrg.set(prgData.slice(0, Math.min(prgSize, newPrgSize)));
        if (newPrgSize > prgSize) {
            for (let i = prgSize; i < newPrgSize; i++) newPrg[i] = 0xFF;
        }
        const newChr = new Uint8Array(newChrSize);
        newChr.set(chrData.slice(0, Math.min(chrSize, newChrSize)));
        if (newChrSize > chrSize) {
            for (let i = chrSize; i < newChrSize; i++) newChr[i] = 0xFF;
        }
        const totalSize = headerSize + trainerSize + newPrgSize + newChrSize;
        const result = new Uint8Array(totalSize);
        result.set(rom.slice(0, headerSize));
        result[4] = newPrgBanks;
        result[5] = newChrBanks;
        if (hasTrainer) result.set(rom.slice(headerSize, headerSize + trainerSize), headerSize);
        result.set(newPrg, prgStart);
        result.set(newChr, prgStart + newPrgSize);
        return result;
    }

    function generateModifiedRom() {
        const state = NS.state;
        const resolvePatchBlocks = NS.codeParser.resolvePatchBlocks;

        if (!state.originalRom) return null;
        let rom = new Uint8Array(state.originalRom);
        const header = parseNesHeader(rom);
        if (!header) return rom;

        // Header mods
        let newPrg = state.headerMods.byte4 !== null ? state.headerMods.byte4 : header.prgBanks;
        let newChr = state.headerMods.byte5 !== null ? state.headerMods.byte5 : header.chrBanks;
        if (newPrg !== header.prgBanks || newChr !== header.chrBanks) {
            rom = insertBanks(rom, header, newPrg, newChr);
        }
        if (state.headerMods.byte6 !== null) rom[6] = state.headerMods.byte6;

        const blocks = resolvePatchBlocks(state.patchGroups, { enabledOnly: true });
        for (const block of blocks) {
            if (isNaN(block.offset)) continue;
            for (let i = 0; i < block.bytes.length; i++) {
                if (block.offset + i < rom.length) rom[block.offset + i] = block.bytes[i];
            }
        }
        return rom;
    }

    // 导出到命名空间
    NS.nesParser = {
        parseNesHeader,
        insertBanks,
        generateModifiedRom,
    };

})();
