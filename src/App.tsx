import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { queryClient } from "./lib/queryClient";
import { AppRouter } from "./routes.jsx";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <>
        <AppRouter />
        <Toaster position="top-center" richColors dir="rtl" />
      </>
    </QueryClientProvider>
  );
}
