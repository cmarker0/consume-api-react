import { msalInstance } from "./instance";

/**
 * A wrapper for the global fetch function, which acquires and injects a token if the resource requires it.
 *
 * @param url The url of the resource you want to fetch.
 * @param init An object containing any custom settings that you want to apply to the request.
 * @returns A Promise that resolves to a Response object.
 * @see https://developer.mozilla.org/en-US/docs/Web/API/fetch
 * @see https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/acquire-token.md
 */
export async function authorizedFetch(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const scopes: string[] = [];
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.startsWith("https://graph.microsoft.com/")) {
    scopes.push("User.Read");
  } else if (lowerUrl.startsWith("http://localhost:5000")) {
    scopes.push(
      "api://6cfc9096-45ba-45d1-ab2c-978413cd195b/user_impersonation",
    );
  }

  let requestInit = init;

  if (scopes.length > 0) {
    const token = await msalInstance.acquireTokenSilent({ scopes });

    requestInit = {
      ...init,
      headers: {
        ...init?.headers,
        Authorization: `Bearer ${token.accessToken}`,
      },
    };
  }

  return await fetch(url, requestInit);
}
