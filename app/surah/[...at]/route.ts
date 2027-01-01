/* A link to a surah, opened where the app is not installed: the home page, which says what Durus is. */
export function GET(request: Request) {
  return Response.redirect(new URL("/", request.url), 307);
}
