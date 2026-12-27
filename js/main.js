// Global Bootstrap & Shared Entry Utilities for TimeLine · Su Ky Ngay Nay

import { applyPreferences } from './auth.js';
import { renderSiteHeader, renderAppSidebar, renderSiteFooter } from './ui.js';

export function bootPage({ activeKey = '', role = null, hasSidebar = false } = {}) {
  applyPreferences();
  renderSiteHeader({ activeKey, hasSidebar });
  if (hasSidebar) {
    renderAppSidebar({ role, activeKey });
  }
  renderSiteFooter();
}
