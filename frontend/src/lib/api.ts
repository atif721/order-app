import type { Product } from "@/types";

const BASE_URL = `${import.meta.env.VITE_API_URL ?? "http://localhost:8000"}/api`;

export async function getProducts(): Promise<Product[]> {
  const res = await fetch(`${BASE_URL}/products`);
  if (!res.ok) throw new Error("Failed to load products");
  return res.json();
}
