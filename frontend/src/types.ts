export type Product = {
  id: number;
  name: string;
  price: number;
  color: string;
  description: string;
  sizes: number[];
};

export type OrderResult = {
  orderId: number;
  productName: string;
  size: number;
  quantity: number;
  total: number;
  customerName: string;
};
