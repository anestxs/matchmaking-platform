import { Glow } from '@/components/ui/glow';
import { Loader } from '@/components/ui/loader';

export function SettingsLoading() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden">
      <Glow />
      <Loader size={40} label="Checking your session" className="relative mt-40 self-center" />
    </main>
  );
}
