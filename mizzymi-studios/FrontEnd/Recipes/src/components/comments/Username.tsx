import type { UserLite } from "../../types/user";

export default function Username({ user }: { user: UserLite | string }) {
  if (typeof user === "string") return <>{user}</>;
  return <>{user?.username || "Usuario"}</>;
}
