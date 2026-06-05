<script lang="ts">
  import '../app.css';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { onMount } from 'svelte';
  import { sessionId } from '$lib/stores';
  import { page } from '$app/stores';
  import CopyNotification from '$lib/components/CopyNotification.svelte';

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 30,           // 30 seconds
        gcTime: 1000 * 60 * 5,         // 5 minutes cache
        retry: 1,
        refetchOnWindowFocus: false
      }
    }
  });

  onMount(() => {
    // Init session
    const sid = sessionStorage.getItem('fake-info-session');
    if (sid) sessionId.set(sid);
  });
</script>

<QueryClientProvider client={queryClient}>
  <div class="min-h-screen flex flex-col relative overflow-x-hidden">
    <!-- Ambient background glow -->
    <div class="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      <div class="absolute -top-1/4 left-1/4 w-[600px] h-[600px] rounded-full opacity-[0.06]"
           style="background: radial-gradient(circle, hsl(186,100%,50%) 0%, transparent 70%); filter: blur(80px);" />
      <div class="absolute top-1/2 -right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.04]"
           style="background: radial-gradient(circle, hsl(326,100%,50%) 0%, transparent 70%); filter: blur(100px);" />
      <div class="absolute -bottom-1/4 left-1/3 w-[400px] h-[400px] rounded-full opacity-[0.04]"
           style="background: radial-gradient(circle, hsl(116,100%,53%) 0%, transparent 70%); filter: blur(90px);" />
    </div>

    <!-- Main content -->
    <div class="relative z-10 flex flex-col min-h-screen">
      <slot />
    </div>

    <CopyNotification />
  </div>
</QueryClientProvider>
