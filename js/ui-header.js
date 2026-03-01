// =====================================================================
// Header Editor UI - 头部编辑器渲染
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Render: Header Editor =======================
    function renderHeaderEditor() {
        const state = NS.state;
        const parseNesHeader = NS.nesParser.parseNesHeader;
        const saveStateToLocal = NS.storage.saveStateToLocal;

        const section = document.getElementById('headerSection');
        if (!state.originalRom) {
            section.innerHTML = '<div style="color:#aaa;font-size:13px">请先载入ROM文件</div>';
            return;
        }
        const header = parseNesHeader(state.originalRom);
        if (!header) {
            section.innerHTML = '<div style="color:#e63946">无效的NES文件格式</div>';
            return;
        }
        const b4 = state.headerMods.byte4 !== null ? state.headerMods.byte4 : header.prgBanks;
        const b5 = state.headerMods.byte5 !== null ? state.headerMods.byte5 : header.chrBanks;
        const b6 = state.headerMods.byte6 !== null ? state.headerMods.byte6 : header.flags6;
        section.innerHTML = `
            <div class="header-grid">
                <label>PRG Banks</label>
                <input type="text" value="${header.prgBanks}" readonly title="原始值">
                <span class="arrow-sep">→</span>
                <input type="text" value="${b4}" id="hdrByte4" title="修改后">
                <span class="hint">(×16KB)</span>
                <label>CHR Banks</label>
                <input type="text" value="${header.chrBanks}" readonly title="原始值">
                <span class="arrow-sep">→</span>
                <input type="text" value="${b5}" id="hdrByte5" title="修改后">
                <span class="hint">(×8KB)</span>
                <label>Flags6</label>
                <input type="text" value="0x${header.flags6.toString(16).toUpperCase().padStart(2,'0')}" readonly title="原始值">
                <span class="arrow-sep">→</span>
                <input type="text" value="0x${b6.toString(16).toUpperCase().padStart(2,'0')}" id="hdrByte6" title="修改后">
                <span class="hint"></span>
            </div>
            <div class="mapper-info">
                Mapper: ${header.mapper} | ${header.mirroring} | PRG: ${header.prgBanks * 16}KB | CHR: ${header.chrBanks * 8}KB
                ${header.hasBattery ? '| Battery' : ''} ${header.hasTrainer ? '| Trainer' : ''}
            </div>`;

        document.getElementById('hdrByte4').addEventListener('change', e => {
            const v = parseInt(e.target.value); if (!isNaN(v) && v >= 0 && v <= 255) { state.headerMods.byte4 = v; saveStateToLocal(); }
        });
        document.getElementById('hdrByte5').addEventListener('change', e => {
            const v = parseInt(e.target.value); if (!isNaN(v) && v >= 0 && v <= 255) { state.headerMods.byte5 = v; saveStateToLocal(); }
        });
        document.getElementById('hdrByte6').addEventListener('change', e => {
            let s = e.target.value.trim();
            if (s.startsWith('0x') || s.startsWith('0X')) s = s.slice(2);
            const v = parseInt(s, 16);
            if (!isNaN(v) && v >= 0 && v <= 255) { state.headerMods.byte6 = v; saveStateToLocal(); }
        });
    }

    // 导出到命名空间
    NS.uiHeader = {
        renderHeaderEditor,
    };

})();
