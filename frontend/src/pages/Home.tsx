import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getProducts } from "@/lib/api";
import type { Product } from "@/types";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => setError("Could not load products. Is the backend running?"));
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Shoes</h1>
      <p className="mt-1 text-gray-500">Pick a pair and buy it in a few steps.</p>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <Card key={p.id} className="overflow-hidden">
            <div className="flex h-48 items-center justify-center text-7xl" style={{ backgroundColor: p.color }}>
              👟
            </div>
            <CardHeader>
              <CardTitle>{p.name}</CardTitle>
              <CardDescription>{p.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-lg font-semibold text-gray-900">BDT {p.price.toLocaleString()}</span>
              <Button onClick={() => navigate(`/buy/${p.id}`)}>Buy Now</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
