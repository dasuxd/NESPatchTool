// =====================================================================
// Hex Viewer UI - 十六进制查看器
// =====================================================================

(function () {
    'use strict';

    const NS = window.NESPatchTool;

    // ======================= Hex Viewer =======================
    const ROW_HEIGHT = 22;
    const BYTES_PER_ROW = 16;
    const BUFFER_ROWS = 5;
    let totalRows = 0;
    let hexSelection = { start: -1, end: -1 };
    let crosshairCol = -1;

    function initHexViewer() {
        const state = NS.state;

        renderColumnHeader();
        const rom = state.originalRom;
        const container = document.getElementById('hexViewerContainer');
        const emptyState = document.getElementById('emptyState');
        const scroll = document.getElementById('hexScroll');
        const content = document.getElementById('hexContent');
        const viewport = document.getElementById('hexViewport');
        if (!rom) {
            emptyState.style.display = 'flex';
            scroll.style.display = 'none';
            return;
        }
        emptyState.style.display = 'none';
        scroll.style.display = '';
        totalRows = Math.ceil(rom.length / BYTES_PER_ROW);
        content.style.height = totalRows * ROW_HEIGHT + 'px';
        viewport.innerHTML = '';
        scroll.removeEventListener('scroll', onHexScroll);
        scroll.addEventListener('scroll', onHexScroll);
        renderHexViewerRows();
        document.getElementById('hexInfo').textContent = `Size: ${rom.length} bytes (0x${rom.length.toString(16).toUpperCase()})`;
    }

    function onHexScroll() {
        renderHexViewerRows();
    }

    function renderHexViewerRows() {
        const state = NS.state;
        if (!state.originalRom) return;
        const rom = state.originalRom;
        const scroll = document.getElementById('hexScroll');
        const viewport = document.getElementById('hexViewport');
        const scrollTop = scroll.scrollTop;
        const viewHeight = scroll.clientHeight;
        const firstVisible = Math.floor(scrollTop / ROW_HEIGHT);
        const visibleCount = Math.ceil(viewHeight / ROW_HEIGHT);
        const startRow = Math.max(0, firstVisible - BUFFER_ROWS);
        const endRow = Math.min(totalRows, firstVisible + visibleCount + BUFFER_ROWS);

        const patchedOffsets = buildPatchedOffsetsSet();
        const labelMap = buildLabelMap();

        const fragment = document.createDocumentFragment();
        for (let row = startRow; row < endRow; row++) {
            fragment.appendChild(createHexRow(rom, row, patchedOffsets, labelMap));
        }
        viewport.style.top = startRow * ROW_HEIGHT + 'px';
        viewport.innerHTML = '';
        viewport.appendChild(fragment);
    }

    function buildPatchedOffsetsSet() {
        const state = NS.state;
        const resolvePatchBlocks = NS.codeParser.resolvePatchBlocks;

        const set = new Set();
        const blocks = resolvePatchBlocks(state.patchGroups, { enabledOnly: true });
        for (const block of blocks) {
            if (isNaN(block.offset)) continue;
            for (let i = 0; i < block.bytes.length; i++) {
                set.add(block.offset + i);
            }
        }
        return set;
    }

    function buildLabelMap() {
        const state = NS.state;
        const map = new Map();
        for (const lbl of state.labels) {
            for (let i = lbl.startOffset; i <= lbl.endOffset; i++) {
                map.set(i, lbl.color);
            }
        }
        return map;
    }

    function createHexRow(rom, row, patchedOffsets, labelMap) {
        const div = document.createElement('div');
        div.className = 'hex-row';
        const offset = row * BYTES_PER_ROW;
        let html = `<span class="hex-offset">${offset.toString(16).toUpperCase().padStart(8, '0')}</span>`;
        let asciiHtml = '';
        for (let col = 0; col < BYTES_PER_ROW; col++) {
            if (col === 8) html += '<span class="hex-sep"> </span>';
            const addr = offset + col;
            if (addr < rom.length) {
                const val = rom[addr];
                let cls = 'hex-byte';
                const labelColor = labelMap.get(addr);
                if (labelColor) cls += ' label-' + labelColor;
                if (patchedOffsets.has(addr)) cls += ' patched';
                if (addr >= hexSelection.start && addr <= hexSelection.end) cls += ' selected';
                html += `<span class="${cls}" data-offset="${addr}" data-col="${col}">${val.toString(16).toUpperCase().padStart(2, '0')}</span>`;
                const ch = (val >= 0x20 && val <= 0x7E) ? String.fromCharCode(val) : '.';
                let acls = 'hex-ascii-char';
                if (labelColor) acls += ' label-' + labelColor;
                if (patchedOffsets.has(addr)) acls += ' patched';
                asciiHtml += `<span class="${acls}" data-offset="${addr}">${ch}</span>`;
            } else {
                html += '<span class="hex-byte">  </span>';
                asciiHtml += '<span class="hex-ascii-char"> </span>';
            }
        }
        html += `<span class="hex-ascii">${asciiHtml}</span>`;
        div.innerHTML = html;
        return div;
    }

    function renderColumnHeader() {
        const hdr = document.getElementById('hexColHeader');
        let html = '<span class="col-offset-placeholder">00000000</span>';
        for (let i = 0; i < 16; i++) {
            if (i === 8) html += '<span class="col-sep"> </span>';
            const label = i.toString(16).toUpperCase();
            html += `<span class="col-label" data-col="${i}">${label}</span>`;
        }
        hdr.innerHTML = html;
    }

    function updateCrosshairHighlight(col, offsetEl) {
        // Col header
        document.querySelectorAll('.hex-col-header .col-label').forEach(el => {
            el.classList.toggle('highlight', parseInt(el.dataset.col) === col);
        });
        // Row offset
        document.querySelectorAll('.hex-offset').forEach(el => el.classList.remove('highlight'));
        if (offsetEl) {
            const rowDiv = offsetEl.closest('.hex-row');
            if (rowDiv) {
                const off = rowDiv.querySelector('.hex-offset');
                if (off) off.classList.add('highlight');
            }
        }
    }

    // ======================= Hex Interaction =======================
    function onHexByteClick(e) {
        const el = e.target.closest('.hex-byte[data-offset]');
        if (!el) return;
        const offset = parseInt(el.dataset.offset);
        if (isNaN(offset)) return;
        if (e.shiftKey && hexSelection.start >= 0) {
            hexSelection.end = offset;
            if (hexSelection.end < hexSelection.start) {
                [hexSelection.start, hexSelection.end] = [hexSelection.end, hexSelection.start];
            }
        } else {
            hexSelection.start = offset;
            hexSelection.end = offset;
        }
        renderHexViewerRows();
    }

    function onHexByteHover(e) {
        const state = NS.state;
        const el = e.target.closest('.hex-byte[data-offset]');
        if (!el) { hideTooltip(); return; }
        const offset = parseInt(el.dataset.offset);
        const col = parseInt(el.dataset.col);
        if (isNaN(offset)) return;

        updateCrosshairHighlight(col, el);

        // Tooltip
        const tooltip = document.getElementById('hexTooltip');
        let info = `Offset: 0x${offset.toString(16).toUpperCase()}`;
        const lbl = state.labels.find(l => offset >= l.startOffset && offset <= l.endOffset);
        if (lbl) info += `\nLabel: ${lbl.name || '未命名'}${lbl.note ? '\n[' + lbl.note + ']' : ''}`;
        tooltip.textContent = info;
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top = (e.clientY + 14) + 'px';
        tooltip.style.display = 'block';
    }

    function onHexByteLeave(e) {
        const related = e.relatedTarget;
        if (related && related.closest && related.closest('.hex-byte[data-offset]')) return;
        hideTooltip();
        updateCrosshairHighlight(-1, null);
    }

    function hideTooltip() {
        document.getElementById('hexTooltip').style.display = 'none';
    }

    function scrollToOffset(offset) {
        const state = NS.state;
        if (!state.originalRom) return;
        const row = Math.floor(offset / BYTES_PER_ROW);
        const scroll = document.getElementById('hexScroll');
        scroll.scrollTop = Math.max(0, row * ROW_HEIGHT - scroll.clientHeight / 3);
        hexSelection.start = offset;
        hexSelection.end = offset;
        renderHexViewerRows();
    }

    function getHexSelection() {
        return hexSelection;
    }

    // 导出到命名空间
    NS.uiHexViewer = {
        initHexViewer,
        renderHexViewerRows,
        onHexByteClick,
        onHexByteHover,
        onHexByteLeave,
        scrollToOffset,
        getHexSelection,
    };

})();
