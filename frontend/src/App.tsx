import Site from './Site';
import { Toaster } from './components/ui/sonner';

// The portfolio opens straight into the world — no boot screen.
// The Vista boot screen belongs to the computer (World 2).
export default function App() {
  return (
    <>
      <Site />
      <Toaster position="bottom-center" theme="light" />
    </>
  );
}