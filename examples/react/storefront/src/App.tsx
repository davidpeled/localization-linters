import "./i18n/i18n";
import { CartSummary } from "./components/CartSummary";
import { Header } from "./components/Header";

const lines = [
  { name: "Notebook", imageUrl: "/notebook.png", priceCents: 1250 },
  { name: "Pen", imageUrl: "/pen.png", priceCents: 300 },
];

export function App() {
  return (
    <>
      <Header cartCount={lines.length} />
      <main>
        <CartSummary lines={lines} placedAt={new Date()} />
      </main>
    </>
  );
}
