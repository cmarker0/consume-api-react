import * as Sentry from "@sentry/react";
import { createBrowserRouter } from "react-router";
import ErrorPage from "./components/ErrorPage";
import RootLayout from "./components/RootLayout";
import Home from "./routes/Home";
import Profile from "./routes/Profile";
import Step1 from "./routes/Step1";
import Step2 from "./routes/Step2";
import Step3 from "./routes/Step3";

// https://docs.sentry.io/platforms/javascript/guides/react/features/react-router/v7/#usage-with-createbrowserrouter-or-creatememoryrouter
const sentryCreateBrowserRouter =
  Sentry.wrapCreateBrowserRouterV7(createBrowserRouter);

// https://reactrouter.com/start/data/routing
export const router = sentryCreateBrowserRouter([
  {
    Component: RootLayout,
    ErrorBoundary: ErrorPage,
    children: [
      {
        index: true,
        Component: Home,
      },
      {
        path: "profile",
        Component: Profile,
      },
      {
        path: "step1",
        Component: Step1,
      },
      {
        path: "step2",
        Component: Step2,
      },
      {
        path: "step3",
        Component: Step3,
      },
    ],
  },
]);
