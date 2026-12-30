/**
 * Hands the game's realtime connections to the relay Worker (relay/), so the
 * page only ever talks to colton.ink and the content security policy can stay
 * strict. SNACKBOX_RELAY is a service binding set in the Pages project settings.
 */
export const onRequest = ({ request, env }) =>
  env.SNACKBOX_RELAY
    ? env.SNACKBOX_RELAY.fetch(request)
    : new Response("The SNACKBOX_RELAY binding is missing. See src/snackbox/README.md.", { status: 503 });
