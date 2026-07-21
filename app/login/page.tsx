import LoginHero from "@/app/components/auth/LoginHero";
import LoginForm from "@/app/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-2">
      <LoginHero />
      <LoginForm />
    </main>
  );
}