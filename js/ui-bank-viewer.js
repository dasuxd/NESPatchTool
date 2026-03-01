// =====================================================================
// Bank Viewer UI - Bank查看器
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    const BANK_SIZE = 0x4000;
    const TILE_BYTES = 16;         // 每个tile占16字节 (2 bitplanes × 8行)
    const TILE_PX = 8;             // 每个tile 8×8 像素
    const TILES_PER_ROW = 32;      // 每行32个tile
    const TILES_PER_COL = 32;      // 每列32个tile  (32×32=1024 tiles, 1024×16=0x4000)
    const CANVAS_SIZE = TILES_PER_ROW * TILE_PX; // 256×256

    // 4种颜色状态 (NES风格灰度, 2bpp: 0~3)
    const PALETTE = [
        [15, 15, 15],       // 0: 近黑
        [96, 96, 96],       // 1: 深灰
        [160, 160, 160],    // 2: 浅灰
        [252, 252, 252],    // 3: 近白
    ];

    let currentBank = 0;
    let headerOffset = 0x10;

    // ======================= Render =======================
    function renderBankViewer() {
        const state = NS.state;
        const section = document.getElementById('bankViewerSection');

        if (!state.originalRom) {
            section.innerHTML = '<div class="bank-empty">请先载入ROM文件</div>';
            return;
        }

        const rom = state.originalRom;
        const dataLen = rom.length - headerOffset;

        if (dataLen <= 0) {
            section.innerHTML = '<div class="bank-empty" style="color:#e63946">ROM太小或头偏移设置过大</div>';
            return;
        }

        const totalBanks = Math.max(1, Math.ceil(dataLen / BANK_SIZE));
        if (currentBank >= totalBanks) currentBank = 0;

        // Build controls
        let html = `
            <div class="bank-controls">
                <label>头偏移:</label>
                <input type="text" id="bankHeaderOffset" value="0x${headerOffset.toString(16).toUpperCase().padStart(2, '0')}" class="bank-offset-input" title="NES文件头大小">
                <label>Bank:</label>
                <select id="bankSelect">`;

        for (let i = 0; i < totalBanks; i++) {
            const bankStart = headerOffset + i * BANK_SIZE;
            const bankEnd = Math.min(bankStart + BANK_SIZE, rom.length) - 1;
            html += `<option value="${i}" ${i === currentBank ? 'selected' : ''}>Bank ${i} (${bankStart.toString(16).toUpperCase()}-${bankEnd.toString(16).toUpperCase()})</option>`;
        }

        html += `</select>
            </div>
            <div class="bank-canvas-wrapper" id="bankCanvasWrapper">
                <canvas id="bankCanvas" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}"></canvas>
                <div class="bank-cell-highlight" id="bankCellHighlight"></div>
            </div>
            <div class="bank-info" id="bankInfo">&nbsp;</div>`;

        section.innerHTML = html;

        renderBankCanvas();
        setupBankEvents();
    }

    // ======================= Canvas Render =======================
    function renderBankCanvas() {
        const state = NS.state;
        const canvas = document.getElementById('bankCanvas');
        if (!canvas || !state.originalRom) return;

        const ctx = canvas.getContext('2d');
        const bankStart = headerOffset + currentBank * BANK_SIZE;
        const rom = state.originalRom;

        const imageData = ctx.createImageData(CANVAS_SIZE, CANVAS_SIZE);
        const pixels = imageData.data;
        const totalTiles = TILES_PER_ROW * TILES_PER_COL; // 1024

        for (let t = 0; t < totalTiles; t++) {
            const tileAddr = bankStart + t * TILE_BYTES;
            const tileCol = t % TILES_PER_ROW;
            const tileRow = Math.floor(t / TILES_PER_ROW);

            for (let py = 0; py < TILE_PX; py++) {
                // NES 2bpp: plane0 = byte[py], plane1 = byte[py+8]
                const addrLo = tileAddr + py;
                const addrHi = tileAddr + py + 8;
                const planeLo = (addrLo < rom.length) ? rom[addrLo] : 0;
                const planeHi = (addrHi < rom.length) ? rom[addrHi] : 0;

                for (let px = 0; px < TILE_PX; px++) {
                    const bit = 7 - px;
                    const colorIdx = ((planeLo >> bit) & 1) | (((planeHi >> bit) & 1) << 1);
                    const color = PALETTE[colorIdx];

                    const canvasX = tileCol * TILE_PX + px;
                    const canvasY = tileRow * TILE_PX + py;
                    const pxIdx = (canvasY * CANVAS_SIZE + canvasX) * 4;
                    pixels[pxIdx]     = color[0];
                    pixels[pxIdx + 1] = color[1];
                    pixels[pxIdx + 2] = color[2];
                    pixels[pxIdx + 3] = 255;
                }
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    // ======================= Events =======================
    function setupBankEvents() {
        const state = NS.state;

        // Header offset change
        document.getElementById('bankHeaderOffset').addEventListener('change', e => {
            let val = e.target.value.trim();
            if (val.startsWith('0x') || val.startsWith('0X')) val = val.slice(2);
            const v = parseInt(val, 16);
            if (!isNaN(v) && v >= 0 && v < (state.originalRom ? state.originalRom.length : Infinity)) {
                headerOffset = v;
                renderBankViewer();
            }
        });

        // Bank select change
        document.getElementById('bankSelect').addEventListener('change', e => {
            currentBank = parseInt(e.target.value);
            renderBankCanvas();
        });

        const wrapper = document.getElementById('bankCanvasWrapper');
        const canvas = document.getElementById('bankCanvas');
        const highlight = document.getElementById('bankCellHighlight');
        const infoEl = document.getElementById('bankInfo');

        // Mouse move - highlight tile + show info
        wrapper.addEventListener('mousemove', e => {
            const tile = getTileFromEvent(e, canvas);
            if (!tile) {
                highlight.style.display = 'none';
                infoEl.innerHTML = '&nbsp;';
                return;
            }

            const rect = canvas.getBoundingClientRect();
            const tilePxW = rect.width / TILES_PER_ROW;
            const tilePxH = rect.height / TILES_PER_COL;

            // Position highlight (tile-sized)
            highlight.style.display = 'block';
            highlight.style.left = (tile.col * tilePxW) + 'px';
            highlight.style.top = (tile.row * tilePxH) + 'px';
            highlight.style.width = Math.ceil(tilePxW) + 'px';
            highlight.style.height = Math.ceil(tilePxH) + 'px';

            // Show info: 16 bytes per tile
            const relStart = tile.index * TILE_BYTES;
            const relEnd = relStart + TILE_BYTES - 1;
            const absStart = headerOffset + currentBank * BANK_SIZE + relStart;
            const absEnd = absStart + TILE_BYTES - 1;

            infoEl.textContent =
                'Tile #' + tile.index + ' | ' +
                'Bank: 0x' + relStart.toString(16).toUpperCase().padStart(4, '0') +
                '~0x' + relEnd.toString(16).toUpperCase().padStart(4, '0') + ' | ' +
                'ROM: 0x' + absStart.toString(16).toUpperCase().padStart(6, '0') +
                '~0x' + absEnd.toString(16).toUpperCase().padStart(6, '0');
        });

        // Mouse leave
        wrapper.addEventListener('mouseleave', () => {
            highlight.style.display = 'none';
            infoEl.innerHTML = '&nbsp;';
        });

        // Click - jump hex viewer to tile's first address
        wrapper.addEventListener('click', e => {
            const tile = getTileFromEvent(e, canvas);
            if (!tile) return;
            const absAddr = headerOffset + currentBank * BANK_SIZE + tile.index * TILE_BYTES;
            NS.uiHexViewer.scrollToOffset(absAddr);
        });
    }

    // ======================= Helpers =======================
    function getTileFromEvent(e, canvas) {
        const rect = canvas.getBoundingClientRect();
        const col = Math.floor((e.clientX - rect.left) / rect.width * TILES_PER_ROW);
        const row = Math.floor((e.clientY - rect.top) / rect.height * TILES_PER_COL);

        if (col < 0 || col >= TILES_PER_ROW || row < 0 || row >= TILES_PER_COL) return null;

        return {
            col: col,
            row: row,
            index: row * TILES_PER_ROW + col,
        };
    }

    // 导出到命名空间
    NS.uiBankViewer = {
        renderBankViewer,
    };

})();
