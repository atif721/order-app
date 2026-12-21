import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getProducts } from "@/lib/api";
import type { Product } from "@/types";

// Placeholder cards shown while products are loading
function SkeletonCard() {
  return (
    <Card className="overflow-hidden">
    <div className="h-48 animate-pulse bg-gray-200" />
    <CardHeader>
    <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
    <div className="mt-2 h-4 w-full animate-pulse rounded bg-gray-200" />
    </CardHeader>
    <CardContent className="flex items-center justify-between">
    <div className="h-6 w-24 animate-pulse rounded bg-gray-200" />
    <div className="h-9 w-20 animate-pulse rounded bg-gray-200" />
    </CardContent>
    </Card>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function loadProducts() {
    setLoading(true);
    setError("");
    getProducts()
    .then(setProducts)
    .catch(() => setError("Could not load products. The server may be waking up. Please try again."))
    .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadProducts();
  }, []);

  return (
    <div>
    <h1 className="text-3xl font-bold text-gray-900">Shoes</h1>
    <p className="mt-1 text-gray-500">Pick a pair and buy it in a few steps.</p>

    {loading && (
      <p className="mt-4 text-sm text-gray-500">
      Loading products... The first load can take up to a minute.
      </p>
    )}

    {error && (
      <div className="mt-4 flex items-center gap-4">
      <p className="text-red-600">{error}</p>
      <Button variant="outline" onClick={loadProducts}>
      Try again
      </Button>
      </div>
    )}

    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {loading &&
      Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}

      {!loading &&
        products.map((p) => (
          <Card key={p.id} className="overflow-hidden">
          <div
          className="flex h-48 items-center justify-center text-7xl"
          style={{ backgroundColor: p.color }}
          >
          👟
          </div>
          <CardHeader>
          <CardTitle>{p.name}</CardTitle>
          <CardDescription>{p.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
          BDT {p.price.toLocaleString()}
          </span>
          <Button onClick={() => navigate(`/buy/${p.id}`)}>Buy Now</Button>
          </CardContent>
          </Card>
        ))}
        </div>
        </div>
  );
}
