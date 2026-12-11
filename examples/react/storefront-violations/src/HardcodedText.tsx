// expect: localization/no-hardcoded-jsx-text
export function EmptyCart() {
  return (
    <section>
      <h2>Your cart is empty</h2>
      <input placeholder="Search products" />
    </section>
  );
}
