// =====================================================================
// State Management - 状态管理
// =====================================================================

(function () {
    'use strict';

    // 初始化全局命名空间
    window.NESPatchTool = window.NESPatchTool || {};

    // ======================= State =======================
    window.NESPatchTool.state = {
        originalRom: null,
        romFileName: '',
        currentRomKey: '',
        headerMods: { byte4: null, byte5: null, byte6: null },
        patchGroups: [],
        labels: [],
        labelGroups: [],
        nextPatchGroupId: 1,
        nextCodeBlockId: 1,
        nextLabelId: 1,
        nextLabelGroupId: 1,
    };

    window.NESPatchTool.DB_NAME = 'NESPatchToolDB';
    window.NESPatchTool.DB_VERSION = 2;

})();
