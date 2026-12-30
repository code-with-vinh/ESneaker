import brandApi from "@/services/brandApi";
import { useQuery } from "@tanstack/react-query";


export function useBrands(param ={}) {
    return useQuery({
        queryKey: ["adminBrands", param],
        queryFn: () => brandApi.getAllBrands,
    });
}