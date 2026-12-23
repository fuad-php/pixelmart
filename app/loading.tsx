import { PixelLoader } from "@/components/ui/skeleton";

/** Root loading fallback while a route segment streams in. */
export default function RootLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-paper">
      <PixelLoader label="Loading PixelMart" />
    </div>
  );
}
