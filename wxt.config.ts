import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  alias: {
    '@src': './src',
  },
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: ({ browser }) => ({
    name: 'Open Download Manager',
    description: 'A free, private and local-first browser download manager.',
    permissions: [
      'downloads',
      'storage',
      'contextMenus',
      ...(browser === 'firefox' ? [] : ['sidePanel', 'downloads.open']),
    ],
    optional_permissions: ['notifications'],
    action: {
      default_title: 'Open Download Manager',
      default_popup: 'popup.html',
      default_icon: {
        '16': 'icons/icon-16.png',
        '32': 'icons/icon-32.png',
        '48': 'icons/icon-48.png',
        '128': 'icons/icon-128.png',
      },
    },
    icons: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
    options_ui: {
      page: 'options.html',
      open_in_tab: true,
    },
    ...(browser === 'firefox'
      ? {
          sidebar_action: {
            default_title: 'Open Download Manager',
            default_panel: 'sidepanel.html',
          },
          browser_action: {
            default_title: 'Open Download Manager',
            default_popup: 'popup.html',
            default_icon: {
              '16': 'icons/icon-16.png',
              '32': 'icons/icon-32.png',
              '48': 'icons/icon-48.png',
              '128': 'icons/icon-128.png',
            },
          },
        }
      : {
          side_panel: { default_path: 'sidepanel.html' },
        }),
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'open-download-manager@example.invalid',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : {}),
  }),
});
