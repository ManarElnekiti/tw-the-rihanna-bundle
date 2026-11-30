import { defineConfig } from 'vite';
import {
  sallaBuildPlugin,
  sallaDemoPlugin,
  sallaTransformPlugin,
} from '@salla.sa/twilight-bundles/vite-plugins';

export default defineConfig({
  plugins: [
    sallaTransformPlugin(),
    sallaBuildPlugin(),
    sallaDemoPlugin({
      // SDK 0.1.64 generates /@fsC:/... for Windows component imports.
      js: `if (Array.isArray(window.customComponents)) {
        window.customComponents = window.customComponents.map(url =>
          url.replace(/^([/]@fs)([A-Za-z]:)/, '$1/$2')
        );
      }
      if (document.querySelector('salla-demo-layout') && !window.twilightDemoOptions?.isPublicPreview) {
        import('/preview/template-save.js').then(module => module.installTemplateSaveCompatibility(window));
      }
      // The SDK toolbar changes language and mode in the outer editor document.
      if (window.frameElement?.id === 'previewFrame') {
        const root = document.documentElement;
        const sync = () => {
          root.lang = localStorage.getItem('salla_demo_lang') || 'ar';
          root.dir = root.lang === 'ar' ? 'rtl' : 'ltr';
          root.dataset.theme = localStorage.getItem('salla_demo_theme') || 'light';
        };
        sync();
        window.addEventListener('storage', event => {
          if (event.key === 'salla_demo_lang' && root.lang !== event.newValue) {
            location.reload(); // The SDK flattens multilingual content on render.
          } else if (event.key === 'salla_demo_theme') {
            sync();
          }
        });
      }`,
    }),
  ],
});
