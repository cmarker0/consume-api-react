---
theme: default
colorSchema: dark
title: Autorisasjon og TanStack Query
highlighter: shiki
drawings:
  persist: false
mdc: true
fonts:
  sans: JetBrains Mono
  mono: JetBrains Mono
---

# Autorisasjon og TanStack Query

Christian Marker<br/>
Lead Software Developer<br/>
Digital Telco

---
layout: default
---

# Hva skal vi lære i dag?

- 🔐 **Autorisasjon** – Hvordan fungerer innlogging i appen?
- 🏗️ **MSAL** – Microsoft Authentication Library
- 🔑 **Token** – Hva er det og hvordan brukes det?
- 📡 **TanStack Query** – Datahenting i React
- 🔍 **useQuery** – Hente data fra API
- ✏️ **useMutation** – Opprette, oppdatere og slette data

---
layout: center
---

# Del 1: Autorisasjon

Hvem er du, og hva har du lov til?

---
layout: default
---

# Hva er autorisasjon?

**Autentisering** bekrefter hvem du er. **Autorisasjon** avgjør hva du har lov til.

<div class="mt-6 grid grid-cols-2 gap-6">

<div>

🔐 **Autentisering**

"Er du den du sier du er?"

Brukernavn + passord, BankID, Windows Hello

</div>

<div>

✅ **Autorisasjon**

"Hva har du lov til?"

Lese data, opprette innlegg, slette andres kommentarer

</div>

</div>

---
layout: default
---

# Typiske verdier i autentisering og autorisasjon

<div class="mt-4 grid grid-cols-2 gap-6">

<div>

🎭 **Roller (Roles)**

Hvem du er i systemet:

- `Admin`
- `Editor`
- `Viewer`
- `GlobalAdmin`
- `BillingReader`

</div>

<div>

🔑 **Scopes**

Hva appen har tilgang til:

- `User.Read`
- `Mail.Send`
- `Files.ReadWrite`
- `api://min-app/user_impersonation`

</div>

</div>

<div class="mt-4 info-block yellow">

💡 Roller styrer hvem som ser hva i UI-et. Scopes styrer hvilke API-endepunkt appen kan kalle på vegne av brukeren.

</div>

---
layout: default
---

# Microsoft Entra ID (Azure AD)

Appen bruker **Microsoft Entra ID** for innlogging via MSAL.

<div class="mt-6">

**Flyten ser slik ut:**

1. Bruker klikker "Logg inn"
2. Videresendes til Microsofts innloggingsside
3. Microsoft utsteder et **access token**
4. Appen bruker tokenet til å kalle API-et

</div>

<div class="info-block blue">

💡 Tokenet er en signert streng som beviser at du er logget inn. API-et stoler på Microsoft, og godtar tokenet.

</div>

---
layout: default
---

# MSAL-konfigurasjon

```ts {lines: true, at: 1}
// src/auth/config.ts
export const msalConfig: Configuration = {
  auth: {
    clientId: import.meta.env.VITE_ENTRA_CLIENT_ID,
    authority: import.meta.env.VITE_ENTRA_AUTHORITY,
    redirectUri: `${window.location.origin}/redirect`,
  },
};

export const loginRequest: RedirectRequest = {
  scopes: ["User.Read"],
  loginHint: localStorage?.getItem(LOGIN_HINT_KEY) ?? undefined,
};
```

<div class="mt-4 info-block yellow">

⚙️ `clientId` og `authority` hentes fra `.env`-filen og identifiserer appen i Entra ID.

</div>

---
layout: default
---

# MSAL-instansen

```ts {lines: true, at: 1}
// src/auth/instance.ts
export const msalInstance = new PublicClientApplication(msalConfig);

msalInstance.addEventCallback((message) => {
  if (message.eventType === EventType.ACQUIRE_TOKEN_SUCCESS) {
    const result = message.payload as AuthenticationResult;
    if (!result.account) return;

    // Sett aktiv bruker etter vellykket innlogging
    msalInstance.setActiveAccount(result.account);

    // Lagre login hint for neste gang
    localStorage.setItem(
      LOGIN_HINT_KEY,
      result.account.loginHint ?? result.account.username,
    );
  }
});
```

---
layout: default
---

# authorizedFetch

All kommunikasjon med API-et går gjennom `authorizedFetch`:

```ts {|3-9|11-17} {lines: true, at: 1}
// src/auth/authorizedFetch.ts
export async function authorizedFetch(url: string, init?: RequestInit): Promise<Response> {
  const scopes: string[] = [];

  if (url.startsWith("https://graph.microsoft.com")) {
    scopes.push("User.Read");
  } else if (url.startsWith("http://localhost:5000")) {
    scopes.push("api://6cfc9096.../user_impersonation");
  }

  if (scopes.length > 0) {
    const token = await msalInstance.acquireTokenSilent({ scopes });
    init = {
      ...init,
      headers: { ...init?.headers, Authorization: `Bearer ${token.accessToken}` },
    };
  }

  return fetch(url, init);
}
```

---
layout: default
---

