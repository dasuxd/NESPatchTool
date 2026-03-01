# NESPatchTool

A browser-based NES ROM hack assistant. Load a ROM, annotate data ranges with color labels, create patch groups to modify bytes at specific offsets, then download the patched ROM.

No build step required. Open `index.html` directly in a browser.

Data is stored locally via IndexedDB and localStorage.

## Features

- Load and cache multiple NES ROMs in the browser
- Label arbitrary byte ranges for easier navigation and reference
- Create patch groups: specify a start address and replacement bytes
- Supports IPS patch import
- Export and import the full session cache as JSON
- Download the modified ROM

## Usage

1. Open `index.html` in a browser.
2. Drag and drop or open a `.nes` file.
3. Mark regions with labels, create patch groups as needed.
4. Click Download to save the patched ROM.
