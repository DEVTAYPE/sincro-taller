import type { User } from "../../domain/user.ts";

export interface UserRepository {
  findByEmail: (email: string) => Promise<User | null>;
  findById: (id: string) => Promise<User | null>;
}
