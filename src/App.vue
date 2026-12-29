<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app';
import { useSessionStore } from '@/stores/session';

onLaunch(() => {
  const session = useSessionStore();
  session.hydrate();
});
</script>

<style>
@import './styles/tokens.css';

page,
body {
  background-color: var(--kmp-bg-page);
  color: var(--kmp-text-primary);
  font-family: var(--kmp-font-sans);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

view,
text,
button,
input,
textarea {
  box-sizing: border-box;
}
</style>
