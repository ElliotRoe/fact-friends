import { redirect } from "@sveltejs/kit";

// Class links from before sessions. The first class's code became the
// session code, so these still lead somewhere useful.
export function load({ params }) {
  redirect(307, `/join/${params.code}`);
}
