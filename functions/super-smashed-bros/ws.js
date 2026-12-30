/**
 * Hands the game's realtime connections to the relay Worker (relay/), so the
 * page only ever talks to colton.ink and the content security policy can stay
 * strict. SMASH_RELAY is a service binding set in the Pages project settings.
 */
export const onRequest = ({ request, env }) =>
  env.SMASH_RELAY
    ? env.SMASH_RELAY.fetch(request)
    : new Response("The SMASH_RELAY binding is missing. See src/smash/README.md.", { status: 503 });
