/** Keep customer data in the request body and credentials off the browser. */
export function requestWaitlist(apiUrl, payload, fetchImpl = fetch) {
  return fetchImpl(apiUrl, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    credentials: "omit",
    body: JSON.stringify(payload),
  });
}
