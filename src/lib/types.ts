export interface FRestaurant {
  uid: string;
  username: string;
  name: string;
  nameAm?: string;
  description?: string;
  descriptionAm?: string;
  location: string;
  lat?: number;
  lng?: number;
  phone?: string;
  currency: string;
  dishCount: number;
}

export interface FDish {
  id: string;
  uid: string;
  name: string;
  nameAm?: string;
  price: number;
  tags: string[];
  available: boolean;
  hasThumb: boolean;
}
