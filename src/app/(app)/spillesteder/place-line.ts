/** "Street, 1234 Town" without repeating the town when the address already has it. */
export const placeLine = (v: { address: string | null; city: string | null }) =>
  v.address && v.city && v.address.includes(v.city) ? v.address : [v.address, v.city].filter(Boolean).join(", ");

