// Runs before every test file (see "test" in package.json).
import { registerHooks } from "node:module";

const project = new URL("../../", import.meta.url);

// The app writes imports as "@/lib/votes" and "next/server", without the ending of the
// file. Next.js understands that, but Node needs some help.
registerHooks({
  resolve(name, context, nextResolve) {
    if (name.startsWith("@/")) {
      const { href } = new URL(`${name.slice(2)}.js`, project);
      return { ...nextResolve(href, context), format: "module" };
    }

    try {
      return nextResolve(name, context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return nextResolve(`${name}.js`, context);
    }
  },
});

// Tests never use the internet, so they can't reach a real project by mistake either.
globalThis.fetch = async (address) => {
  throw new Error(`A test tried to open ${address}`);
};
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.invalid";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY = "not-a-real-key";
