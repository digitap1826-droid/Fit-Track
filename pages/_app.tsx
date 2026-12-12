import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/700-italic.css";
import "../style.css";
import type { AppProps } from "next/app";
export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
