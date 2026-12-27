import { sources } from "../providers.js";

const load = sources(process.env);

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return new Response("Method not allowed", {
        status: 405
      });
    }

    return Response.json(await load(), {
      headers: {
        "Cache-Control": "no-store"
      }
    });
  }
};
