import type { UiLabels } from '@unrealshadow/ui-kit/lib/labels';
import type { SupportedLocale } from './index';

export const UI_KIT_LABELS: Record<SupportedLocale, UiLabels> = {
  en: {
    close: 'Close',
    loading: 'Loading',
    notifications: 'Notifications',
    notificationsExpand: (count) => `Show all ${count} notifications`,
    notificationsCollapse: 'Show only the latest notification',
    breadcrumb: 'Breadcrumb',
    sidebarTitle: 'Sidebar',
    sidebarDescription: 'Displays the mobile sidebar.',
    sidebarToggle: 'Toggle sidebar',
    tableEmpty: 'No results.',
    tableLoading: 'Loading…',
    sortBy: (column) => `Sort by ${column}`,
  },
  'zh-CN': {
    close: '关闭',
    loading: '加载中',
    notifications: '通知',
    notificationsExpand: (count) => `展开全部 ${count} 条通知`,
    notificationsCollapse: '仅显示最新一条通知',
    breadcrumb: '面包屑导航',
    sidebarTitle: '侧边栏',
    sidebarDescription: '显示移动端侧边栏。',
    sidebarToggle: '切换侧边栏',
    tableEmpty: '暂无数据。',
    tableLoading: '加载中…',
    sortBy: (column) => `按 ${column} 排序`,
  },
};
