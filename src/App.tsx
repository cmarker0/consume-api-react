import { InteractionType } from "@azure/msal-browser";
import { MsalAuthenticationTemplate, MsalProvider } from "@azure/msal-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { StrictMode } from "react";
import { RouterProvider } from "react-router";
import { loginRequest } from "./auth/config";
import { msalInstance } from "./auth/instance";
import { ColorModeApplier } from "./components/ColorMode";
import { router } from "./router";

const queryClient = new QueryClient();

/**
 * Main react entry point for the app.
 */
export default function App() {
  return (
    <StrictMode>
      <ColorModeApplier>
        <MsalProvider instance={msalInstance}>
          <MsalAuthenticationTemplate
            interactionType={InteractionType.Redirect}
            authenticationRequest={loginRequest}
          >
            <QueryClientProvider client={queryClient}>
              <RouterProvider router={router} />
              <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
          </MsalAuthenticationTemplate>
        </MsalProvider>
      </ColorModeApplier>
    </StrictMode>
  );
}
