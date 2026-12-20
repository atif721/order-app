import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getProducts } from "@/lib/api";
import type { OrderResult, Product } from "@/types";

const ORDER_URL = `${import.meta.env.VITE_API_URL ?? "http://localhost:8000"}/api/orders`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Checkout() {
  const { id } = useParams();
  const productId = Number(id);

  const keyName = `order-key-${productId}`;
  const doneName = `order-done-${productId}`;

  const [product, setProduct] = useState<Product | null>(null);
  const [size, setSize] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [result, setResult] = useState<OrderResult | null>(() => {
    const saved = sessionStorage.getItem(doneName);
    return saved ? JSON.parse(saved) : null;
  });

  const isSubmittingRef = useRef(false);

  useEffect(() => {
    getProducts()
      .then((list) => {
        const found = list.find((p) => p.id === productId) ?? null;
        setProduct(found);
        if (found) setSize(found.sizes[0]);
      })
      .catch(() => setError("Could not load product. Is the backend running?"));
  }, [productId]);

  function getOrCreateKey(): string {
    let key = sessionStorage.getItem(keyName);
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem(keyName, key);
    }
    return key;
  }

  async function placeOrder(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmittingRef.current || !product || size === null) return;

    isSubmittingRef.current = true;
    setLoading(true);
    setError("");
    const key = getOrCreateKey();
    const body = { productId: product.id, size, quantity, name };

    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(ORDER_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": key,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(8000),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          sessionStorage.removeItem(keyName);
          sessionStorage.setItem(doneName, JSON.stringify(data));
          setResult(data);
          setLoading(false);
          return;
        }

        if (res.status < 500) {
          sessionStorage.removeItem(keyName);
          setError(data.error ?? "Order failed");
          setLoading(false);
          isSubmittingRef.current = false;
          return;
        }
      } catch (err) {
        console.log(err);
      }

      if (attempt < 4) await sleep(1000 * attempt);
    }

    setError("Network problem. Please press Place Order again. The same order will not be duplicated.");
    setLoading(false);
    isSubmittingRef.current = false;
  }

  function placeAnotherOrder() {
    sessionStorage.removeItem(doneName);
    sessionStorage.removeItem(keyName);
    setResult(null);
    setName("");
    setQuantity(1);
    setError("");
    isSubmittingRef.current = false;
  }

  if (!product) {
    return <p className="text-gray-600">{error || "Loading..."}</p>;
  }

  const total = product.price * quantity;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Left side*/}
      <Card>
        <div
          className="flex h-72 items-center justify-center rounded-t-xl text-8xl"
          style={{ backgroundColor: product.color }}>
          👟
        </div>
        <CardHeader>
          <CardTitle className="text-2xl">{product.name}</CardTitle>
          <CardDescription>{product.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-xl font-semibold text-gray-900">BDT {product.price.toLocaleString()}</p>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Select size</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={size === s ? "default" : "outline"}
                  onClick={() => setSize(s)}
                  disabled={!!result}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* right side*/}
      <Card>
        <CardHeader>
          <CardTitle>Place Order</CardTitle>
          <CardDescription>Enter your name to confirm the order.</CardDescription>
        </CardHeader>

        <CardContent>
          {result ?
            <div className="space-y-4">
              <p className="text-lg font-semibold text-green-700">Order placed successfully!</p>
              <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                <p>
                  Order ID: <strong>{result.orderId}</strong>
                </p>
                <p>Product: {result.productName}</p>
                <p>Size: {result.size}</p>
                <p>Quantity: {result.quantity}</p>
                <p>Total: BDT {result.total.toLocaleString()}</p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={placeAnotherOrder}>
                  Place another order
                </Button>
                <Button render={<Link to="/" />}>Continue shopping</Button>
              </div>
            </div>
          : <form onSubmit={placeOrder} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  max={5}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                />
              </div>

              <div className="flex items-center justify-between border-t pt-4">
                <span className="text-gray-600">Total</span>
                <span className="text-lg font-semibold text-gray-900">BDT {total.toLocaleString()}</span>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <Button type="submit" className="w-full" disabled={loading || !size}>
                {loading ? "Placing order..." : "Place Order"}
              </Button>
            </form>
          }
        </CardContent>
      </Card>
    </div>
  );
}
