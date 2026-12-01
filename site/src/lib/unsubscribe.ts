import { BACKEND_URL, BACKEND_API_KEY } from '$app/env/private';

export async function unsubscribe(id: string) {
  const url: string = BACKEND_URL + "unsubscribe"

  const response = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ id }),
    headers: { Authorization: 'Bearer ' + BACKEND_API_KEY }
  })

  return { status: response.statusText, code: response.status }
}
