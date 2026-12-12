export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortRupiah(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(2).replace(/\.00$/, "")} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")} Jt`;
  }
  return formatRupiah(amount);
}

export function formatTanggalIndonesia(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getProposalFileHref(
  storedPath: string,
  mode: "download" | "preview" = "download"
): string {
  if (storedPath.startsWith("https://") || storedPath.startsWith("http://")) {
    const params = new URLSearchParams({ url: storedPath });
    if (mode === "preview") params.set("mode", "preview");
    return `/api/files/blob?${params.toString()}`;
  }
  const base = `/api/files/${encodeURIComponent(storedPath)}`;
  return mode === "preview" ? `${base}?mode=preview` : base;
}
