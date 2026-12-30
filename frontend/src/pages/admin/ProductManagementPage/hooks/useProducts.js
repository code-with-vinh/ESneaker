import { useQuery } from "@tanstack/react-query";
import productApi from "@/services/productApi";

export function useProducts(params = {}) {
  return useQuery({
    queryKey: ["adminProducts", params],
    queryFn: () => productApi.getAllProducts(params),
  });
}
