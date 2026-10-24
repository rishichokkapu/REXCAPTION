import { toast } from "sonner";
import { ServiceNotConnectedError } from "./caption-service";

/** Calls a service method and surfaces "not connected" or errors as a toast. */
export async function runService<T>(call: () => Promise<T>): Promise<T | undefined> {
  try {
    return await call();
  } catch (err) {
    if (err instanceof ServiceNotConnectedError) {
      toast.info("Not connected yet", { description: err.message });
    } else {
      toast.error("Something went wrong", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    }
    return undefined;
  }
}
