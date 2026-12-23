<script setup lang="ts">
const fridge = useFridge()
const route = useRoute()

const navItems = [
  { to: '/', label: 'Холодильник', icon: 'fridge' },
  { to: '/diary', label: 'Дневник', icon: 'diary' },
  { to: '/catalog', label: 'Каталог', icon: 'book' },
  { to: '/analytics', label: 'Сводка', icon: 'chart' },
  { to: '/settings', label: 'Настройки', icon: 'settings' },
]

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

onMounted(() => {
  fridge.loadAll()
})
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="container topbar-inner">
        <NuxtLink to="/" class="brand">
          <span class="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="2" width="14" height="20" rx="3" />
              <line x1="5" y1="10" x2="19" y2="10" />
              <line x1="9" y1="6" x2="9" y2="7.5" />
              <line x1="9" y1="13.5" x2="9" y2="16.5" />
            </svg>
          </span>
          <span class="brand-text">
            <strong>L4D Fridge</strong>
            <small>Сроки · КБЖУ · Бюджет</small>
          </span>
        </NuxtLink>

        <nav class="nav" aria-label="Основная навигация">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="nav-link"
            :class="{ active: isActive(item.to) }"
          >
            <svg v-if="item.icon === 'fridge'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="2" width="14" height="20" rx="2.5" />
              <line x1="5" y1="10" x2="19" y2="10" />
              <line x1="9" y1="6" x2="9" y2="7.5" />
              <line x1="9" y1="14" x2="9" y2="17" />
            </svg>
            <svg v-else-if="item.icon === 'diary'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M8 14h.01" />
              <path d="M12 14h.01" />
              <path d="M16 14h.01" />
              <path d="M8 18h.01" />
              <path d="M12 18h.01" />
            </svg>
            <svg v-else-if="item.icon === 'book'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
            <svg v-else-if="item.icon === 'chart'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 3v18h18" />
              <path d="M7 16v-5" />
              <path d="M12 16V8" />
              <path d="M17 16v-3" />
            </svg>
            <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
            <span>{{ item.label }}</span>
            <span
              v-if="item.to === '/' && (fridge.summary.value.expiredCount + fridge.summary.value.expiringSoonCount) > 0"
              class="nav-pill"
              :class="fridge.summary.value.expiredCount > 0 ? 'pill-danger' : 'pill-warn'"
            >
              {{ fridge.summary.value.expiredCount + fridge.summary.value.expiringSoonCount }}
            </span>
          </NuxtLink>
        </nav>

        <div class="topbar-actions">
          <NuxtLink
            to="/settings"
            class="mode-chip"
            :class="fridge.apiMode.value === 'http' ? 'mode-http' : 'mode-mock'"
            :title="fridge.apiMode.value === 'http' ? `Подключено к API: ${fridge.apiBase.value}` : 'Данные хранятся локально в браузере'"
          >
            <span class="mode-dot" />
            <span class="mode-label">
              {{ fridge.apiMode.value === 'http' ? 'API' : 'Демо' }}
            </span>
          </NuxtLink>

          <button type="button" class="btn btn-primary btn-sm add-header-btn" @click="fridge.openAddModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span class="add-header-label">Добавить</span>
          </button>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <slot />
      </div>
    </main>

    <footer class="app-footer">
      <div class="container footer-inner">
        <span>L4D Fridge · Фронтенд готов к подключению Kotlin / Spring Boot API</span>
        <NuxtLink to="/settings" class="footer-link">
          {{ fridge.apiMode.value === 'http' ? `Endpoint: ${fridge.apiBase.value}` : 'Локальный режим (localStorage)' }}
        </NuxtLink>
      </div>
    </footer>

    <!-- Нативная нижняя панель вкладок для iOS / Android -->
    <nav class="mobile-tabbar" aria-label="Мобильная навигация">
      <NuxtLink
        v-for="item in navItems"
        :key="`mob-${item.to}`"
        :to="item.to"
        class="mob-tab"
        :class="{ active: isActive(item.to) }"
      >
        <span class="mob-tab-icon-wrap">
          <svg v-if="item.icon === 'fridge'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="5" y="2" width="14" height="20" rx="2.5" />
            <line x1="5" y1="10" x2="19" y2="10" />
            <line x1="9" y1="6" x2="9" y2="7.5" />
            <line x1="9" y1="14" x2="9" y2="17" />
          </svg>
          <svg v-else-if="item.icon === 'diary'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <path d="M8 14h.01" />
            <path d="M12 14h.01" />
            <path d="M16 14h.01" />
            <path d="M8 18h.01" />
            <path d="M12 18h.01" />
          </svg>
          <svg v-else-if="item.icon === 'book'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          </svg>
          <svg v-else-if="item.icon === 'chart'" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 3v18h18" />
            <path d="M7 16v-5" />
            <path d="M12 16V8" />
            <path d="M17 16v-3" />
          </svg>
          <svg v-else width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
          </svg>
          <span
            v-if="item.to === '/' && (fridge.summary.value.expiredCount + fridge.summary.value.expiringSoonCount) > 0"
            class="mob-badge"
            :class="fridge.summary.value.expiredCount > 0 ? 'pill-danger' : 'pill-warn'"
          >
            {{ fridge.summary.value.expiredCount + fridge.summary.value.expiringSoonCount }}
          </span>
        </span>
        <span class="mob-tab-label">{{ item.label }}</span>
      </NuxtLink>
    </nav>

    <FridgeItemModal />
    <ToastContainer />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-top: var(--safe-top);
  min-height: calc(var(--header-h) + var(--safe-top));
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border);
}

