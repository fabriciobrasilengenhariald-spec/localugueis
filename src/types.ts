export interface Transaction {
  date: string;
  type: string;
  number: string;
  su: string;
  supplierCode: string;
  supplierName: string;
  observation?: string;
}

export interface Asset {
  id: string;
  description: string;
  history: Transaction[];
}
