import { unstable_rethrow } from "next/navigation";
import { SIGNED_OUT_ERROR, isSignedOut } from "@/lib/signedOut";

// Runs a server action from a client component. When the connection fails, it
// returns `errorMessage` like any other error of the action. A request also fails when the
// user has been signed out, and then the result has `isSignedOut` and another message.
export async function callAction(action, errorMessage) {
  try {
    return await action();
  } catch (error) {
    // Being sent to the login page also arrives here as an error.
    unstable_rethrow(error);

    return (await isSignedOut())
      ? { error: SIGNED_OUT_ERROR, isSignedOut: true }
      : { error: errorMessage };
  }
}
