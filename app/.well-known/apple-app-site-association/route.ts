/*
  Tells iPhones that Durus opens links to durus.space/surah/... itself
  (from the January 2027 build). Apple reads this file without signing in. A
  page is opened in the app only if it is listed here.
*/
export const dynamic = "force-static";

export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: ["YS28KD4BC4.com.elysiumventures.durus"], components: [{ "/": "/surah/*" }] }],
    },
  });
}
