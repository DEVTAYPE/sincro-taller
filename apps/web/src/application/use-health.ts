import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../infrastructure/health-api";

export function useHealth() {
  return useQuery({ queryKey: ["health"], queryFn: fetchHealth });
}
