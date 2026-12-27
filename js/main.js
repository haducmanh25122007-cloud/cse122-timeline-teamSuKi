// Global Bootstrap & Shared Entry Utilities for TimeLine · Su Ky Ngay Nay

import { applyPreferences } from './auth.js';
import { renderSiteHeader, renderAppSidebar, renderSiteFooter } from './ui.js';

export function bootPage({ activeKey = '', role = null, hasSidebar = false } = {}) {
  applyPreferences();
  renderSiteHeader({ activeKey, hasSidebar });
  const shell = document.querySelector('.app-shell');
  if (hasSidebar) {
    if (shell) shell.classList.remove('is-fullwidth');
    renderAppSidebar({ role, activeKey });
  } else if (shell) {
    shell.classList.add('is-fullwidth');
  }
  renderSiteFooter();
}