.topbar-inner {
  height: var(--header-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(29, 107, 79, 0.25);
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-text strong {
  font-size: 15px;
  font-weight: 750;
  letter-spacing: -0.02em;
}

.brand-text small {
  font-size: 11px;
  color: var(--text-muted);
}

.nav {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.nav::-webkit-scrollbar {
  display: none;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-link:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.nav-link.active {
  background: var(--accent-soft);
  color: var(--accent);
}

.nav-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 6px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}

.pill-danger {
  background: var(--danger);
}

.pill-warn {
  background: var(--warn);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mode-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--border);
  background: var(--surface-muted);
  color: var(--text-secondary);
}

.mode-chip:hover {
  border-color: var(--border-strong);
}

.mode-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.mode-mock .mode-dot {
  background: var(--warn);
}

.mode-http .mode-dot {
  background: var(--fresh);
}

.main-content {
  flex: 1;
  padding: 24px 0 40px;
}

.app-footer {
  border-top: 1px solid var(--border);
  background: var(--surface);
  padding: 14px 0;
  font-size: 12px;
  color: var(--text-muted);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.footer-link {
  color: var(--text-secondary);
  font-weight: 500;
}

.footer-link:hover {
  color: var(--accent);
}

.mobile-tabbar {
  display: none;
}

@media (max-width: 960px) {
  .brand-text small {
    display: none;
  }
  .nav-link {
    padding: 7px 9px;
    font-size: 12.5px;
  }
}

@media (max-width: 680px) {
  .nav {
    display: none;
  }

  .topbar-inner {
    height: 56px;
    gap: 10px;
  }

  .brand-mark {
    width: 32px;
    height: 32px;
  }

  .add-header-label {
    display: none;
  }

  .add-header-btn {
    width: 36px;
    height: 36px;
    min-height: 36px;
    padding: 0;
    border-radius: 10px;
  }

  .main-content {
    padding: 16px 0 calc(var(--bottom-nav-h) + var(--safe-bottom) + 22px);
  }

  .app-footer {
    display: none;
  }

  .mobile-tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    padding: 6px max(6px, var(--safe-left)) calc(6px + var(--safe-bottom)) max(6px, var(--safe-right));
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-top: 1px solid var(--border);
    box-shadow: 0 -4px 20px rgba(21, 34, 27, 0.06);
  }

  .mob-tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 5px 2px;
    border-radius: 12px;
    color: var(--text-muted);
    transition: color 0.15s ease, background-color 0.15s ease;
  }

  .mob-tab.active {
    color: var(--accent);
    background: var(--accent-soft);
  }

  .mob-tab-icon-wrap {
    position: relative;
    display: grid;
    place-items: center;
    width: 24px;
    height: 22px;
  }

  .mob-badge {
    position: absolute;
    top: -4px;
    right: -10px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: var(--radius-full);
    font-size: 9.5px;
    font-weight: 750;
    color: #ffffff;
    display: grid;
    place-items: center;
    line-height: 1;
    border: 1.5px solid #ffffff;
  }

  .mob-tab-label {
    font-size: 10px;
    font-weight: 650;
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
}
</style>
