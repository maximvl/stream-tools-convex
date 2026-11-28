<script lang="ts">
  import type { ChatConnection } from '$lib/types'
  import type { AuthStore } from '$lib/stores/authStore.svelte'
  import { getChatStore } from '$lib/context'
  import { connToKey } from '$lib/stores/chatMessagesStore.svelte'
  import { Button } from '$lib/components/ui/button'
  import { Trash2 } from '@lucide/svelte'
  import Input from '../ui/input/input.svelte'
  import * as Select from '../ui/select'

  type Props = {
    connection: ChatConnection
    onRemove?: () => void
    /** When provided, the row shows this channel's confirmation state. */
    authStore?: AuthStore
  }

  let { connection = $bindable(), onRemove, authStore }: Props = $props()
  const store = getChatStore()

  const connections = [
    { value: 'twitch', label: 'twitch.tv' },
    { value: 'kick', label: 'kick.com' },
    { value: 'vkvideo', label: 'vkvideo.ru' },
    { value: 'wtv', label: 'w.tv' },
  ]

  const triggerContent = $derived(
    connections.find((f) => f.value === connection.server)?.label ?? 'Сервер',
  )

  // Local edits are persisted only when the dialog closes, so an edited
  // channel may not have auth info yet — the badge stays muted until then.
  const auth = $derived(
    authStore && connection.channel.trim() !== ''
      ? authStore.connectionInfo[connToKey(connection)]
      : undefined,
  )
</script>

<div class="align-center flex items-center gap-1">
  <Select.Root type="single" bind:value={connection.server}>
    <Select.Trigger>{triggerContent}</Select.Trigger>
    <Select.Content>
      <Select.Group>
        <Select.Item value="twitch">twitch.tv</Select.Item>
        <Select.Item value="kick">kick.com</Select.Item>
        <Select.Item value="vkvideo">vkvideo.ru</Select.Item>
        <Select.Item value="wtv">w.tv</Select.Item>
      </Select.Group>
    </Select.Content>
  </Select.Root>
  <div>/</div>
  <Input
    value={connection.channel}
    onchange={(e) => (connection.channel = (e.target as HTMLInputElement).value)}
  />
  {#if authStore}
    <div class="shrink-0 text-right text-xs whitespace-nowrap">
      {#if auth?.isChecking || auth?.isConfirming}
        <span class="text-muted-foreground">Проверка…</span>
      {:else if auth?.authenticated}
        <span class="font-semibold text-green-500">Подтверждён</span>
      {:else if auth}
        <span class="font-semibold text-red-500">Не подтверждён</span>
      {:else}
        <span class="text-muted-foreground">—</span>
      {/if}
    </div>
  {/if}
  <Button
    variant="ghost"
    size="icon"
    class="text-destructive hover:bg-destructive/10 hover:text-destructive"
    onclick={() => (onRemove ? onRemove() : store.removeConnection(connection))}
  >
    <Trash2 />
  </Button>
</div>