# Hva er en JWT?

En JWT (JSON Web Token) består av tre Base64-kodede deler separert med `.`

<div class="mt-4">

`eyJhbGci...` **.** `eyJzdWIi...` **.** `SflKxwRJ...`

Header **.** Payload **.** Signatur

</div>

<div class="mt-4 grid grid-cols-3 gap-4">

<div style="margin-top: 0">

**Header**

```json {lines: true, at: 1}
{
  "alg": "RS256",
  "typ": "JWT"
}
```

</div>

<div style="margin-top: 0">

**Payload**

```json {lines: true, at: 1}
{
  "name": "Christian Marker / Intility AS",
  "preferred_username": "christian.marker@intility.no",
  "roles": ["Api.Customer.Admin"],
  "scp": "User.Impersonation",
  "tid": "9b5ff18e-53c0-45a2-8bc2-9c0c8f60b2c6",
  "oid": "01521ee5-ab19-457f-9dd8-aff97611adaf",
  "exp": 1774389280
}
```

</div>

<div style="margin-top: 0">

**Signatur**

Verifiserer at tokenet ikke er manipulert. 

Kun serveren kan validere den.

</div>

</div>

---
layout: default
---

# Hva skjer under panseret?

<div class="grid grid-cols-2 gap-6 mt-4">

<div>

**Uten autorisasjon:**

```http {lines: true, at: 1}
GET /api/v1/Posts HTTP/1.1
Host: localhost:5000
```

`401 Unauthorized`

</div>

<div>

**Med autorisasjon:**

```http {lines: true, at: 1}
GET /api/v1/Posts HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGci...
```

`200 OK`

</div>

</div>

<div class="mt-6 info-block green">

✅ `acquireTokenSilent` henter et gyldig token fra cache, eller fornyer det automatisk i bakgrunnen.

</div>

---
layout: default
---

# Sjekk hvem som er innlogget

MSAL gir oss info om den aktive brukeren:

```ts {lines: true, at: 1}
const currentUserId = msalInstance.getActiveAccount()?.localAccountId;
const isAuthor = currentUserId === post.authorId;
```

<div class="mt-4 info-block purple">

🔒 Brukt i `PostCard` for å deaktivere slett-knappen hvis du ikke er forfatteren. Dette er klientside-sjekk. API-et har også sin egen autorisasjonssjekk.

</div>

---
layout: default
---

# Oppgave: Konfigurer autentisering

