((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});

  const CHEVRON_RIGHT_SVG = `<span class="block-menu-chevron" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

  function getTrashIcon(size = 14) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.75 4.25H13.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M5.75 4.25V3C5.75 2.59 6.09 2.25 6.5 2.25H9.5C9.91 2.25 10.25 2.59 10.25 3V4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M4.25 4.25L4.9 12.6C4.95 13.11 5.38 13.5 5.9 13.5H10.1C10.62 13.5 11.05 13.11 11.1 12.6L11.75 4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6.75 7V10.75M9.25 7V10.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
    </svg>`;
  }

  function getEditIcon(size = 14) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M11.3 2.5L13.5 4.7L5.4 12.8H3.2V10.6L11.3 2.5Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
    </svg>`;
  }

  function getPageDocIcon() {
    return `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 2.5H9.6L12.5 5.4V13C12.5 13.41 12.16 13.75 11.75 13.75H4.25C3.84 13.75 3.5 13.41 3.5 13V3.25C3.5 2.84 3.84 2.5 4.25 2.5H4Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M9.5 2.5V5.5H12.5" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M5.75 8.25H10.25M5.75 10.75H8.75" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
    </svg>`;
  }

  function getCalendarIcon(size = 13) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" stroke-width="1.4"/>
      <path d="M2 6.5H14M5.5 1.75V4M10.5 1.75V4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  }

  function getDragGripIcon() {
    return `<svg width="10" height="14" viewBox="0 0 12 16" fill="none" aria-hidden="true">
      <circle cx="3.5" cy="3.5" r="1.15" fill="currentColor"/>
      <circle cx="8.5" cy="3.5" r="1.15" fill="currentColor"/>
      <circle cx="3.5" cy="8" r="1.15" fill="currentColor"/>
      <circle cx="8.5" cy="8" r="1.15" fill="currentColor"/>
      <circle cx="3.5" cy="12.5" r="1.15" fill="currentColor"/>
      <circle cx="8.5" cy="12.5" r="1.15" fill="currentColor"/>
    </svg>`;
  }

  function getDownloadIcon(size = 13) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5V10.5M8 10.5L5 7.5M8 10.5L11 7.5M2.75 12.75H13.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function getBlockMenuSvg(kind) {
    if (kind === 'turn') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 5.5H12.5M12.5 5.5L10 3M12.5 5.5L10 8M13 10.5H3.5M3.5 10.5L6 8M3.5 10.5L6 13" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'color') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2.5" width="9.5" height="4" rx="1.2" stroke="currentColor" stroke-width="1.35"/><path d="M12 4.5H13.2C13.6 4.5 14 4.9 14 5.3V7.2C14 7.8 13.6 8.2 13 8.4L8.5 9.6C8.2 9.7 8 10 8 10.3V11.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/><rect x="6.8" y="11" width="2.4" height="3.2" rx="1" stroke="currentColor" stroke-width="1.25"/></svg>`;
    }
    if (kind === 'link') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M6.7 9.3L9.3 6.7M6 11.4L4.8 12.6C3.7 13.7 1.9 13.7 0.8 12.6C-0.3 11.5 -0.3 9.7 0.8 8.6L2.4 7M10 4.6L11.2 3.4C12.3 2.3 14.1 2.3 15.2 3.4C16.3 4.5 16.3 6.3 15.2 7.4L13.6 9" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;
    }
    if (kind === 'duplicate') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.35"/><path d="M10.5 5.5V3.8C10.5 3.1 9.9 2.5 9.2 2.5H3.8C3.1 2.5 2.5 3.1 2.5 3.8V9.2C2.5 9.9 3.1 10.5 3.8 10.5H5.5" stroke="currentColor" stroke-width="1.35"/></svg>`;
    }
    if (kind === 'move') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 12.5C3 8.8 5.2 6.5 9.2 6.5H13M13 6.5L10.2 3.7M13 6.5L10.2 9.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'wrap') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2.5 4H13.5M2.5 8H11C12.38 8 13.5 9.12 13.5 10.5C13.5 11.88 12.38 13 11 13H8.5M8.5 13L10.25 11.25M8.5 13L10.25 14.75M2.5 12H5.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    return '';
  }

  NT.icons = {
    CHEVRON_RIGHT_SVG,
    getTrashIcon,
    getEditIcon,
    getPageDocIcon,
    getCalendarIcon,
    getDragGripIcon,
    getDownloadIcon,
    getBlockMenuSvg
  };
})(typeof window !== 'undefined' ? window : globalThis);
