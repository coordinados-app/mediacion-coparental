import { auth } from "./firebase";

const PROD_URL = "https://southamerica-east1-mediacion-coparental.cloudfunctions.net/openaiProxy";

export async function callOpenAI({ model, messages, max_tokens, temperature }) {
  const token = await auth.currentUser?.getIdToken();
  const url = import.meta.env.DEV ? "/dev-proxy/openai" : PROD_URL;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ data: { model, messages, max_tokens, temperature } }),
  });

  if (!response.ok) throw new Error(`API error ${response.status}`);
  const json = await response.json();
  return json.result ?? json;
}
