import { registerTeacherFromInvite } from '@/lib/auth/pairing-service';
import { handleSignup } from '@/lib/auth/signup-route';

export async function POST(request: Request) {
  return handleSignup(request, registerTeacherFromInvite);
}
