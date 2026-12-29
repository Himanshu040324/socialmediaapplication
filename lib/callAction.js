import { unstable_rethrow } from "next/navigation";

// Runs a server action from a client component. When the connection fails, it
// returns `errorMessage` like any other error of the action.
export async function callAction(action, errorMessage) {
  try {
    return await action();
  } catch (error) {
    // Being sent to the login page also arrives here as an error.
    unstable_rethrow(error);
    return { error: errorMessage };
  }
}
