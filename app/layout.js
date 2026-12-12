import "./globals.css";

export const metadata = {
  title: "Gestionale Ottici",
  description: "Gestione clienti e richiami per negozi di ottica",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
