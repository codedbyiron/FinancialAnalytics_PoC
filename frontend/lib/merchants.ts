export function formatMerchantName(merchantKey: string) {
  return merchantKey
    .toLowerCase()
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
