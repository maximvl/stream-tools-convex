<script lang="ts">
  import { getChatStore } from '$lib/context'
  import { untrack } from 'svelte'
  import * as Dialog from '../ui/dialog'
  import ConnectionEdit from './ConnectionEdit.svelte'
  import { Button } from '$lib/components/ui/button'
  import { Separator } from '$lib/components/ui/separator'
  import { Plus } from '@lucide/svelte'
  import { connToKey } from '$lib/stores/chatMessagesStore.svelte'
  import ServerIcon from '../common/ServerIcon.svelte'
  import { cn } from '$lib/utils'
  import { AuthStore } from '$lib/stores/authStore.svelte'
  import AuthChannel from '../auth/AuthChannel.svelte'

  // The surrounding page can theme just the trigger without forking the
  // dialog contents (e.g. the loto page skins its left rail).
  // `authStore` is optional: pages that gate backend writes on auth (loto)
  // pass theirs so there is one AuthChannel subscription per channel; every
  // other page gets a private store.
  let {
    triggerClass = 'bg-card2',
    authStore: providedAuthStore,
  }: { triggerClass?: string; authStore?: AuthStore } = $props()

  const store = getChatStore()
  // Created unconditionally because `useConvexClient` must be read during
  // component init; the private store stays idle when a page passes its own.
  const ownAuthStore = new AuthStore()
  const authStore = $derived(providedAuthStore ?? ownAuthStore)

  let open = $state(false)
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | null = null

  let localConnections = $state<typeof store.connections.value>(store.connections.value)

  // Keep the auth registry in sync with the persisted connection list. Runs
  // while the dialog is closed too, so the trigger and the per-row badges
  // show confirmation state before the first open.
  $effect(() => {
    const connections = store.connections.value
    untrack(() => {
      authStore.connections.length = 0
      connections.forEach((c) => authStore.add(c))
    })
  })

  $effect(() => {
    if (open) {
      localConnections = store.connections.value
    } else {
      untrack(() => {
        const filtered = localConnections.filter((c) => c.channel.trim() !== '')
        store.updateConnections(filtered)
      })
    }
  })

  // On open, run one confirm attempt for channels that already hold a code
  // (the streamer may have pasted it and reopened the dialog).
  $effect(() => {
    if (open) {
      untrack(() => {
        for (const key of authStore.connections) {
          const conn = authStore.connectionInfo[key]
          if (conn && !conn.authenticated && conn.authKey) {
            authStore.confirmAuth(key, 1)
          }
        }
      })
    }
  })

  function addLocalConnection() {
    localConnections.push({
      server: 'twitch',
      channel: '',
    })
  }

  function removeLocalConnection(index: number) {
    localConnections = localConnections.filter((_, i) => i !== index)
  }

  const activeConnections = $derived(store.connections.value.filter((c) => c.channel.trim() !== ''))

  // Trigger state fails closed: a connection without mirrored auth info yet
  // reads as unconfirmed, matching `LotoStore.isChannelAuthed`.
  const activeUnconfirmed = $derived(
    activeConnections.filter((c) => !authStore.connectionInfo[connToKey(c)]?.authenticated),
  )
  const allActiveConfirmed = $derived(
    activeConnections.length > 0 && activeUnconfirmed.length === 0,
  )

  const unauthedKeys = $derived(
    authStore.connections.filter((key) => !authStore.connectionInfo[key]?.authenticated),
  )
  const authedKeys = $derived(
    authStore.connections.filter((key) => authStore.connectionInfo[key]?.authenticated),
  )
  const allConfirmed = $derived(authStore.connections.length > 0 && unauthedKeys.length === 0)

  // Backend issues one shared code per browser session (see api.auth.check),
  // so the first available key represents all unauthed channels.
  const sharedKey = $derived(
    unauthedKeys
      .map((key) => authStore.connectionInfo[key]?.authKey)
      .find((k): k is string => !!k) ?? null,
  )
  const isBusy = $derived(
    unauthedKeys.some((key) => {
      const c = authStore.connectionInfo[key]
      return c?.isChecking || c?.isConfirming
    }),
  )

  async function copyCode() {
    if (!sharedKey) return
    await navigator.clipboard.writeText(`+мой ${sharedKey}`)
    copied = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied = false
    }, 2000)
    for (const key of unauthedKeys) {
      authStore.confirmAuth(key)
    }
  }
