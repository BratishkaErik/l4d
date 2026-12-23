// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'L4D · Холодильник',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        {
          name: 'description',
          content: 'Учёт продуктов в холодильнике: сроки годности, цветовая индикация, КБЖУ, дневник калорий и бюджет.',
        },
        { name: 'theme-color', content: '#1d6b4f' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'L4D Fridge' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      /**
       * Базовый URL для REST API бэкенда (Kotlin Spring Boot).
       * В проде Caddy проксирует /api/* на backend:8080.
       * Переопределяется через NUXT_PUBLIC_API_BASE.
       */
      apiBase: '/api/v1',

      /**
       * Режим источника данных:
       * - 'mock' — локальное хранилище браузера (localStorage) для работы без бэкенда
       * - 'http' — запросы к REST API по адресу apiBase
       * Переопределяется через NUXT_PUBLIC_API_MODE.
       */
      apiMode: 'mock',
    },
  },

  typescript: {
    strict: true,
  },
})
