const MAX_PRICE_DIGITS = 10; // price column is Decimal(12, 2)

/**
 * Reads a number input that is displayed with thousands separators and returns the
 * raw digits. After React re-renders the formatted value, the caret is restored to
 * sit after the same digit, so editing mid-number doesn't jump the caret to the end.
 */
export function digitsWithCommasKeepingCaret(input: HTMLInputElement, maxDigits = MAX_PRICE_DIGITS): string {
  const caret = input.selectionStart ?? input.value.length;
  const digits = input.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, maxDigits);
  const typedBeforeCaret = input.value.slice(0, caret).replace(/\D/g, "").replace(/^0+/, "").length;
  const digitsBeforeCaret = Math.min(typedBeforeCaret, digits.length);

  requestAnimationFrame(() => {
    let pos = 0;
    for (let seen = 0; pos < input.value.length && seen < digitsBeforeCaret; pos++) {
      if (/\d/.test(input.value[pos])) seen++;
    }
    input.setSelectionRange(pos, pos);
  });

  return digits;
}