Følg guiden på [create.intility.app/react/setup/entra-id](https://create.intility.app/react/setup/entra-id/) og sett opp innlogging i appen din.

<div class="mt-6">

📋 **Guiden dekker:**

- Registrere appen i Entra ID (BRUK client id: `40cd6949-888c-43d0-8838-f54bbbed4ac6`)
- Installere og konfigurere MSAL
- Beskytte ruter med `<MsalAuthenticationTemplate>`
- Bruke `authorizedFetch` til å kalle API-et

</div>

<div class="mt-4 info-block green">

✅ Du er ferdig når du kan logge inn og se profilen din i appen.

</div>

---
layout: center
---

# Del 2: TanStack Query

Datahenting som ikke gjør deg gal

---
layout: default
---

# Hva er TanStack Query?

TanStack Query (tidligere React Query) håndterer **server state** i React-apper.

<div class="mt-6 grid grid-cols-2 gap-6">

<div>

**Uten TanStack Query:**

- `useState` for data, loading, error
- `useEffect` for å hente data
- Manuell cache-håndtering
- Mange linjer kode

</div>

<div>

**Med TanStack Query:**

- Ett hook erstatter alt
- Automatisk caching
- Automatisk refetch
- Loading og error innebygd

</div>

</div>

---
layout: default
---

# useQuery: Hente data

`useQuery` brukes til å hente data fra API-et:

```ts {lines: true, at: 1}
// src/routes/Step3.tsx
const usePosts = () => {
  return useQuery({
    queryKey: ["posts"],
    queryFn: (): Promise<Post[]> =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "GET",
      }).then((res) => res.json()),
  });
};
```

<div class="mt-4 info-block blue">

🔑 `queryKey` er cachen sin nøkkel. Samme nøkkel = samme cache. Brukes også til å invalidere data etter mutasjoner.

</div>

---
layout: default
---

# useQuery: Bruke resultatet

```tsx {lines: true, at: 1}
export default function Step3() {
  const postsQuery = usePosts();

  return (
    <Grid gap={32}>
      {postsQuery.isPending && (
        <p>
          <Icon.Spinner marginRight />
          Laster innlegg...
        </p>
      )}

      {postsQuery.isError && (
        <p>Feil: {postsQuery.error.message}</p>
      )}

      {postsQuery.data?.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </Grid>
  );
}
```

---
layout: default
---

# Tilstandene til useQuery

<div class="mt-4">

| Tilstand     | Beskrivelse                               |
| ------------ | ----------------------------------------- |
| `isPending`  | Ingen data ennå, forespørsel pågår        |
| `isError`    | Noe gikk galt, `error` inneholder feilen  |
| `isSuccess`  | Data er tilgjengelig i `data`             |
| `isFetching` | Refetcher i bakgrunnen (har data fra før) |

</div>

<div class="mt-6 info-block yellow">

💡 `isPending` er sant første gang. `isFetching` kan være sant selv om du allerede har data, f.eks. ved automatisk refetch.

</div>

---
layout: center
---

# useMutation

Opprette, oppdatere og slette data

---
layout: default
---

# useMutation: Opprette et innlegg

```ts {|4-10|3,11} {lines: true, at: 1}
// src/routes/Step3.tsx
const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; content: string }) =>
      authorizedFetch("http://localhost:5000/api/v1/Posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
};
```

<div class="mt-4 info-block green">

🔄 `onSuccess` kaller `invalidateQueries` med `["posts"]`. Dette tvinger `usePosts` til å hente data på nytt.

</div>

---
layout: default
---

# useMutation: Slette et innlegg

```ts {|4-9|3,10} {lines: true, at: 1}
// src/routes/Step3.tsx
const useDeletePost = (postId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      authorizedFetch(
        `http://localhost:5000/api/v1/Posts/${postId}`,
        { method: "DELETE" },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
};
```

---
layout: default
---

# useMutation: Legge til kommentar

```ts {|4-13|3,14} {lines: true, at: 1}
// src/routes/Step3.tsx
const useCreateComment = (postId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) =>
      authorizedFetch(
        `http://localhost:5000/api/v1/Posts/${postId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      ).then((res) => res.json()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts"] }),
  });
};
```

---
layout: default
class: text-sm
---

# Bruke useMutation i en komponent

```tsx {|3-4|5|7-12|9|10|14-18} {lines: true, at: 1}
// src/routes/Step3.tsx
const NewPostForm = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const createPost = useCreatePost();

  const handleSubmit = () => {
    createPost.mutate(
      { title, content },
      { onSuccess: () => { setTitle(""); setContent(""); } },
    );
  };

  return (
    <Button onClick={handleSubmit} >
      Opprett innlegg
    </Button>
  );
};
```

---
layout: default
---

# Tilstandene til useMutation

<div class="mt-4">

| Tilstand    | Beskrivelse       |
| ----------- | ----------------- |
| `isPending` | Mutasjonen kjører |
| `isSuccess` | Mutasjonen lyktes |
| `isError`   | Noe gikk galt     |
| `isIdle`    | Ikke startet ennå |

</div>

<div class="mt-6 info-block blue">

💡 Bruk `isPending` til å vise en spinner eller deaktivere knapper mens forespørselen pågår. I `AddCommentForm` brukes `state={createComment.isPending ? "inactive" : "default"}` på `Button`-komponenten.

</div>

---
layout: default
---

# Sammenheng: Query og Mutation

```
useQuery(["posts"])          useMutation
      |                           |
      | henter data               | endrer data
      v                           v
  [ posts ]  <----- invalidateQueries(["posts"]) -----
```

<div class="mt-6 grid grid-cols-2 gap-6">

<div>

**useQuery**

- Leser data
- Automatisk caching
- Refetcher ved behov

</div>

<div>

**useMutation**

- Skriver data (POST, PUT, DELETE)
- Kaller invalidateQueries etter suksess
- Oppdaterer UI automatisk

</div>

</div>

---
layout: center
---

# Oppsummering

---
layout: default
---

# Det vi har sett i dag

<div class="mt-6">

🔐 **Autorisasjon med MSAL**
- `msalConfig` setter opp klienten mot Entra ID
- `msalInstance` håndterer innlogging og token
- `authorizedFetch` henter og injiserer Bearer-token automatisk

</div>

<div class="mt-4">

📡 **TanStack Query**
- `useQuery` henter og cacher data fra API
- `useMutation` sender endringer til API
- `invalidateQueries` synkroniserer UI etter endringer

</div>

<div class="mt-6 info-block green">

✅ Disse to mønstrene dekker det meste du trenger for å bygge en React-app som snakker med et autentisert API.

</div>

---
layout: default
---

# Oppgave: Hent innlogget bruker

Bruk TanStack Query til å hente informasjon om den innloggede brukeren fra Microsoft Graph.

<div class="mt-4">

**Kom i gang:**

1. Sett opp TanStack Query i appen: [create.intility.app/react/data-fetching](https://create.intility.app/react/data-fetching)
2. Bruk `authorizedFetch` til å kalle endepunktet.
   - `GET https://graph.microsoft.com/v1.0/me`
3. Vis en hilsen til innlogget bruker i appen.

</div>

```tsx {lines: true, at: 1}
const { data } = useQuery({...});
return ( <div> <p>Hei, {data?.displayName} 🎉</p> </div> );
```

---
layout: center
---

# Resten av dagen

<div class="mt-6">

🍽️ **Lunsj** kl. 11:00-12:00

</div>

<div class="mt-4">

💻 **Kodeverksted** resten av dagen

Jobb videre med appen og bruk det du har lært i dag.

</div>