</script>

<!-- Reactive per-connection auth subscriptions (no UI). -->
{#each authStore.connections as key (key)}
  <AuthChannel {authStore} connKey={key} />
{/each}

<Dialog.Root bind:open>
  <Dialog.Trigger>
    <div class={cn('w-full rounded-lg', triggerClass)}>
      <Button variant="outline" class="flex h-auto w-full flex-col px-3 py-1.5">
        <div class="font-medium">Подключение чатов</div>
        <div class="mt-1 flex flex-wrap justify-center gap-1.5">
          {#each activeConnections as connection (connToKey(connection))}
            {@const key = connToKey(connection)}
            {@const unconfirmed = !authStore.connectionInfo[key]?.authenticated}
            <span class={cn('inline-flex rounded-sm', unconfirmed && 'ring-1 ring-red-500/60')}>
              <ServerIcon
                server={connection.server}
                channel={connection.channel}
                status={store.connectionsStatuses[key] ?? 'disconnected'}
                class="h-6 w-6"
              />
            </span>
          {/each}
        </div>
        {#if activeConnections.length > 0}
          <div
            class="mt-0.5 text-xs font-semibold {allActiveConfirmed
              ? 'text-green-500'
              : 'text-red-400'}"
          >
            {allActiveConfirmed ? 'Подтверждено ✓' : 'Нужно подтверждение'}
          </div>
        {/if}
      </Button>
    </div>
  </Dialog.Trigger>
  <Dialog.Content class="bg-card2 max-h-[90dvh] overflow-y-auto">
    <Dialog.Header class="text-xl">Подключение чатов</Dialog.Header>
    <div class="flex flex-col gap-4">
      <p class="text-sm text-muted-foreground">
        Добавь каналы, в чатах которых работают игры. Для сохранения истории подтверди владение
        каждым каналом.
      </p>
      <div class="flex flex-col gap-2">
        {#each localConnections as _, i (i)}
          <ConnectionEdit
            bind:connection={localConnections[i]}
            {authStore}
            onRemove={() => removeLocalConnection(i)}
          />
        {/each}
        {#if localConnections.length === 0}
          <div class="rounded-xl border bg-card p-3 text-center text-sm text-muted-foreground">
            Нет подключённых каналов
          </div>
        {/if}
      </div>
      <Button variant="outline" size="sm" onclick={addLocalConnection}>
        <Plus class="mr-2" />
        Добавить канал
      </Button>
      <Separator />
      {#if authStore.connections.length === 0}
        <p class="text-sm text-muted-foreground">
          Добавь канал, чтобы подтвердить аккаунт и сохранять историю.
        </p>
      {:else if allConfirmed}
        <div
          class="rounded-xl border border-green-500/50 bg-green-500/10 p-3 text-center font-semibold text-green-500"
        >
          Все каналы подтверждены ✓
        </div>
      {:else}
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-3">
            <span class="font-medium">Подтверждение аккаунтов</span>
            <span class="text-sm text-muted-foreground">
              {authedKeys.length} из {authStore.connections.length}
            </span>
          </div>
          {#if sharedKey}
            <Button class="h-fit w-full py-3 text-base whitespace-normal" onclick={copyCode}>
              {#if copied}
                Скопировано!
              {:else}
                <span class="inline-flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5">
                  <span>Скопировать код подтверждения</span>
                  <span class="font-mono leading-none font-bold">+мой {sharedKey}</span>
                </span>
              {/if}
            </Button>
          {:else if isBusy}
            <div class="rounded-xl border bg-card p-3 text-center text-sm text-muted-foreground">
              Генерация кода…
            </div>
          {:else}
            <div class="rounded-xl border bg-card p-3 text-center text-sm text-muted-foreground">
              —
            </div>
          {/if}
          <div>
            <div class="text-sm font-medium">Как это работает:</div>
            <ol class="mt-2 ml-6 list-outside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>Скопируй код</li>
              <li>Отправь его в каждый неподтверждённый чат</li>
              <li>Система видит в чате, что код отправлен именно владельцем канала</li>
              <li>Сессии пользователя становятся подтверждёнными и сохраняется история</li>
            </ol>
          </div>
        </div>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>
