/** Calls the API from the browser. Throws when the answer is not a success. */
export async function callApi(path: string, init?: RequestInit) {
  const response = await fetch(`/api${path}`, init)
  if (response.status === 401) {
    // The login ended, and the page sends logged-out visitors to /login.
    window.location.reload()
  }
  if (!response.ok) throw new Error(`The API answered ${response.status}`)
  return response
}
