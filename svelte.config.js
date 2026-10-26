import adapter from "@sveltejs/adapter-static";

export default {
  kit: {
    // There is no app server: the teacher's browser holds everything, and every
    // page is a plain file. `fallback` lets links like /practice#… open directly.
    adapter: adapter({ fallback: "index.html" }),
    version: { pollInterval: 5 * 60_000 },
  },
};
