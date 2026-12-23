<script setup lang="ts">
const { toasts, dismiss } = useToasts()
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast-item"
          :class="`toast-${toast.type}`"
        >
          <span class="toast-indicator" aria-hidden="true" />
          <div class="toast-content">
            <strong>{{ toast.title }}</strong>
            <p v-if="toast.description">{{ toast.description }}</p>
          </div>
          <button
            type="button"
            class="toast-close"
            aria-label="Закрыть уведомление"
            @click="dismiss(toast.id)"
          >
            ×
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 120;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(360px, calc(100vw - 32px));
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.toast-indicator {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.toast-success .toast-indicator {
  background: var(--fresh);
}

.toast-error .toast-indicator {
  background: var(--danger);
}

.toast-warning .toast-indicator {
  background: var(--warn);
}

.toast-info .toast-indicator {
  background: var(--accent);
}

.toast-content {
  flex: 1;
  min-width: 0;
}

.toast-content strong {
  display: block;
  font-size: 13px;
  font-weight: 650;
}

.toast-content p {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.toast-close {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1;
  padding: 0 2px;
}

.toast-close:hover {
  color: var(--text);
}

@media (max-width: 680px) {
  .toast-stack {
    left: 12px;
    right: 12px;
    width: auto;
    bottom: calc(var(--bottom-nav-h) + var(--safe-bottom) + 12px);
  }
}
</style>
