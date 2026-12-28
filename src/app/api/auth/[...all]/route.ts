import { getAuth } from "@/lib/auth/server";

function handler(request: Request) {
  return getAuth().handler(request);
}

export {
  handler as GET,
  handler as POST,
  handler as PATCH,
  handler as PUT,
  handler as DELETE,
};
